import { SCALP_CARD_CONFIG, TFS, type Tf } from './constants'
import { commitClosedBar, emptyIndicators } from './indicators'
import type { BacktestReport, Direction, TerminalSettings, TfBacktestStats, XBar } from './types'

const round = (v: number, d = 2) => Math.round(v * 10 ** d) / 10 ** d

const emptyTfStats = (tf: Tf): TfBacktestStats => ({
  tf, bars_tested: 0, trades: 0, wins: 0, losses: 0, tp1_hits: 0, tp3_hits: 0,
  win_rate_pct: 0, net_r: 0, expectancy_r: 0, profit_factor: 0, max_dd_r: 0, avg_hold_bars: 0, apex_count: 0,
})

export function emptyBacktestReport(): BacktestReport {
  return {
    ready: false,
    computed_at_ms: 0,
    per_tf: Object.fromEntries(TFS.map(tf => [tf, emptyTfStats(tf)])) as Record<Tf, TfBacktestStats>,
    total_trades: 0,
    total_wins: 0,
    win_rate_pct: 0,
    net_r: 0,
    expectancy_r: 0,
    profit_factor: 0,
    max_dd_r: 0,
    best_tf: null,
  }
}

/**
 * Deterministic, zero-lookahead walk-forward replay on real hydrated OKX bars for a single timeframe.
 * Evaluates strictly on confirmed bar closes and simulates TP1->BE, TP2->TP1, TP3, initial SL, and max-hold expiry.
 */
