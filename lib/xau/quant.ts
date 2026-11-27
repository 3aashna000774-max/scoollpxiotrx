import { lastClosedIndex } from './candle-intel'
import type {
  BookLevel,
  Direction,
  Grade,
  IndicatorState,
  KillzoneInfo,
  LockProfile,
  OrderBlock,
  OrderBookL5,
  PdZone,
  RegimeType,
  StructureType,
  TapeMicrostructure,
  TapePrint,
  TerminalSettings,
  TfQuant,
  TrailMode,
  VolumeProfile,
  VolumeProfileBin,
  XBar,
} from './types'

const round = (v: number, d = 2) => Math.round(v * 10 ** d) / 10 ** d

export const DEFAULT_SETTINGS: TerminalSettings = {
  profile: 'A_PLUS_SNIPER',
  killzoneOnly: false,
  strictPdZone: true,
  strictBookFlow: true,
  trailMode: 'BREAKEVEN_TP1',
  agreementOffset: 0,
  slAtrOffset: 0,
  tp1R: 1.0,
  tp2R: 2.0,
  tp3R: 3.2,
  accountEquity: 10_000,
  riskPct: 1.0,
  leverage: 20,
  maxDailyLossR: 3.0,
  soundAlerts: false,
}

const SETTINGS_KEY = 'omni_xau_settings_v21'
const VALID_PROFILES = new Set<LockProfile>(['A_PP_APEX', 'A_PLUS_SNIPER', 'INSTITUTIONAL', 'STANDARD'])
const VALID_TRAILS = new Set<TrailMode>(['BREAKEVEN_TP1', 'ATR_CHANDELIER', 'STRUCTURE_TRAIL'])

