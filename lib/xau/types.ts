import type { Tf } from './constants'

/** Unified 13-key bar parsed from OKX row [ts, o, h, l, c, vol, volCcy, volCcyQuote, confirm]. */
export type XBar = {
  ts: number
  open: number
  high: number
  low: number
  close: number
  volume: number
  close_ts: number
  quote_vol: number
  is_closed: boolean
  trades: number
  buy_vol: number
  sell_vol: number
  delta: number
}

export type Flow = { buy_vol: number; sell_vol: number; delta: number; trades: number }
export const emptyFlow = (): Flow => ({ buy_vol: 0, sell_vol: 0, delta: 0, trades: 0 })

export type OkxTrade = { instId: string; tradeId: string; px: string; sz: string; side: 'buy' | 'sell'; ts: string; count?: string }

export type Direction = 'LONG' | 'SHORT'
export type EvalDir = Direction | 'NEUTRAL' | 'SYNCING'

export type IndicatorState = {
  ready: boolean
  count: number
  prev_close: number
  prev_high: number
  prev_low: number
  ema9: number
  ema20: number
  ema50: number
  atr14: number
  avg_gain: number
  avg_loss: number
  sm_plus_dm: number
  sm_minus_dm: number
  adx14: number
  plus_di: number
  minus_di: number
  live_ema9: number
  live_ema20: number
  live_ema50: number
  live_atr14: number
  live_rsi14: number
  live_adx14: number
  live_plus_di: number
  live_minus_di: number
}

export type RegimeType = 'TRENDING_EXPANSION' | 'PULLBACK_IN_TREND' | 'SQUEEZE_COIL' | 'CHOP_RANGE'
export type StructureType = 'BOS_BULL' | 'BOS_BEAR' | 'CHOCH_BULL' | 'CHOCH_BEAR' | 'NONE'
export type PdZone = 'DISCOUNT' | 'EQUILIBRIUM' | 'PREMIUM'
export type OrderBlock = { side: 'BULL' | 'BEAR'; top: number; bottom: number; created_ts: number; mitigated: boolean }

export type TfQuant = {
  ready: boolean
  regime: RegimeType
  adx: number
  plus_di: number
  minus_di: number
  chop: number
  vol_z: number
  structure: StructureType
  structure_level: number | null
  order_block: OrderBlock | null
  squeeze_on: boolean
  squeeze_fire: boolean
  supertrend_dir: Direction
  supertrend_level: number
  dealing_high: number
  dealing_low: number
  pd_pct: number
  pd_zone: PdZone
  in_ote: boolean
  eqh_level: number | null
  eql_level: number | null
  ema_slope: number
}

export type BookLevel = { px: number; qty_xau: number; orders: number; cum_xau: number; is_wall: boolean }
export type OrderBookL5 = {
  ready: boolean
  ts: number
  bids: BookLevel[]
  asks: BookLevel[]
  total_bid_xau: number
  total_ask_xau: number
  obi_l5: number
  microprice: number
  mid: number
  microprice_skew_bps: number
  bid_wall_px: number | null
  ask_wall_px: number | null
}

export type TapeMicrostructure = {
  ready: boolean
  delta_10s: number
  delta_30s: number
  delta_60s: number
  vol_10s: number
  vol_60s: number
  velocity_xau_s: number
  buy_ratio_60s: number
  vpin_pct: number
  whale_threshold_xau: number
  whale_buy_xau: number
  whale_sell_xau: number
  whale_net_xau: number
  whale_count: number
  bias: 'AGGRESSIVE_BUY' | 'AGGRESSIVE_SELL' | 'BALANCED'
}

export type VolumeProfileBin = { price: number; vol: number; delta: number; in_va: boolean; is_poc: boolean }
export type VolumeProfile = {
  ready: boolean
  poc: number | null
  vah: number | null
  val: number | null
  bins: VolumeProfileBin[]
}

export type KillzoneName = 'LONDON_OPEN' | 'NY_OVERLAP' | 'NY_AFTERNOON' | 'ASIAN_RANGE' | 'OFF_HOURS'
export type KillzoneInfo = {
  name: KillzoneName
  label: string
  quality: 'PEAK' | 'HIGH' | 'MODERATE' | 'LOW'
  active_killzone: boolean
  next_label: string
}