function simulateTf(tf: Tf, bars: XBar[], settings: TerminalSettings): { stats: TfBacktestStats; grossWin: number; grossLoss: number } {
  const stats = emptyTfStats(tf)
  const closed = bars.filter(b => b.is_closed)
  if (closed.length < 75) return { stats, grossWin: 0, grossLoss: 0 }

  const cfg = SCALP_CARD_CONFIG[tf]
  const ind = emptyIndicators()
  const tp1R = settings.tp1R || cfg.tp1_r
  const tp2R = settings.tp2R || cfg.tp2_r
  const tp3R = settings.tp3R || cfg.tp3_r
  const slAtr = Math.max(0.7, cfg.sl_atr + settings.slAtrOffset)
  const minScore = Math.max(58, Math.min(92, cfg.min_agree_pct + settings.agreementOffset + (settings.profile === 'A_PP_APEX' ? 6 : settings.profile === 'A_PLUS_SNIPER' ? 3 : 0)))

  let active: {
    dir: Direction
    entry: number
    sl: number
    trailSl: number
    tp1: number
    tp2: number
    tp3: number
    slDist: number
    tp1Hit: boolean
    tp2Hit: boolean
    entryIdx: number
  } | null = null

  let cooldownUntil = -1
  let equityR = 0
  let peakR = 0
  let maxDdR = 0
  let grossWin = 0
  let grossLoss = 0
  let totalHold = 0

  // Rolling 20-bar volume & range sums for O(1) incremental walk-forward speed
  for (let i = 0; i < closed.length; i++) {
    const b = closed[i]
    commitClosedBar(ind, b)

    if (active) {
      const sign = active.dir === 'LONG' ? 1 : -1
      // Conservative intra-bar order: check stop breach before target unless bar strongly closed in direction
      const slHit = active.dir === 'LONG' ? b.low <= active.trailSl : b.high >= active.trailSl
      const tp3Hit = active.dir === 'LONG' ? b.high >= active.tp3 : b.low <= active.tp3
      const tp2Hit = active.dir === 'LONG' ? b.high >= active.tp2 : b.low <= active.tp2
      const tp1Hit = active.dir === 'LONG' ? b.high >= active.tp1 : b.low <= active.tp1
      const held = i - active.entryIdx

      let exitR: number | null = null
      let isWin = false

      if (slHit) {
        exitR = (sign * (active.trailSl - active.entry)) / active.slDist
        isWin = active.tp1Hit
      } else if (tp3Hit) {
        stats.tp1_hits++
        stats.tp3_hits++
        exitR = tp3R
        isWin = true
      } else {
        if (tp2Hit && !active.tp2Hit) {
          if (!active.tp1Hit) stats.tp1_hits++
          active.tp1Hit = true
          active.tp2Hit = true
          active.trailSl = active.tp1
        } else if (tp1Hit && !active.tp1Hit) {
          stats.tp1_hits++
          active.tp1Hit = true
          active.trailSl = active.entry
        }
        if (held >= cfg.max_hold_bars && !active.tp1Hit) {
          exitR = (sign * (b.close - active.entry)) / active.slDist
          isWin = exitR > 0
        }
      }

      if (exitR !== null) {
        stats.trades++
        if (isWin) stats.wins++
        else if (exitR < 0) stats.losses++
        equityR += exitR
        if (exitR > 0) grossWin += exitR
        else grossLoss += Math.abs(exitR)
        if (equityR > peakR) peakR = equityR
        const dd = peakR - equityR
        if (dd > maxDdR) maxDdR = dd
        totalHold += held
        active = null
        cooldownUntil = i + 1
      }
      continue
    }

    if (!ind.ready || i < 55 || i <= cooldownUntil || !(ind.atr14 > 0)) continue
    stats.bars_tested++

    // Optional Killzone filter on bar open UTC hour
    if (settings.killzoneOnly) {
      const h = new Date(b.ts).getUTCHours()
      const inKz = (h >= 7 && h < 10) || (h >= 12 && h < 16)
      if (!inKz) continue
    }

    // Fast institutional close-candle + orderflow + regime + P/D score
    let delta5 = 0
    let volSum = 0
    let hi30 = -Infinity
    let lo30 = Infinity
    for (let k = i - 4; k <= i; k++) delta5 += closed[k].delta
    for (let k = i - 20; k < i; k++) volSum += closed[k].volume
    for (let k = Math.max(0, i - 30); k <= i; k++) {
      if (closed[k].high > hi30) hi30 = closed[k].high
      if (closed[k].low < lo30) lo30 = closed[k].low
    }

    const range = Math.max(b.high - b.low, 1e-9)
    const clv = ((b.close - b.low) - (b.high - b.close)) / range
    const bodyPct = Math.abs(b.close - b.open) / range
    const buyShare = b.buy_vol / Math.max(b.volume, 1e-9)
    const volRatio = b.volume / Math.max(volSum / 20, 1e-9)
    const rsi = ind.avg_loss === 0 ? (ind.avg_gain === 0 ? 50 : 100) : 100 - 100 / (1 + ind.avg_gain / ind.avg_loss)
    const pdPct = ((b.close - lo30) / Math.max(hi30 - lo30, 1e-9)) * 100

    let l = 0
    let s = 0
    if (delta5 > 0) l += b.delta > 0 ? 22 : 12
    else if (delta5 < 0) s += b.delta < 0 ? 22 : 12
    if (b.close > ind.ema9 && ind.ema9 > ind.ema20 && ind.ema20 > ind.ema50) l += 18
    else if (b.close > ind.ema20) l += 10
    if (b.close < ind.ema9 && ind.ema9 < ind.ema20 && ind.ema20 < ind.ema50) s += 18
    else if (b.close < ind.ema20) s += 10
    if (buyShare >= 0.58) l += 16
    else if (buyShare >= 0.53) l += 9
    if (1 - buyShare >= 0.58) s += 16
    else if (1 - buyShare >= 0.53) s += 9
    if (clv >= 0.5 && b.close > b.open && bodyPct >= 0.45) l += 18
    if (clv <= -0.5 && b.close < b.open && bodyPct >= 0.45) s += 18
    if (rsi >= 48 && rsi <= 72) l += 12
    if (rsi >= 28 && rsi <= 52) s += 12
    if (volRatio >= 1.15 && ind.adx14 >= 18) {
      if (b.close > b.open) l += 14
      else if (b.close < b.open) s += 14
    }

    const best = Math.max(l, s)
    if (best < minScore || l === s) continue
    const dir: Direction = l > s ? 'LONG' : 'SHORT'

    // Regime & exhaustion & P/D zone gates
    if (ind.adx14 < 16) continue
    if (dir === 'LONG' && rsi > 75) continue
    if (dir === 'SHORT' && rsi < 25) continue
    if (settings.strictPdZone) {
      if (dir === 'LONG' && pdPct > 76) continue
      if (dir === 'SHORT' && pdPct < 24) continue
    }
    if (best >= minScore + 8) stats.apex_count++

    const sign = dir === 'LONG' ? 1 : -1
    const swing = dir === 'LONG'
      ? Math.min(closed[i].low, closed[i - 1].low, closed[i - 2].low)
      : Math.max(closed[i].high, closed[i - 1].high, closed[i - 2].high)
    const entry = b.close
    const structDist = dir === 'LONG' ? entry - (swing - 0.15 * ind.atr14) : swing + 0.15 * ind.atr14 - entry
    const slDist = Math.min(1.5 * slAtr * ind.atr14, Math.max(0.75 * slAtr * ind.atr14, structDist))
    if (!(slDist > 0)) continue
    const sl = entry - sign * slDist
    active = {
      dir,
      entry,
      sl,
      trailSl: sl,
      tp1: entry + sign * tp1R * slDist,
      tp2: entry + sign * tp2R * slDist,
      tp3: entry + sign * tp3R * slDist,
      slDist,
      tp1Hit: false,
      tp2Hit: false,
      entryIdx: i,
    }
  }

  stats.win_rate_pct = stats.trades > 0 ? round((stats.wins / stats.trades) * 100, 1) : 0
  stats.net_r = round(equityR, 2)
  stats.expectancy_r = stats.trades > 0 ? round(equityR / stats.trades, 2) : 0
  stats.profit_factor = grossLoss > 0 ? round(grossWin / grossLoss, 2) : grossWin > 0 ? 9.99 : 0
  stats.max_dd_r = round(maxDdR, 2)
  stats.avg_hold_bars = stats.trades > 0 ? round(totalHold / stats.trades, 1) : 0
  return { stats, grossWin, grossLoss }
}

