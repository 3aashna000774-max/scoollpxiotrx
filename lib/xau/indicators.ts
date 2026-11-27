import type { IndicatorState, XBar } from './types'

const K9 = 2 / 10
const K20 = 2 / 21
const K50 = 2 / 51
const RSI_N = 14
const ATR_N = 14
const WARMUP = 50

export const emptyIndicators = (): IndicatorState => ({
  ready: false, count: 0, prev_close: 0, prev_high: 0, prev_low: 0,
  ema9: 0, ema20: 0, ema50: 0, atr14: 0, avg_gain: 0, avg_loss: 0,
  sm_plus_dm: 0, sm_minus_dm: 0, adx14: 0, plus_di: 0, minus_di: 0,
  live_ema9: 0, live_ema20: 0, live_ema50: 0, live_atr14: 0, live_rsi14: 50,
  live_adx14: 0, live_plus_di: 0, live_minus_di: 0,
})

const trueRange = (bar: XBar, prevClose: number) => prevClose > 0
  ? Math.max(bar.high - bar.low, Math.abs(bar.high - prevClose), Math.abs(bar.low - prevClose))
  : bar.high - bar.low

const directionalMovement = (bar: XBar, prevHigh: number, prevLow: number) => {
  if (!(prevHigh > 0) || !(prevLow > 0)) return { plusDm: 0, minusDm: 0 }
  const upMove = bar.high - prevHigh
  const downMove = prevLow - bar.low
  return {
    plusDm: upMove > downMove && upMove > 0 ? upMove : 0,
    minusDm: downMove > upMove && downMove > 0 ? downMove : 0,
  }
}

/**
 * Advance the confirmed (non-drifting) state by one CLOSED bar. EMAs seed from the first close
 * and Wilder RMAs (ATR / RSI / ADX-DI) use 1/n smoothing; values are trusted once WARMUP bars are processed.
 */
export function commitClosedBar(s: IndicatorState, bar: XBar) {
  const c = bar.close
  if (s.count === 0) {
    s.ema9 = s.ema20 = s.ema50 = c
    s.atr14 = bar.high - bar.low
    s.avg_gain = 0
    s.avg_loss = 0
    s.sm_plus_dm = 0
    s.sm_minus_dm = 0
    s.adx14 = 0
    s.plus_di = 0
    s.minus_di = 0
  } else {
    s.ema9 = (c - s.ema9) * K9 + s.ema9
    s.ema20 = (c - s.ema20) * K20 + s.ema20
    s.ema50 = (c - s.ema50) * K50 + s.ema50
    const tr = trueRange(bar, s.prev_close)
    s.atr14 = (s.atr14 * (ATR_N - 1) + tr) / ATR_N
    const change = c - s.prev_close
    s.avg_gain = (s.avg_gain * (RSI_N - 1) + Math.max(change, 0)) / RSI_N
    s.avg_loss = (s.avg_loss * (RSI_N - 1) + Math.max(-change, 0)) / RSI_N
    const { plusDm, minusDm } = directionalMovement(bar, s.prev_high, s.prev_low)
    s.sm_plus_dm = (s.sm_plus_dm * (ATR_N - 1) + plusDm) / ATR_N
    s.sm_minus_dm = (s.sm_minus_dm * (ATR_N - 1) + minusDm) / ATR_N
    const denom = Math.max(s.atr14, 1e-9)
    s.plus_di = (s.sm_plus_dm / denom) * 100
    s.minus_di = (s.sm_minus_dm / denom) * 100
    const diSum = s.plus_di + s.minus_di
    const dx = diSum > 0 ? (Math.abs(s.plus_di - s.minus_di) / diSum) * 100 : 0
    s.adx14 = s.count < ATR_N ? dx : (s.adx14 * (ATR_N - 1) + dx) / ATR_N
  }
  s.prev_close = c
  s.prev_high = bar.high
  s.prev_low = bar.low
  s.count += 1
  s.ready = s.count >= WARMUP
}

const rsiFrom = (gain: number, loss: number) => loss === 0 ? (gain === 0 ? 50 : 100) : 100 - 100 / (1 + gain / loss)

/** Pure temporary projection of the live forming bar; never mutates confirmed state. */
export function projectLive(s: IndicatorState, live: XBar | undefined) {
  if (!live || s.count === 0) return
  const c = live.close
  s.live_ema9 = (c - s.ema9) * K9 + s.ema9
  s.live_ema20 = (c - s.ema20) * K20 + s.ema20
  s.live_ema50 = (c - s.ema50) * K50 + s.ema50
  s.live_atr14 = (s.atr14 * (ATR_N - 1) + trueRange(live, s.prev_close)) / ATR_N
  const change = c - s.prev_close
  s.live_rsi14 = rsiFrom((s.avg_gain * (RSI_N - 1) + Math.max(change, 0)) / RSI_N, (s.avg_loss * (RSI_N - 1) + Math.max(-change, 0)) / RSI_N)
  const { plusDm, minusDm } = directionalMovement(live, s.prev_high, s.prev_low)
  const smPlus = (s.sm_plus_dm * (ATR_N - 1) + plusDm) / ATR_N
  const smMinus = (s.sm_minus_dm * (ATR_N - 1) + minusDm) / ATR_N
  const denom = Math.max(s.live_atr14, 1e-9)
  s.live_plus_di = (smPlus / denom) * 100
  s.live_minus_di = (smMinus / denom) * 100
  const diSum = s.live_plus_di + s.live_minus_di
  const dx = diSum > 0 ? (Math.abs(s.live_plus_di - s.live_minus_di) / diSum) * 100 : 0
  s.live_adx14 = (s.adx14 * (ATR_N - 1) + dx) / ATR_N
}

export function initIndicators(bars: XBar[]): IndicatorState {
  const s = emptyIndicators()
  for (const bar of bars.slice(0, -1)) commitClosedBar(s, bar)
  projectLive(s, bars.at(-1))
  return s
}

/** EMA series for chart overlays (display only). */
export function emaSeries(values: number[], period: number) {
  const k = 2 / (period + 1)
  const out: number[] = []
  let prev = values[0] ?? 0
  for (const v of values) { prev = (v - prev) * k + prev; out.push(prev) }
  return out
}
