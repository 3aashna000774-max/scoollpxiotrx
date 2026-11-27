'use client'

import { Activity, Flame, Layers, ShieldCheck, Sparkles, Waves, Zap } from 'lucide-react'
import { TFS, TF_LABEL, type Tf } from '@/lib/xau/constants'
import { num, px, SYNCING, tone } from '@/lib/xau/format'
import type { BacktestReport, OrderBookL5, TapeMicrostructure } from '@/lib/xau/types'
import { cn } from '@/lib/utils'
import { Panel } from './panel'

export function OrderBookL5Panel({ book }: { book: OrderBookL5 }) {
  const maxCum = Math.max(
    book.bids.at(-1)?.cum_xau ?? 0,
    book.asks.at(-1)?.cum_xau ?? 0,
    1e-9,
  )
  const obiTone = book.obi_l5 >= 12 ? 'text-positive' : book.obi_l5 <= -12 ? 'text-negative' : 'text-muted-foreground'
  const obiBarPct = Math.max(0, Math.min(100, (book.obi_l5 + 100) / 2))

  return (
    <Panel
      title="L5 ORDERBOOK · MICROPRICE & WALLS"
      action={
        <span className={cn('font-mono text-[9px] font-semibold', obiTone)}>
          {book.ready ? `OBI ${book.obi_l5 >= 0 ? '+' : ''}${book.obi_l5.toFixed(1)}%` : SYNCING}
        </span>
      }
    >
      {!book.ready ? (
        <div className="flex flex-1 items-center justify-center py-6 text-xs text-muted-foreground">
          {SYNCING} · subscribing to OKX books5…
        </div>
      ) : (
        <div className="flex flex-col gap-2.5">
          <div className="grid grid-cols-3 gap-2 rounded border border-border bg-muted/20 px-2.5 py-1.5 font-mono text-[10px]">
            <div>
              <div className="font-sans text-[8px] text-muted-foreground">MICROPRICE</div>
              <div className="font-semibold text-primary">{px(book.microprice, 2)}</div>
            </div>
            <div className="text-center">
              <div className="font-sans text-[8px] text-muted-foreground">SKEW (BPS)</div>
              <div className={tone(book.microprice_skew_bps)}>
                {num(book.microprice_skew_bps, 2, true)}
              </div>
            </div>
            <div className="text-right">
              <div className="font-sans text-[8px] text-muted-foreground">L5 BID / ASK</div>
              <div>
                <span className="text-positive">{book.total_bid_xau.toFixed(1)}</span>
                <span className="mx-1 text-muted-foreground">/</span>
                <span className="text-negative">{book.total_ask_xau.toFixed(1)}</span>
              </div>
            </div>
          </div>

          <div>
            <div className="mb-1 flex justify-between font-mono text-[8px] text-muted-foreground">
              <span>WEIGHTED L5 BOOK IMBALANCE</span>
              <span className={obiTone}>{book.obi_l5 >= 15 ? 'BID DOMINANT' : book.obi_l5 <= -15 ? 'ASK DOMINANT' : 'BALANCED'}</span>
            </div>
            <div className="relative h-1.5 overflow-hidden rounded-full bg-negative/35">
              <div className="h-full bg-positive/80 transition-[width] duration-200" style={{ width: `${obiBarPct}%` }} />
              <span className="absolute top-0 left-1/2 h-full w-px bg-foreground/60" aria-hidden="true" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 font-mono text-[10px]">
            <div className="flex flex-col gap-0.5">
              <div className="flex justify-between font-sans text-[8px] tracking-wider text-muted-foreground">
                <span>BID PX</span>
                <span>SIZE (XAU)</span>
              </div>
              {book.bids.map((b, i) => (
                <div key={i} className="relative flex items-center justify-between overflow-hidden rounded-xs px-1.5 py-0.5">
                  <span
                    className="pointer-events-none absolute inset-y-0 right-0 bg-positive/15"
                    style={{ width: `${(b.cum_xau / maxCum) * 100}%` }}
                  />
                  <span className="relative flex items-center gap-1 text-positive tabular-nums">
                    {b.px.toFixed(1)}
                    {b.is_wall && <span className="rounded bg-positive/20 px-1 text-[7px] font-semibold">WALL</span>}
                  </span>
                  <span className="relative text-foreground/90 tabular-nums">{b.qty_xau.toFixed(2)}</span>
                </div>
              ))}
            </div>

            <div className="flex flex-col gap-0.5">
              <div className="flex justify-between font-sans text-[8px] tracking-wider text-muted-foreground">
                <span>ASK PX</span>
                <span>SIZE (XAU)</span>
              </div>
              {book.asks.map((a, i) => (
                <div key={i} className="relative flex items-center justify-between overflow-hidden rounded-xs px-1.5 py-0.5">
                  <span
                    className="pointer-events-none absolute inset-y-0 left-0 bg-negative/15"
                    style={{ width: `${(a.cum_xau / maxCum) * 100}%` }}
                  />
                  <span className="relative flex items-center gap-1 text-negative tabular-nums">
                    {a.px.toFixed(1)}
                    {a.is_wall && <span className="rounded bg-negative/20 px-1 text-[7px] font-semibold">WALL</span>}
                  </span>
                  <span className="relative text-foreground/90 tabular-nums">{a.qty_xau.toFixed(2)}</span>
                </div>
              ))}
            </div>
          </div>

          {(book.bid_wall_px || book.ask_wall_px) && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-1.5 font-mono text-[9px] text-muted-foreground">
              <span>RESTING LIQUIDITY WALLS</span>
              <span className="flex items-center gap-2">
                {book.bid_wall_px && <span className="text-positive">BID {book.bid_wall_px.toFixed(1)}</span>}
                {book.ask_wall_px && <span className="text-negative">ASK {book.ask_wall_px.toFixed(1)}</span>}
              </span>
            </div>
          )}
        </div>
      )}
    </Panel>
  )
}