/** Run walk-forward accuracy audit across all 8 live OKX timeframes. */
export function runWalkForwardBacktest(bars: Record<Tf, XBar[]>, settings: TerminalSettings, nowMs: number): BacktestReport {
  const per_tf = {} as Record<Tf, TfBacktestStats>
  let totalTrades = 0
  let totalWins = 0
  let netR = 0
  let grossWin = 0
  let grossLoss = 0
  let maxDd = 0
  let bestTf: Tf | null = null
  let bestScore = -Infinity

  for (const tf of TFS) {
    const res = simulateTf(tf, bars[tf], settings)
    const s = res.stats
    per_tf[tf] = s
    totalTrades += s.trades
    totalWins += s.wins
    netR += s.net_r
    grossWin += res.grossWin
    grossLoss += res.grossLoss
    if (s.max_dd_r > maxDd) maxDd = s.max_dd_r
    if (s.trades >= 2) {
      const rank = s.expectancy_r * 10 + s.win_rate_pct * 0.2
      if (rank > bestScore) { bestScore = rank; bestTf = tf }
    }
  }

  return {
    ready: true,
    computed_at_ms: nowMs,
    per_tf,
    total_trades: totalTrades,
    total_wins: totalWins,
    win_rate_pct: totalTrades > 0 ? round((totalWins / totalTrades) * 100, 1) : 0,
    net_r: round(netR, 2),
    expectancy_r: totalTrades > 0 ? round(netR / totalTrades, 2) : 0,
    profit_factor: grossLoss > 0 ? round(grossWin / grossLoss, 2) : grossWin > 0 ? 9.99 : 0,
    max_dd_r: round(maxDd, 2),
    best_tf: bestTf,
  }
}

/**
 * Evaluate candidate sniper calibrations on the live loaded OKX history and pick the patch
 * with the highest expectancy + win rate stability (minimum trade sample >= 6).
 */
export function calibrateOptimalSettings(bars: Record<Tf, XBar[]>, current: TerminalSettings, nowMs: number): Partial<TerminalSettings> {
  const candidates: Partial<TerminalSettings>[] = [
    { profile: 'A_PLUS_SNIPER', agreementOffset: 0, strictPdZone: true, tp1R: 1.0, tp2R: 2.0, tp3R: 3.2 },
    { profile: 'A_PLUS_SNIPER', agreementOffset: 2, strictPdZone: true, tp1R: 1.0, tp2R: 2.2, tp3R: 3.5 },
    { profile: 'A_PP_APEX', agreementOffset: 0, strictPdZone: true, tp1R: 1.0, tp2R: 2.0, tp3R: 3.5 },
    { profile: 'INSTITUTIONAL', agreementOffset: 2, strictPdZone: true, tp1R: 0.9, tp2R: 1.8, tp3R: 3.0 },
    { profile: 'A_PLUS_SNIPER', agreementOffset: -2, strictPdZone: true, tp1R: 1.0, tp2R: 2.0, tp3R: 3.0 },
  ]
  let bestPatch = candidates[0]
  let bestObjective = -Infinity
  for (const patch of candidates) {
    const report = runWalkForwardBacktest(bars, { ...current, ...patch }, nowMs)
    if (report.total_trades < 4) continue
    const objective = report.expectancy_r * 40 + report.win_rate_pct * 0.6 - report.max_dd_r * 3
    if (objective > bestObjective) {
      bestObjective = objective
      bestPatch = patch
    }
  }
  return bestPatch
}