export type LockProfile = 'A_PP_APEX' | 'A_PLUS_SNIPER' | 'INSTITUTIONAL' | 'STANDARD'
export type TrailMode = 'BREAKEVEN_TP1' | 'ATR_CHANDELIER' | 'STRUCTURE_TRAIL'

export type TerminalSettings = {
  profile: LockProfile
  killzoneOnly: boolean
  strictPdZone: boolean
  strictBookFlow: boolean
  trailMode: TrailMode
  agreementOffset: number
  slAtrOffset: number
  tp1R: number
  tp2R: number
  tp3R: number
  accountEquity: number
  riskPct: number
  leverage: number
  maxDailyLossR: number
  soundAlerts: boolean
}

export type CandlePattern = 'BULL_ENGULF' | 'BEAR_ENGULF' | 'BULL_PIN' | 'BEAR_PIN' | 'BULL_MARUBOZU' | 'BEAR_MARUBOZU' | 'DOJI' | 'INSIDE' | 'BULL_CLOSE' | 'BEAR_CLOSE'

/** Close-candle intelligence: anatomy of the last CONFIRMED (closed) candle on a timeframe. */
export type CloseIntel = {
  ready: boolean
  bar_ts: number
  close_time_ms: number
  open: number
  high: number
  low: number
  close: number
  dir: EvalDir
  score: number
  long_pts: number
  short_pts: number
  pattern: CandlePattern
  body_pct: number
  upper_wick_pct: number
  lower_wick_pct: number
  clv: number
  vol_ratio: number
  range_atr: number
  delta: number
  delta_confirm: boolean
  break_state: 'ABOVE_PREV_HIGH' | 'BELOW_PREV_LOW' | 'INSIDE_PREV'
  ema_side: 'ABOVE' | 'BELOW' | 'MIXED'
}

/** Fair-value gap (3-candle imbalance) tracked from creation until price fully fills it. */
export type Fvg = { id: string; side: 'BULL' | 'BEAR'; top: number; bottom: number; created_ts: number; fill_pct: number }

export type CandleFill = {
  ready: boolean
  open_fvgs: Fvg[]
  nearest_bull: Fvg | null
  nearest_bear: Fvg | null
  filled_recent: number
  prev_candle_mid: number
  prev_candle_fill_pct: number
  prev_candle_mid_filled: boolean
}

export type GateKey = 'FEED' | 'CLOSE' | 'AGREE' | 'MTF' | 'HTF' | 'REGIME' | 'STRUCT' | 'PD_ZONE' | 'BOOK' | 'EXHAUST' | 'SPREAD' | 'ROOM'
export type GateCheck = { key: GateKey; label: string; pass: boolean }
export type Grade = 'A++' | 'A+' | 'A' | 'B'
export type IdealSource = 'OTE_ZONE' | 'OB_EDGE' | 'FVG_EDGE' | 'VPOC_EDGE' | 'CANDLE_50' | 'RISK_33'
export type IdealState = 'PENDING' | 'FILLED' | 'MISSED'

export type LockedSignal = {
  signal_id: string
  timeframe: Tf
  display_tf: string
  locked_at_ms: number
  locked_bar_ts: number
  signal_bar_ts: number
  direction: Direction
  entry_price: number
  ideal_entry: number
  ideal_source: IdealSource
  ideal_fill_window_bars: number
  initial_sl: number
  sl_source: 'STRUCTURE' | 'ATR_FLOOR' | 'ATR_CAP'
  tp1_price: number
  tp2_price: number
  tp3_price: number
  rr_tp1_ideal: number
  rr_tp3_ideal: number
  atr_at_lock: number
  grade: Grade
  locked_agreement_pct: number
  locked_intra_pct: number
  locked_close_pct: number
  locked_mtf_pct: number
  locked_aligned_tfs: Tf[]
  locked_tf_snapshot: { tf: Tf; dir: EvalDir; intra_pct: number }[]
  close_snapshot: { pattern: CandlePattern; score: number; clv: number; body_pct: number; vol_ratio: number; delta_confirm: boolean; open: number; high: number; low: number; close: number }
  gates: GateCheck[]
  seal: string
}

export type LockState = 'SYNCING' | 'SCANNING' | 'LOCKED_ACTIVE' | 'TP1_PARTIAL' | 'TP2_PARTIAL' | 'EXPIRED_COOLDOWN'
export type Outcome = 'RESOLVED_WIN' | 'RESOLVED_LOSS' | 'EXPIRED_COOLDOWN'

