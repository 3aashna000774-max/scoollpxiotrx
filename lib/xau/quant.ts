import { lastClosedIndex } from './candle-intel'
import type { IndicatorState, KillzoneInfo, OrderBlock, RegimeType, StructureType, TerminalSettings, TfQuant, VolumeProfile, VolumeProfileBin, XBar } from './types'

const round = (v: number, d = 2) => Math.round(v * 10 ** d) / 10 ** d

export const DEFAULT_SETTINGS: TerminalSettings = {
  profile: 'A_PLUS_SNIPER',
  killzoneOnly: false,
  agreementOffset: 0,
  accountEquity: 10_000,
  riskPct: 1.0,
  soundAlerts: false,
}

const SETTINGS_KEY = 'omni_xau_settings_v20'

export function loadSettings(): TerminalSettings {
  if (typeof localStorage === 'undefined') return DEFAULT_SETTINGS
  try {
    const raw = JSON.parse(localStorage.getItem(SETTINGS_KEY) || 'null')
    if (!raw || typeof raw !== 'object') return DEFAULT_SETTINGS
    const profile = raw.profile === 'A_PLUS_SNIPER' || raw.profile === 'INSTITUTIONAL' || raw.profile === 'STANDARD' ? raw.profile : DEFAULT_SETTINGS.profile
    return {
      profile,
      killzoneOnly: Boolean(raw.killzoneOnly),
      agreementOffset: Number.isFinite(raw.agreementOffset) ? Math.max(-6, Math.min(10, raw.agreementOffset)) : 0,
      accountEquity: Number.isFinite(raw.accountEquity) && raw.accountEquity >= 100 ? Math.min(10_000_000, raw.accountEquity) : DEFAULT_SETTINGS.accountEquity,
      riskPct: Number.isFinite(raw.riskPct) && raw.riskPct >= 0.1 ? Math.min(10, raw.riskPct) : DEFAULT_SETTINGS.riskPct,
      soundAlerts: Boolean(raw.soundAlerts),
    }
  } catch {
    return DEFAULT_SETTINGS
  }
}

export function saveSettings(s: TerminalSettings) {
  if (typeof localStorage === 'undefined') return
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(s)) } catch {}
}

export const emptyQuant = (): TfQuant => ({
  ready: false, regime: 'CHOP_RANGE', adx: 0, plus_di: 0, minus_di: 0, chop: 50, vol_z: 0,
  structure: 'NONE', structure_level: null, order_block: null,
})

export const emptyVolumeProfile = (): VolumeProfile => ({ ready: false, poc: null, vah: null, val: null, bins: [] })

/** Gold-specific UTC liquidity sessions & institutional killzones. */
export function getKillzone(nowMs: number): KillzoneInfo {
  if (!nowMs) return { name: 'OFF_HOURS', label: 'SYNCING', quality: 'LOW', active_killzone: false, next_label: '—' }
  const d = new Date(nowMs)
  const h = d.getUTCHours() + d.getUTCMinutes() / 60
  if (h >= 12 && h < 16) return { name: 'NY_OVERLAP', label: 'LDN / NY OVERLAP', quality: 'PEAK', active_killzone: true, next_label: 'Peak COMEX/London flow until 16:00 UTC' }
  if (h >= 7 && h < 10) return { name: 'LONDON_OPEN', label: 'LONDON KILLZONE', quality: 'HIGH', active_killzone: true, next_label: 'Asian sweep window until 10:00 UTC' }
  if (h >= 10 && h < 12) return { name: 'NY_OVERLAP', label: 'PRE-NY LONDON', quality: 'MODERATE', active_killzone: false, next_label: 'NY Overlap opens at 12:00 UTC' }
  if (h >= 16 && h < 20) return { name: 'NY_AFTERNOON', label: 'NY AFTERNOON', quality: 'MODERATE', active_killzone: false, next_label: 'Asian range builds at 00:00 UTC' }
  if (h >= 0 && h < 7) return { name: 'ASIAN_RANGE', label: 'ASIAN RANGE', quality: 'LOW', active_killzone: false, next_label: 'London Killzone at 07:00 UTC' }
  return { name: 'OFF_HOURS', label: 'LATE NY / ROLLOVER', quality: 'LOW', active_killzone: false, next_label: 'Asian open at 00:00 UTC' }
}

/**
 * 14-bar Choppiness Index (0–100): > 61.8 = congested chop, < 38.2 = strong directional trend.
 * Computed strictly on confirmed closed bars.
 */
function choppiness14(bars: XBar[], end: number): number {
  const n = 14
  if (end < n) return 50
  let sumTr = 0
  let hi = -Infinity
  let lo = Infinity
  for (let i = end - n + 1; i <= end; i++) {
    const b = bars[i]
    const prev = bars[i - 1]
    const tr = Math.max(b.high - b.low, Math.abs(b.high - prev.close), Math.abs(b.low - prev.close))
    sumTr += tr
    if (b.high > hi) hi = b.high
    if (b.low < lo) lo = b.low
  }
  const span = hi - lo
  if (!(span > 0) || !(sumTr > 0)) return 50
  const val = (100 * Math.log10(sumTr / span)) / Math.log10(n)
  return round(Math.max(0, Math.min(100, val)), 1)
}