export function TapeMicroPanel({ micro }: { micro: TapeMicrostructure }) {
  const biasStyle = micro.bias === 'AGGRESSIVE_BUY'
    ? 'border-positive/40 bg-positive/10 text-positive'
    : micro.bias === 'AGGRESSIVE_SELL'
      ? 'border-negative/40 bg-negative/10 text-negative'
      : 'border-border bg-muted/40 text-muted-foreground'

  return (
    <Panel
      title="TAPE VELOCITY · VPIN & WHALE FLOW"
      action={
        <span className={cn('rounded border px-1.5 py-0.5 font-mono text-[8px] font-semibold', biasStyle)}>
          {micro.ready ? micro.bias.replace('_', ' ') : SYNCING}
        </span>
      }
    >
      {!micro.ready ? (
        <div className="flex flex-1 items-center justify-center py-6 text-xs text-muted-foreground">
          {SYNCING} · accumulating live taker prints…
        </div>
      ) : (
        <div className="flex flex-col gap-2.5">
          <div className="grid grid-cols-3 gap-2 font-mono text-[10px]">
            <div className="rounded border border-border bg-muted/20 p-2">
              <div className="font-sans text-[8px] text-muted-foreground">10S DELTA</div>
              <div className={cn('mt-0.5 text-sm font-semibold tabular-nums', tone(micro.delta_10s))}>
                {num(micro.delta_10s, 2, true)}
              </div>
            </div>
            <div className="rounded border border-border bg-muted/20 p-2">
              <div className="font-sans text-[8px] text-muted-foreground">30S DELTA</div>
              <div className={cn('mt-0.5 text-sm font-semibold tabular-nums', tone(micro.delta_30s))}>
                {num(micro.delta_30s, 2, true)}
              </div>
            </div>
            <div className="rounded border border-border bg-muted/20 p-2">
              <div className="font-sans text-[8px] text-muted-foreground">60S DELTA</div>
              <div className={cn('mt-0.5 text-sm font-semibold tabular-nums', tone(micro.delta_60s))}>
                {num(micro.delta_60s, 2, true)}
              </div>
            </div>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between font-mono text-[9px]">
              <span className="flex items-center gap-1 text-muted-foreground">
                <Flame className={cn('size-3', micro.vpin_pct >= 65 ? 'text-primary' : 'text-muted-foreground')} />
                VPIN ORDER-FLOW TOXICITY
              </span>
              <span className={cn('font-semibold tabular-nums', micro.vpin_pct >= 65 ? 'text-primary' : 'text-foreground')}>
                {micro.vpin_pct.toFixed(1)}%
              </span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-muted">
              <div
                className={cn('h-full rounded-full transition-[width] duration-300', micro.vpin_pct >= 65 ? 'bg-primary' : 'bg-positive/70')}
                style={{ width: `${Math.min(100, micro.vpin_pct)}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 border-t border-border/60 pt-2 font-mono text-[10px]">
            <div className="flex items-center justify-between">
              <span className="font-sans text-[9px] text-muted-foreground">Velocity</span>
              <span className="tabular-nums">{micro.velocity_xau_s.toFixed(2)} XAU/s</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-sans text-[9px] text-muted-foreground">60s Buy Share</span>
              <span className={cn('tabular-nums', micro.buy_ratio_60s >= 55 ? 'text-positive' : micro.buy_ratio_60s <= 45 ? 'text-negative' : '')}>
                {micro.buy_ratio_60s.toFixed(1)}%
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-sans text-[9px] text-muted-foreground">Whale Prints</span>
              <span className="tabular-nums">{micro.whale_count} (≥{micro.whale_threshold_xau.toFixed(2)})</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-sans text-[9px] text-muted-foreground">Net Whale Δ</span>
              <span className={cn('font-semibold tabular-nums', tone(micro.whale_net_xau))}>
                {num(micro.whale_net_xau, 2, true)} XAU
              </span>
            </div>
          </div>
        </div>
      )}
    </Panel>
  )
}

export function WalkForwardPanel({
  report,
  activeTf,
  onSelectTf,
  onAutoCalibrate,
}: {
  report: BacktestReport
  activeTf: Tf
  onSelectTf: (tf: Tf) => void
  onAutoCalibrate: () => void
}) {
  return (
    <Panel
      title="8-TF WALK-FORWARD ACCURACY AUDIT (LIVE OKX HISTORY)"
      icon={<Activity className="size-3.5 text-primary" />}
      action={
        <div className="flex items-center gap-2">
          <span className="hidden font-mono text-[9px] text-muted-foreground sm:inline">
            {report.ready ? `${report.total_trades} SIMULATED TRADES · ZERO LOOKAHEAD` : SYNCING}
          </span>
          <button
            type="button"
            onClick={onAutoCalibrate}
            disabled={!report.ready}
            className="inline-flex h-6 items-center gap-1 rounded border border-primary/50 bg-primary/12 px-2 font-mono text-[9px] font-semibold text-primary transition-colors hover:bg-primary/20 disabled:opacity-40"
          >
            <Sparkles className="size-2.5" aria-hidden="true" />
            AUTO-CALIBRATE
          </button>
        </div>
      }
    >
      {!report.ready ? (
        <div className="flex flex-1 items-center justify-center py-6 text-xs text-muted-foreground">
          {SYNCING} · awaiting hydrated OKX history for walk-forward audit…
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            <div className="rounded border border-border bg-muted/20 p-2">
              <div className="text-[8px] tracking-wider text-muted-foreground">ALL-TF WIN RATE</div>
              <div className={cn('mt-0.5 font-mono text-base font-semibold tabular-nums', report.win_rate_pct >= 55 ? 'text-positive' : 'text-foreground')}>
                {report.total_trades ? `${report.win_rate_pct.toFixed(1)}%` : '—'}
              </div>
            </div>
            <div className="rounded border border-border bg-muted/20 p-2">
              <div className="text-[8px] tracking-wider text-muted-foreground">EXPECTANCY</div>
              <div className={cn('mt-0.5 font-mono text-base font-semibold tabular-nums', tone(report.total_trades ? report.expectancy_r : null))}>
                {report.total_trades ? `${num(report.expectancy_r, 2, true)}R` : '—'}
              </div>
            </div>
            <div className="rounded border border-border bg-muted/20 p-2">
              <div className="text-[8px] tracking-wider text-muted-foreground">NET CUMULATIVE R</div>
              <div className={cn('mt-0.5 font-mono text-base font-semibold tabular-nums', tone(report.total_trades ? report.net_r : null))}>
                {report.total_trades ? `${num(report.net_r, 2, true)}R` : '—'}
              </div>
            </div>
            <div className="rounded border border-border bg-muted/20 p-2">
              <div className="text-[8px] tracking-wider text-muted-foreground">PROFIT FACTOR</div>
              <div className={cn('mt-0.5 font-mono text-base font-semibold tabular-nums', report.profit_factor >= 1.5 ? 'text-positive' : 'text-foreground')}>
                {report.total_trades ? (report.profit_factor >= 9.99 ? '∞' : report.profit_factor.toFixed(2)) : '—'}
              </div>
            </div>
            <div className="rounded border border-primary/35 bg-primary/8 p-2">
              <div className="flex items-center gap-1 text-[8px] tracking-wider text-primary"><Zap className="size-2.5" />TOP EDGE TF</div>
              <div className="mt-0.5 font-mono text-base font-semibold text-primary">
                {report.best_tf ? TF_LABEL[report.best_tf] : '—'}
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left font-mono text-[10px]">
              <thead>
                <tr className="border-b border-border font-sans text-[8px] tracking-wider text-muted-foreground">
                  <th className="py-1.5 pr-2">TF</th>
                  <th className="py-1.5 pr-2 text-right">BARS</th>
                  <th className="py-1.5 pr-2 text-right">TRADES</th>
                  <th className="py-1.5 pr-2 text-right">WIN %</th>
                  <th className="py-1.5 pr-2 text-right">TP1 / TP3</th>
                  <th className="py-1.5 pr-2 text-right">EXPECTANCY</th>
                  <th className="py-1.5 pr-2 text-right">NET R</th>
                  <th className="py-1.5 pr-2 text-right">PF</th>
                  <th className="py-1.5 pr-2 text-right">MAX DD</th>
                  <th className="py-1.5 text-right">APEX</th>
                </tr>
              </thead>
              <tbody>
                {TFS.map(tf => {
                  const s = report.per_tf[tf]
                  return (
                    <tr
                      key={tf}
                      onClick={() => onSelectTf(tf)}
                      className={cn(
                        'cursor-pointer border-b border-border/60 transition-colors hover:bg-muted/30',
                        tf === activeTf && 'bg-primary/5',
                      )}
                    >
                      <td className="py-1.5 pr-2 font-semibold text-foreground">
                        {TF_LABEL[tf]}
                        {report.best_tf === tf && <span className="ml-1 rounded bg-primary/15 px-1 text-[7px] text-primary">TOP</span>}
                      </td>
                      <td className="py-1.5 pr-2 text-right text-muted-foreground tabular-nums">{s.bars_tested}</td>
                      <td className="py-1.5 pr-2 text-right tabular-nums">{s.trades}</td>
                      <td className={cn('py-1.5 pr-2 text-right tabular-nums', s.trades > 0 && s.win_rate_pct >= 55 ? 'text-positive font-semibold' : 'text-muted-foreground')}>
                        {s.trades > 0 ? `${s.win_rate_pct.toFixed(1)}%` : '—'}
                      </td>
                      <td className="py-1.5 pr-2 text-right text-muted-foreground tabular-nums">
                        {s.trades > 0 ? `${s.tp1_hits} / ${s.tp3_hits}` : '—'}
                      </td>
                      <td className={cn('py-1.5 pr-2 text-right tabular-nums', tone(s.trades > 0 ? s.expectancy_r : null))}>
                        {s.trades > 0 ? `${num(s.expectancy_r, 2, true)}R` : '—'}
                      </td>
                      <td className={cn('py-1.5 pr-2 text-right tabular-nums', tone(s.trades > 0 ? s.net_r : null))}>
                        {s.trades > 0 ? `${num(s.net_r, 2, true)}R` : '—'}
                      </td>
                      <td className={cn('py-1.5 pr-2 text-right tabular-nums', s.profit_factor >= 1.5 ? 'text-positive' : 'text-muted-foreground')}>
                        {s.trades > 0 ? (s.profit_factor >= 9.99 ? '∞' : s.profit_factor.toFixed(2)) : '—'}
                      </td>
                      <td className="py-1.5 pr-2 text-right text-negative/80 tabular-nums">
                        {s.trades > 0 ? `-${s.max_dd_r.toFixed(2)}R` : '—'}
                      </td>
                      <td className="py-1.5 text-right text-primary tabular-nums">{s.apex_count}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          <div className="flex items-center gap-2 text-[9px] text-muted-foreground">
            <ShieldCheck className="size-3 shrink-0 text-primary" />
            <span>Replays your exact active settings (profile, agreement offset, P/D OTE gate, custom TP1/TP2/TP3 R-multiples) across hydrated OKX bars with zero lookahead.</span>
          </div>
        </div>
      )}
    </Panel>
  )
}

export function MicrostructureSummaryStrip({ book, micro }: { book: OrderBookL5; micro: TapeMicrostructure }) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      <div className="flex items-center justify-between rounded border border-border bg-card px-3 py-2 font-mono text-[10px]">
        <span className="flex items-center gap-1.5 font-sans text-[8px] tracking-wider text-muted-foreground"><Layers className="size-3 text-primary" />L5 OBI</span>
        <span className={cn('font-semibold tabular-nums', tone(book.ready ? book.obi_l5 : null))}>{book.ready ? `${book.obi_l5 >= 0 ? '+' : ''}${book.obi_l5.toFixed(1)}%` : '—'}</span>
      </div>
      <div className="flex items-center justify-between rounded border border-border bg-card px-3 py-2 font-mono text-[10px]">
        <span className="font-sans text-[8px] tracking-wider text-muted-foreground">MICROPRICE SKEW</span>
        <span className={cn('font-semibold tabular-nums', tone(book.ready ? book.microprice_skew_bps : null))}>{book.ready ? `${num(book.microprice_skew_bps, 2, true)} bps` : '—'}</span>
      </div>
      <div className="flex items-center justify-between rounded border border-border bg-card px-3 py-2 font-mono text-[10px]">
        <span className="flex items-center gap-1.5 font-sans text-[8px] tracking-wider text-muted-foreground"><Waves className="size-3 text-primary" />VPIN TOXICITY</span>
        <span className={cn('font-semibold tabular-nums', micro.ready && micro.vpin_pct >= 65 ? 'text-primary' : 'text-foreground')}>{micro.ready ? `${micro.vpin_pct.toFixed(0)}%` : '—'}</span>
      </div>
      <div className="flex items-center justify-between rounded border border-border bg-card px-3 py-2 font-mono text-[10px]">
        <span className="font-sans text-[8px] tracking-wider text-muted-foreground">WHALE NET Δ</span>
        <span className={cn('font-semibold tabular-nums', tone(micro.ready ? micro.whale_net_xau : null))}>{micro.ready ? `${num(micro.whale_net_xau, 2, true)} XAU` : '—'}</span>
      </div>
    </div>
  )
}