export type ResolvedSignal = {
  signal: LockedSignal
  outcome: Outcome
  reason: 'TP3_FULL_TARGET' | 'TRAIL_STOP_PROFIT' | 'INITIAL_SL_HIT' | 'MAX_HOLD_EXPIRED'
  exit_price: number
  r_multiple: number
  resolved_at_ms: number
}

export type ScalpCard = {
  tf: Tf
  status: string
  lock_state: LockState
  is_locked: boolean
  locked_signal: LockedSignal | null
  tp1_hit: boolean
  tp2_hit: boolean
  dynamic_trail_sl: number
  cooldown_bars_remaining: number
  bars_elapsed: number
  unrealized_pnl_xau: number
  unrealized_r: number
  agreement_drift_pct: number
  live_agreement_pct: number
  live_intra_pct: number
  live_mtf_pct: number
  aligned_tf_count: number
  candidate_dir: EvalDir
  long_pts: number
  short_pts: number
  preview: { entry: number; ideal: number; ideal_source: IdealSource; sl: number; tp1: number; tp2: number; tp3: number } | null
  last_resolved: ResolvedSignal | null
  closed_dir: EvalDir
  closed_agreement_pct: number
  closed_intra_pct: number
  closed_aligned_count: number
  weighted_mtf_pct: number
  close_intel: CloseIntel | null
  fill: CandleFill | null
  quant: TfQuant | null
  gates: GateCheck[]
  gates_passed: number
  candidate_grade: Grade | null
  next_close_ms: number
  last_eval_bar_ts: number
  last_eval_note: string
  ideal_state: IdealState
  seal_ok: boolean
}

export type FeedStatus = 'SYNCING' | 'LIVE' | 'STALE_HALT' | 'RECONNECTING'
export type OiRegime = 'NEW_LONGS' | 'SHORT_SQUEEZE' | 'NEW_SHORTS' | 'LONG_LIQ_FLUSH' | 'NEUTRAL'

export type Confluence = {
  ready: boolean
  pdh: number | null
  pdl: number | null
  pd_date: string | null
  cdh: number | null
  cdl: number | null
  dist_pdh: number | null
  dist_pdl: number | null
  midnight_open: number | null
  asian_high: number | null
  asian_low: number | null
  asian_high_sweep: boolean
  asian_low_sweep: boolean
  london_high: number | null
  london_low: number | null
  pdh_sweep: boolean
  pdl_sweep: boolean
  sweep_alert: boolean
  sweep_testing: boolean
  sweep_detail: string | null
  utc_vwap: number | null
  vwap_distance: number | null
  vwap_upper_1sd: number | null
  vwap_lower_1sd: number | null
  vwap_upper_2sd: number | null
  vwap_lower_2sd: number | null
  cvd: number | null
  cvd_bull_div: boolean
  cvd_bear_div: boolean
  absorption_bull: boolean
  absorption_bear: boolean
  absorption_tf: Tf | null
  oi_regime: OiRegime
  oi_delta_xau: number | null
  oi_price_delta: number | null
  matrix: { tf: Tf; delta5: number; ema20: number; close: number; vote: -1 | 0 | 1 }[]
  vp: VolumeProfile
  killzone: KillzoneInfo
  confluence_score: number
  terminal_bias: 'STRONG BULLISH' | 'STRONG BEARISH' | 'MIXED / CHOP' | 'SYNCING...'
}

export type Liquidation = { ts: number; side: string; posSide: string; qty_xau: number; bkPx: number }
export type TapePrint = { id: number; ts: number; px: number; qty_xau: number; side: 'buy' | 'sell' }

export type TfBacktestStats = {
  tf: Tf
  bars_tested: number
  trades: number
  wins: number
  losses: number
  tp1_hits: number
  tp3_hits: number
  win_rate_pct: number
  net_r: number
  expectancy_r: number
  profit_factor: number
  max_dd_r: number
  avg_hold_bars: number
  apex_count: number
}

export type BacktestReport = {
  ready: boolean
  computed_at_ms: number
  per_tf: Record<Tf, TfBacktestStats>
  total_trades: number
  total_wins: number
  win_rate_pct: number
  net_r: number
  expectancy_r: number
  profit_factor: number
  max_dd_r: number
  best_tf: Tf | null
}