/** Volatility Z-score comparing the last closed bar's true range against its 20-bar distribution. */
function volatilityZ(bars: XBar[], end: number): number {
  const n = 20
  if (end < n) return 0
  const ranges: number[] = []
  for (let i = end - n + 1; i <= end; i++) ranges.push(bars[i].high - bars[i].low)
  const mean = ranges.reduce((s, r) => s + r, 0) / n
  const variance = ranges.reduce((s, r) => s + (r - mean) ** 2, 0) / n
  const sd = Math.sqrt(variance)
  if (!(sd > 1e-9)) return 0
  return round((ranges[ranges.length - 1] - mean) / sd, 2)
}

/** Detect confirmed BOS / CHoCH from 3-bar swing fractals and locate the most recent unmitigated institutional Order Block. */
function analyzeStructureAndOb(bars: XBar[], end: number, atr: number, price: number): { structure: StructureType; level: number | null; ob: OrderBlock | null } {
  if (end < 12 || !(atr > 0)) return { structure: 'NONE', level: null, ob: null }
  const start = Math.max(2, end - 60)
  const swingHighs: { idx: number; px: number }[] = []
  const swingLows: { idx: number; px: number }[] = []

  for (let i = start; i <= end - 2; i++) {
    const b = bars[i]
    if (b.high > bars[i - 1].high && b.high > bars[i - 2].high && b.high >= bars[i + 1].high && b.high >= bars[i + 2].high) {
      swingHighs.push({ idx: i, px: b.high })
    }
    if (b.low < bars[i - 1].low && b.low < bars[i - 2].low && b.low <= bars[i + 1].low && b.low <= bars[i + 2].low) {
      swingLows.push({ idx: i, px: b.low })
    }
  }

  const last = bars[end]
  const lastHigh = swingHighs.at(-1)
  const prevHigh = swingHighs.at(-2)
  const lastLow = swingLows.at(-1)
  const prevLow = swingLows.at(-2)

  let structure: StructureType = 'NONE'
  let level: number | null = null

  if (lastHigh && last.close > lastHigh.px) {
    const priorDowntrend = prevHigh && lastHigh.px < prevHigh.px
    structure = priorDowntrend ? 'CHOCH_BULL' : 'BOS_BULL'
    level = round(lastHigh.px, 2)
  } else if (lastLow && last.close < lastLow.px) {
    const priorUptrend = prevLow && lastLow.px > prevLow.px
    structure = priorUptrend ? 'CHOCH_BEAR' : 'BOS_BEAR'
    level = round(lastLow.px, 2)
  } else if (lastHigh && lastLow) {
    // Track recent structural break within the last 8 closed bars
    for (let k = end; k >= Math.max(start, end - 8); k--) {
      if (bars[k].close > lastHigh.px && k > lastHigh.idx) {
        structure = prevHigh && lastHigh.px < prevHigh.px ? 'CHOCH_BULL' : 'BOS_BULL'
        level = round(lastHigh.px, 2)
        break
      }
      if (bars[k].close < lastLow.px && k > lastLow.idx) {
        structure = prevLow && lastLow.px > prevLow.px ? 'CHOCH_BEAR' : 'BOS_BEAR'
        level = round(lastLow.px, 2)
        break
      }
    }
  }

  // Order block: last opposing candle immediately prior to a displacement bar (>= 1.35 * ATR) that remains unmitigated.
  let ob: OrderBlock | null = null
  for (let i = end - 1; i >= Math.max(2, end - 35); i--) {
    const disp = bars[i]
    const prev = bars[i - 1]
    const range = disp.high - disp.low
    if (range < 1.35 * atr) continue
    const isBullDisp = disp.close > disp.open && disp.delta > 0 && prev.close < prev.open
    const isBearDisp = disp.close < disp.open && disp.delta < 0 && prev.close > prev.open
    if (!isBullDisp && !isBearDisp) continue
    const side: 'BULL' | 'BEAR' = isBullDisp ? 'BULL' : 'BEAR'
    const top = round(side === 'BULL' ? Math.max(prev.open, prev.close) : prev.high, 2)
    const bottom = round(side === 'BULL' ? prev.low : Math.min(prev.open, prev.close), 2)
    let mitigated = false
    for (let k = i + 1; k <= end; k++) {
      if (side === 'BULL' && bars[k].close < bottom) { mitigated = true; break }
      if (side === 'BEAR' && bars[k].close > top) { mitigated = true; break }
    }
    if (!mitigated && ((side === 'BULL' && price >= bottom) || (side === 'BEAR' && price <= top))) {
      ob = { side, top, bottom, created_ts: prev.ts, mitigated: false }
      break
    }
  }

  return { structure, level, ob }
}