export function loadSettings(): TerminalSettings {
  if (typeof localStorage === 'undefined') return DEFAULT_SETTINGS
  try {
    const raw = JSON.parse(localStorage.getItem(SETTINGS_KEY) || 'null')
    if (!raw || typeof raw !== 'object') return DEFAULT_SETTINGS
    const profile: LockProfile = VALID_PROFILES.has(raw.profile) ? raw.profile : DEFAULT_SETTINGS.profile
    const trailMode: TrailMode = VALID_TRAILS.has(raw.trailMode) ? raw.trailMode : DEFAULT_SETTINGS.trailMode
    return {
      profile,
      killzoneOnly: Boolean(raw.killzoneOnly),
      strictPdZone: raw.strictPdZone === undefined ? DEFAULT_SETTINGS.strictPdZone : Boolean(raw.strictPdZone),
      strictBookFlow: raw.strictBookFlow === undefined ? DEFAULT_SETTINGS.strictBookFlow : Boolean(raw.strictBookFlow),
      trailMode,
      agreementOffset: Number.isFinite(raw.agreementOffset) ? Math.max(-8, Math.min(12, raw.agreementOffset)) : 0,
      slAtrOffset: Number.isFinite(raw.slAtrOffset) ? Math.max(-0.3, Math.min(0.5, raw.slAtrOffset)) : 0,
      tp1R: Number.isFinite(raw.tp1R) ? Math.max(0.6, Math.min(2.0, raw.tp1R)) : DEFAULT_SETTINGS.tp1R,
      tp2R: Number.isFinite(raw.tp2R) ? Math.max(1.4, Math.min(4.0, raw.tp2R)) : DEFAULT_SETTINGS.tp2R,
      tp3R: Number.isFinite(raw.tp3R) ? Math.max(2.2, Math.min(6.0, raw.tp3R)) : DEFAULT_SETTINGS.tp3R,
      accountEquity: Number.isFinite(raw.accountEquity) && raw.accountEquity >= 100 ? Math.min(10_000_000, raw.accountEquity) : DEFAULT_SETTINGS.accountEquity,
      riskPct: Number.isFinite(raw.riskPct) && raw.riskPct >= 0.1 ? Math.min(10, raw.riskPct) : DEFAULT_SETTINGS.riskPct,
      leverage: Number.isFinite(raw.leverage) && raw.leverage >= 1 ? Math.min(100, Math.round(raw.leverage)) : DEFAULT_SETTINGS.leverage,
      maxDailyLossR: Number.isFinite(raw.maxDailyLossR) && raw.maxDailyLossR >= 1 ? Math.min(10, raw.maxDailyLossR) : DEFAULT_SETTINGS.maxDailyLossR,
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
  squeeze_on: false, squeeze_fire: false, supertrend_dir: 'LONG', supertrend_level: 0,
  dealing_high: 0, dealing_low: 0, pd_pct: 50, pd_zone: 'EQUILIBRIUM', in_ote: false,
  eqh_level: null, eql_level: null, ema_slope: 0,
})

export const emptyVolumeProfile = (): VolumeProfile => ({ ready: false, poc: null, vah: null, val: null, bins: [] })

export const emptyOrderBookL5 = (): OrderBookL5 => ({
  ready: false, ts: 0, bids: [], asks: [], total_bid_xau: 0, total_ask_xau: 0,
  obi_l5: 0, microprice: 0, mid: 0, microprice_skew_bps: 0, bid_wall_px: null, ask_wall_px: null,
})

export const emptyTapeMicro = (): TapeMicrostructure => ({
  ready: false, delta_10s: 0, delta_30s: 0, delta_60s: 0, vol_10s: 0, vol_60s: 0,
  velocity_xau_s: 0, buy_ratio_60s: 50, vpin_pct: 0, whale_threshold_xau: 1.0,
  whale_buy_xau: 0, whale_sell_xau: 0, whale_net_xau: 0, whale_count: 0, bias: 'BALANCED',
})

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

/** 14-bar Choppiness Index (0–100): > 61.8 = congested chop, < 38.2 = strong directional trend. */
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

/** Volatility Z-score comparing the last closed bar's range against its 20-bar distribution. */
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

/** TTM Squeeze: Bollinger Band (20, 2.0) compressed inside Keltner Channel (20, 1.5 * ATR). */
function computeSqueeze(bars: XBar[], end: number): { on: boolean; fire: boolean } {
  const n = 20
  if (end < n + 2) return { on: false, fire: false }
  const isSqueezedAt = (idx: number) => {
    let sum = 0
    let trSum = 0
    for (let i = idx - n + 1; i <= idx; i++) {
      sum += bars[i].close
      const prev = bars[i - 1]
      trSum += Math.max(bars[i].high - bars[i].low, Math.abs(bars[i].high - prev.close), Math.abs(bars[i].low - prev.close))
    }
    const mean = sum / n
    let varSum = 0
    for (let i = idx - n + 1; i <= idx; i++) varSum += (bars[i].close - mean) ** 2
    const bbHalf = 2.0 * Math.sqrt(varSum / n)
    const kcHalf = 1.5 * (trSum / n)
    return bbHalf < kcHalf
  }
  const on = isSqueezedAt(end)
  const prevOn = isSqueezedAt(end - 1)
  return { on, fire: !on && prevOn }
}

/** SuperTrend (ATR 10, mult 2.2) over the last 40 closed bars for crisp trend bias & trailing reference. */
function computeSuperTrend(bars: XBar[], end: number): { dir: Direction; level: number } {
  const start = Math.max(11, end - 40)
  const mult = 2.2
  let dir: Direction = 'LONG'
  let upperBand = 0
  let lowerBand = 0
  for (let i = start; i <= end; i++) {
    let trSum = 0
    for (let k = i - 9; k <= i; k++) {
      const b = bars[k]
      const p = bars[k - 1]
      trSum += Math.max(b.high - b.low, Math.abs(b.high - p.close), Math.abs(b.low - p.close))
    }
    const atr10 = trSum / 10
    const hl2 = (bars[i].high + bars[i].low) / 2
    const basicUpper = hl2 + mult * atr10
    const basicLower = hl2 - mult * atr10
    if (i === start) {
      upperBand = basicUpper
      lowerBand = basicLower
      dir = bars[i].close >= hl2 ? 'LONG' : 'SHORT'
    } else {
      const prevClose = bars[i - 1].close
      upperBand = basicUpper < upperBand || prevClose > upperBand ? basicUpper : upperBand
      lowerBand = basicLower > lowerBand || prevClose < lowerBand ? basicLower : lowerBand
      if (dir === 'LONG' && bars[i].close < lowerBand) dir = 'SHORT'
      else if (dir === 'SHORT' && bars[i].close > upperBand) dir = 'LONG'
    }
  }
  return { dir, level: round(dir === 'LONG' ? lowerBand : upperBand, 2) }
}

/** Detect confirmed BOS / CHoCH, unmitigated Order Block, EQH/EQL pools, and Premium/Discount OTE range. */
function analyzeStructureAndOb(bars: XBar[], end: number, atr: number, price: number) {
  if (end < 12 || !(atr > 0)) {
    return {
      structure: 'NONE' as StructureType, level: null as number | null, ob: null as OrderBlock | null,
      dealingHigh: price, dealingLow: price, pdPct: 50, pdZone: 'EQUILIBRIUM' as PdZone, inOte: false,
      eqh: null as number | null, eql: null as number | null,
    }
  }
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

  // Equal Highs (EQH) / Equal Lows (EQL) liquidity pools within 0.25 * ATR
  const eqTol = 0.25 * atr
  let eqh: number | null = null
  let eql: number | null = null
  if (lastHigh && prevHigh && Math.abs(lastHigh.px - prevHigh.px) <= eqTol && lastHigh.px >= price) {
    eqh = round((lastHigh.px + prevHigh.px) / 2, 2)
  }
  if (lastLow && prevLow && Math.abs(lastLow.px - prevLow.px) <= eqTol && lastLow.px <= price) {
    eql = round((lastLow.px + prevLow.px) / 2, 2)
  }

  // Active Dealing Range (last 30 bars) → Premium / Discount & OTE (61.8%–78.6% retracement)
  let dealingHigh = -Infinity
  let dealingLow = Infinity
  for (let i = Math.max(0, end - 30); i <= end; i++) {
    if (bars[i].high > dealingHigh) dealingHigh = bars[i].high
    if (bars[i].low < dealingLow) dealingLow = bars[i].low
  }
  const span = Math.max(dealingHigh - dealingLow, 1e-9)
  const pdPct = round(Math.max(0, Math.min(100, ((last.close - dealingLow) / span) * 100)), 1)
  const pdZone: PdZone = pdPct < 45 ? 'DISCOUNT' : pdPct > 55 ? 'PREMIUM' : 'EQUILIBRIUM'
  // Bullish OTE: 21.4%–38.2% of range (61.8%–78.6% pullback from high); Bearish OTE: 61.8%–78.6% of range
  const inOte = (pdPct >= 21.4 && pdPct <= 38.2) || (pdPct >= 61.8 && pdPct <= 78.6)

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

  return {
    structure, level, ob,
    dealingHigh: round(dealingHigh, 2), dealingLow: round(dealingLow, 2),
    pdPct, pdZone, inOte, eqh, eql,
  }
}

/** Full quantitative regime, structure, TTM Squeeze, SuperTrend & OTE analysis for one timeframe. */
export function analyzeTfQuant(bars: XBar[], ind: IndicatorState): TfQuant {
  const end = lastClosedIndex(bars)
  if (end < 25 || !ind.ready) return emptyQuant()
  const c = bars[end]
  const chop = choppiness14(bars, end)
  const volZ = volatilityZ(bars, end)
  const adx = round(ind.adx14, 1)
  const plusDi = round(ind.plus_di, 1)
  const minusDi = round(ind.minus_di, 1)
  const sq = computeSqueeze(bars, end)
  const st = computeSuperTrend(bars, end)

  const emaStackedBull = ind.ema9 > ind.ema20 && ind.ema20 > ind.ema50
  const emaStackedBear = ind.ema9 < ind.ema20 && ind.ema20 < ind.ema50
  const emaStacked = emaStackedBull || emaStackedBear
  const nearEma20 = Math.abs(c.close - ind.ema20) <= 0.65 * Math.max(ind.atr14, 1e-9)
  const emaSlope = round(((ind.ema9 - ind.ema20) / Math.max(ind.atr14, 1e-9)), 2)

  let regime: RegimeType = 'CHOP_RANGE'
  if (sq.on || (volZ <= -0.65 && chop >= 55)) regime = 'SQUEEZE_COIL'
  else if (sq.fire) regime = 'TRENDING_EXPANSION'
  else if (adx >= 22 && chop < 52) regime = nearEma20 && emaStacked ? 'PULLBACK_IN_TREND' : 'TRENDING_EXPANSION'
  else if (adx >= 17 && chop <= 60 && emaStacked) regime = 'PULLBACK_IN_TREND'
  else if (adx < 16 || chop > 61.8) regime = 'CHOP_RANGE'
  else regime = 'TRENDING_EXPANSION'

  const livePx = bars.at(-1)?.close ?? c.close
  const smc = analyzeStructureAndOb(bars, end, ind.atr14, livePx)

  return {
    ready: true,
    regime,
    adx,
    plus_di: plusDi,
    minus_di: minusDi,
    chop,
    vol_z: volZ,
    structure: smc.structure,
    structure_level: smc.level,
    order_block: smc.ob,
    squeeze_on: sq.on,
    squeeze_fire: sq.fire,
    supertrend_dir: st.dir,
    supertrend_level: st.level,
    dealing_high: smc.dealingHigh,
    dealing_low: smc.dealingLow,
    pd_pct: smc.pdPct,
    pd_zone: smc.pdZone,
    in_ote: smc.inOte,
    eqh_level: smc.eqh,
    eql_level: smc.eql,
    ema_slope: emaSlope,
  }
}

/**
 * L5 Order Book analytics from OKX `books5` channel:
 * weighted OBI (-100%..+100%), Stoikov Microprice skew (bps), and resting liquidity walls (>= 2.2x avg level).
 */
export function computeOrderBookL5(rawBids: string[][], rawAsks: string[][], ctVal: number, ts: number): OrderBookL5 {
  if (!(ctVal > 0) || !rawBids.length || !rawAsks.length) return emptyOrderBookL5()
  const weights = [1.0, 0.8, 0.6, 0.4, 0.2]
  const parseSide = (rows: string[][]) => {
    const slice = rows.slice(0, 5)
    let cum = 0
    const parsed = slice.map(r => {
      const px = Number.parseFloat(r[0])
      const qty_xau = Number.parseFloat(r[1]) * ctVal
      const orders = Number.parseInt(r[3] ?? '1', 10) || 1
      cum += qty_xau
      return { px, qty_xau: round(qty_xau, 3), orders, cum_xau: round(cum, 3), is_wall: false }
    })
    const avg = cum / Math.max(parsed.length, 1)
    for (const lvl of parsed) lvl.is_wall = avg > 0 && lvl.qty_xau >= avg * 2.15
    return { levels: parsed as BookLevel[], total: cum }
  }

  const b = parseSide(rawBids)
  const a = parseSide(rawAsks)
  let wBid = 0
  let wAsk = 0
  for (let i = 0; i < 5; i++) {
    wBid += (b.levels[i]?.qty_xau ?? 0) * weights[i]
    wAsk += (a.levels[i]?.qty_xau ?? 0) * weights[i]
  }
  const obi = wBid + wAsk > 0 ? round(((wBid - wAsk) / (wBid + wAsk)) * 100, 1) : 0
  const b0 = b.levels[0]
  const a0 = a.levels[0]
  const mid = (b0.px + a0.px) / 2
  const l1Sum = b0.qty_xau + a0.qty_xau
  const microprice = l1Sum > 0 ? (b0.px * a0.qty_xau + a0.px * b0.qty_xau) / l1Sum : mid
  const skewBps = mid > 0 ? round(((microprice - mid) / mid) * 10_000, 2) : 0
  const bidWall = b.levels.find(l => l.is_wall)?.px ?? null
  const askWall = a.levels.find(l => l.is_wall)?.px ?? null

  return {
    ready: true,
    ts,
    bids: b.levels,
    asks: a.levels,
    total_bid_xau: round(b.total, 3),
    total_ask_xau: round(a.total, 3),
    obi_l5: obi,
    microprice: round(microprice, 2),
    mid: round(mid, 2),
    microprice_skew_bps: skewBps,
    bid_wall_px: bidWall,
    ask_wall_px: askWall,
  }
}

/** Real-time Tape Microstructure: 10s/30s/60s velocity & delta, volume-clocked VPIN toxicity, and Whale Print tracker. */
export function computeTapeMicrostructure(tape: TapePrint[], nowMs: number): TapeMicrostructure {
  if (!tape.length || !nowMs) return emptyTapeMicro()
  let d10 = 0, d30 = 0, d60 = 0, v10 = 0, v60 = 0, buy60 = 0
  const recent60: TapePrint[] = []
  for (const t of tape) {
    const age = nowMs - t.ts
    if (age > 60_000) break
    recent60.push(t)
    const signed = t.side === 'buy' ? t.qty_xau : -t.qty_xau
    d60 += signed
    v60 += t.qty_xau
    if (t.side === 'buy') buy60 += t.qty_xau
    if (age <= 30_000) d30 += signed
    if (age <= 10_000) { d10 += signed; v10 += t.qty_xau }
  }
  if (!recent60.length) return emptyTapeMicro()

  // Adaptive whale threshold: max(0.5 XAU, 3.5x median trade size)
  const sizes = recent60.map(t => t.qty_xau).sort((a, b) => a - b)
  const median = sizes[Math.floor(sizes.length / 2)] || 0.05
  const whaleThreshold = round(Math.max(0.5, median * 3.5), 3)
  let whaleBuy = 0, whaleSell = 0, whaleCount = 0
  for (const t of recent60) {
    if (t.qty_xau >= whaleThreshold) {
      whaleCount++
      if (t.side === 'buy') whaleBuy += t.qty_xau
      else whaleSell += t.qty_xau
    }
  }

  // Volume-clocked VPIN proxy across up to 8 equal-volume buckets
  const bucketTarget = Math.max(v60 / 8, 1e-6)
  let bBuy = 0, bSell = 0, bVol = 0
  const bucketImbs: number[] = []
  for (let i = recent60.length - 1; i >= 0; i--) {
    const t = recent60[i]
    if (t.side === 'buy') bBuy += t.qty_xau
    else bSell += t.qty_xau
    bVol += t.qty_xau
    if (bVol >= bucketTarget) {
      bucketImbs.push(Math.abs(bBuy - bSell) / bVol)
      bBuy = 0; bSell = 0; bVol = 0
    }
  }
  if (bVol > 0) bucketImbs.push(Math.abs(bBuy - bSell) / bVol)
  const vpin = bucketImbs.length ? round((bucketImbs.reduce((s, x) => s + x, 0) / bucketImbs.length) * 100, 1) : 0
  const buyRatio = v60 > 0 ? round((buy60 / v60) * 100, 1) : 50
  const bias: TapeMicrostructure['bias'] = buyRatio >= 58 && d10 > 0 ? 'AGGRESSIVE_BUY' : buyRatio <= 42 && d10 < 0 ? 'AGGRESSIVE_SELL' : 'BALANCED'

  return {
    ready: true,
    delta_10s: round(d10, 3),
    delta_30s: round(d30, 3),
    delta_60s: round(d60, 3),
    vol_10s: round(v10, 3),
    vol_60s: round(v60, 3),
    velocity_xau_s: round(v10 / 10, 3),
    buy_ratio_60s: buyRatio,
    vpin_pct: vpin,
    whale_threshold_xau: whaleThreshold,
    whale_buy_xau: round(whaleBuy, 3),
    whale_sell_xau: round(whaleSell, 3),
    whale_net_xau: round(whaleBuy - whaleSell, 3),
    whale_count: whaleCount,
    bias,
  }
}

/** 00:00 UTC Session Volume Profile (POC / VAH / VAL at 70% value area) built from today's 1m bars. */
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

/** Synthesize a crisp institutional chime via Web Audio API when a new setup locks. */
export function playLockChime(grade: Grade) {
  if (typeof window === 'undefined') return
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return
    const ctx = new AudioCtx()
    const freqs = grade === 'A++'
      ? [880, 1108.73, 1318.51, 1760]
      : grade === 'A+'
        ? [880, 1174.66, 1567.98]
        : [659.25, 880]
    freqs.forEach((f, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.value = f
      const start = ctx.currentTime + i * 0.075
      gain.gain.setValueAtTime(0.0001, start)
      gain.gain.exponentialRampToValueAtTime(0.065, start + 0.015)
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.24)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(start)
      osc.stop(start + 0.26)
    })
  } catch {
    // Ignore autoplay-blocked audio contexts
  }
}