/** Full quantitative regime, structure & institutional Order Block analysis for one timeframe. */
export function analyzeTfQuant(bars: XBar[], ind: IndicatorState): TfQuant {
  const end = lastClosedIndex(bars)
  if (end < 25 || !ind.ready) return emptyQuant()
  const c = bars[end]
  const chop = choppiness14(bars, end)
  const volZ = volatilityZ(bars, end)
  const adx = round(ind.adx14, 1)
  const plusDi = round(ind.plus_di, 1)
  const minusDi = round(ind.minus_di, 1)

  const emaStackedBull = ind.ema9 > ind.ema20 && ind.ema20 > ind.ema50
  const emaStackedBear = ind.ema9 < ind.ema20 && ind.ema20 < ind.ema50
  const emaStacked = emaStackedBull || emaStackedBear
  const nearEma20 = Math.abs(c.close - ind.ema20) <= 0.65 * Math.max(ind.atr14, 1e-9)

  let regime: RegimeType = 'CHOP_RANGE'
  if (volZ <= -0.65 && chop >= 55) regime = 'SQUEEZE_COIL'
  else if (adx >= 22 && chop < 52) regime = nearEma20 && emaStacked ? 'PULLBACK_IN_TREND' : 'TRENDING_EXPANSION'
  else if (adx >= 17 && chop <= 60 && emaStacked) regime = 'PULLBACK_IN_TREND'
  else if (adx < 16 || chop > 61.8) regime = 'CHOP_RANGE'
  else regime = 'TRENDING_EXPANSION'

  const livePx = bars.at(-1)?.close ?? c.close
  const { structure, level, ob } = analyzeStructureAndOb(bars, end, ind.atr14, livePx)

  return {
    ready: true,
    regime,
    adx,
    plus_di: plusDi,
    minus_di: minusDi,
    chop,
    vol_z: volZ,
    structure,
    structure_level: level,
    order_block: ob,
  }
}

/**
 * 00:00 UTC Session Volume Profile (POC / VAH / VAL at 70% value area) built from today's 1m bars.
 */
export function computeSessionVolumeProfile(todays1m: XBar[]): VolumeProfile {
  if (todays1m.length < 5) return emptyVolumeProfile()
  let hi = -Infinity
  let lo = Infinity
  for (const b of todays1m) {
    if (b.high > hi) hi = b.high
    if (b.low < lo) lo = b.low
  }
  const span = hi - lo
  if (!(span > 0)) return emptyVolumeProfile()

  const binCount = 24
  const step = span / binCount
  const vols = new Array<number>(binCount).fill(0)
  const deltas = new Array<number>(binCount).fill(0)

  for (const b of todays1m) {
    const tp = (b.high + b.low + b.close) / 3
    const idx = Math.min(binCount - 1, Math.max(0, Math.floor((tp - lo) / step)))
    vols[idx] += b.volume
    deltas[idx] += b.delta
  }

  const totalVol = vols.reduce((s, v) => s + v, 0)
  if (!(totalVol > 0)) return emptyVolumeProfile()

  let pocIdx = 0
  for (let i = 1; i < binCount; i++) if (vols[i] > vols[pocIdx]) pocIdx = i

  // Expand value area outward from POC until 70% of session volume is captured.
  let vaVol = vols[pocIdx]
  let lowIdx = pocIdx
  let highIdx = pocIdx
  const target = totalVol * 0.7
  while (vaVol < target && (lowIdx > 0 || highIdx < binCount - 1)) {
    const nextUp = highIdx + 1 < binCount ? vols[highIdx + 1] : -1
    const nextDn = lowIdx - 1 >= 0 ? vols[lowIdx - 1] : -1
    if (nextUp >= nextDn) { highIdx++; vaVol += Math.max(0, nextUp) }
    else { lowIdx--; vaVol += Math.max(0, nextDn) }
  }

  const priceAt = (i: number) => round(lo + (i + 0.5) * step, 2)
  const bins: VolumeProfileBin[] = vols.map((vol, i) => ({
    price: priceAt(i),
    vol: round(vol, 2),
    delta: round(deltas[i], 2),
    in_va: i >= lowIdx && i <= highIdx,
    is_poc: i === pocIdx,
  }))

  return {
    ready: true,
    poc: priceAt(pocIdx),
    vah: round(lo + (highIdx + 1) * step, 2),
    val: round(lo + lowIdx * step, 2),
    bins,
  }
}

/** Synthesize a crisp dual-tone chime via Web Audio API when a new A+ setup locks. */
export function playLockChime(grade: 'A+' | 'A' | 'B') {
  if (typeof window === 'undefined') return
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return
    const ctx = new AudioCtx()
    const freqs = grade === 'A+' ? [880, 1174.66, 1567.98] : [659.25, 880]
    freqs.forEach((f, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.value = f
      const start = ctx.currentTime + i * 0.08
      gain.gain.setValueAtTime(0.0001, start)
      gain.gain.exponentialRampToValueAtTime(0.06, start + 0.015)
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.24)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(start)
      osc.stop(start + 0.25)
    })
  } catch {
    // Ignore autoplay-blocked audio contexts
  }
}
