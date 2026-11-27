'use client'

import { Activity, BarChart3, Layers, TrendingUp } from 'lucide-react'
import { TFS, TF_LABEL, type Tf } from '@/lib/xau/constants'
import { num, px, SYNCING, tone } from '@/lib/xau/format'
import type { Confluence, RegimeType, ResolvedSignal, ScalpCard, StructureType } from '@/lib/xau/types'
import { cn } from '@/lib/utils'
import { Panel } from './panel'

function StatRow({ label, value, valueClass }: { label: string; value: string; valueClass?: string }) {
  return (
    <div className="flex items-center justify-between gap-2 border-t border-border/60 py-1.5 text-[10px]">
      <span className="text-muted-foreground">{label}</span>
      <span className={cn('font-mono tabular-nums', valueClass)}>{value}</span>
    </div>
  )
}

const REGIME_STYLE: Record<RegimeType, { label: string; cls: string }> = {
  TRENDING_EXPANSION: { label: 'TREND EXP', cls: 'border-positive/40 bg-positive/10 text-positive' },
  PULLBACK_IN_TREND: { label: 'PULLBACK', cls: 'border-primary/40 bg-primary/10 text-primary' },
  SQUEEZE_COIL: { label: 'COIL', cls: 'border-amber-500/40 bg-amber-500/10 text-amber-400' },
  CHOP_RANGE: { label: 'CHOP', cls: 'border-border bg-muted/40 text-muted-foreground' },
}

const STRUCT_LABEL: Record<StructureType, { label: string; cls: string }> = {
  BOS_BULL: { label: 'BOS ↑', cls: 'text-positive' },
  CHOCH_BULL: { label: 'CHoCH ↑', cls: 'text-positive font-semibold' },
  BOS_BEAR: { label: 'BOS ↓', cls: 'text-negative' },
  CHOCH_BEAR: { label: 'CHoCH ↓', cls: 'text-negative font-semibold' },
  NONE: { label: '—', cls: 'text-muted-foreground' },
}

export function VolumeProfilePanel({ c, price }: { c: Confluence; price: number }) {
  const vp = c.vp
  const maxVol = vp.bins.reduce((m, b) => Math.max(m, b.vol), 1e-9)
  const ordered = [...vp.bins].reverse()
  const posLabel = vp.ready && vp.vah !== null && vp.val !== null && price > 0
    ? price > vp.vah ? 'ABOVE VAH (IMBALANCE ↑)' : price < vp.val ? 'BELOW VAL (IMBALANCE ↓)' : 'INSIDE VALUE AREA'
    : SYNCING

  return (
    <Panel
      title="00:00 UTC VOLUME PROFILE"
      action={<span className="font-mono text-[9px] text-primary">{posLabel}</span>}
    >
      <div className="mb-2 grid grid-cols-3 gap-2 rounded border border-border bg-muted/20 px-2.5 py-1.5 font-mono text-[10px]">
        <div>
          <div className="font-sans text-[8px] text-muted-foreground">VAL (70%)</div>
          <div>{px(vp.val, 2)}</div>
        </div>
        <div className="text-center">
          <div className="font-sans text-[8px] text-primary">VPOC</div>
          <div className="font-semibold text-primary">{px(vp.poc, 2)}</div>
        </div>
        <div className="text-right">
          <div className="font-sans text-[8px] text-muted-foreground">VAH (70%)</div>
          <div>{px(vp.vah, 2)}</div>
        </div>
      </div>

      {!vp.ready ? (
        <div className="flex flex-1 items-center justify-center py-6 text-xs text-muted-foreground">{SYNCING}</div>
      ) : (
        <div className="flex flex-col gap-0.5 font-mono text-[9px]" role="img" aria-label="Intraday 00:00 UTC volume profile histogram">
          {ordered.map((b, i) => {
            const width = Math.max(3, (b.vol / maxVol) * 100)
            const isPriceBin = price > 0 && Math.abs(b.price - price) <= Math.max(0.5, (ordered[0].price - ordered[ordered.length - 1].price) / ordered.length)
            return (
              <div key={i} className="grid grid-cols-[54px_1fr_42px] items-center gap-2">
                <span className={cn('tabular-nums', b.is_poc ? 'font-semibold text-primary' : isPriceBin ? 'font-semibold text-foreground' : 'text-muted-foreground')}>
                  {b.price.toFixed(1)}
                </span>
                <div className="relative h-2.5 overflow-hidden rounded-xs bg-muted/30">
                  <div
                    className={cn(
                      'h-full rounded-xs transition-[width] duration-300',
                      b.is_poc ? 'bg-primary' : b.in_va ? (b.delta >= 0 ? 'bg-positive/65' : 'bg-negative/65') : 'bg-muted-foreground/30',
                    )}
                    style={{ width: `${width}%` }}
                  />
                  {isPriceBin && <span className="absolute inset-y-0 right-1 my-auto h-1.5 w-1.5 rounded-full bg-foreground" title="Live price" />}
                </div>
                <span className={cn('text-right tabular-nums', b.delta >= 0 ? 'text-positive/80' : 'text-negative/80')}>
                  {b.delta >= 0 ? '+' : ''}{b.delta.toFixed(0)}
                </span>
              </div>
            )
          })}
        </div>
      )}
    </Panel>
  )
}

export function RegimeMatrixPanel({
  cards,
  active,
  onSelect,
}: {
  cards: Record<Tf, ScalpCard>
  active: Tf
  onSelect: (tf: Tf) => void
}) {
  return (
    <Panel
      title="8-TF QUANT REGIME & SMART MONEY STRUCTURE"
      action={<span className="flex items-center gap-1 text-[9px] text-muted-foreground"><Layers className="size-3 text-primary" />ADX · CHOP · BOS/CHoCH · OB</span>}
    >
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left font-mono text-[10px]">
          <thead>
            <tr className="border-b border-border font-sans text-[8px] tracking-wider text-muted-foreground">
              <th className="py-1.5 pr-2">TF</th>
              <th className="py-1.5 pr-2">REGIME</th>
              <th className="py-1.5 pr-2 text-right">ADX</th>
              <th className="py-1.5 pr-2 text-right">CHOP</th>
              <th className="py-1.5 pr-2">P/D · OTE</th>
              <th className="py-1.5 pr-2">SUPERTREND</th>
              <th className="py-1.5 pr-2">STRUCTURE</th>
              <th className="py-1.5 pr-2">ORDER BLOCK</th>
              <th className="py-1.5 text-right">GATES</th>
            </tr>
          </thead>
          <tbody>
            {TFS.map(tf => {
              const card = cards[tf]
              const q = card.quant
              const reg = q?.ready ? REGIME_STYLE[q.regime] : null
              const st = q?.ready ? STRUCT_LABEL[q.structure] : STRUCT_LABEL.NONE
              return (
                <tr
                  key={tf}
                  onClick={() => onSelect(tf)}
                  className={cn(
                    'cursor-pointer border-b border-border/60 transition-colors hover:bg-muted/30',
                    tf === active && 'bg-primary/5',
                  )}
                >
                  <td className="py-1.5 pr-2 font-semibold text-foreground">{TF_LABEL[tf]}</td>
                  <td className="py-1.5 pr-2">
                    {reg ? (
                      <span className={cn('rounded border px-1.5 py-0.5 text-[8px] font-medium', q?.squeeze_fire ? 'border-primary/50 bg-primary/15 text-primary' : reg.cls)}>
                        {q?.squeeze_fire ? 'SQZ FIRE' : reg.label}
                      </span>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </td>
                  <td className={cn('py-1.5 pr-2 text-right tabular-nums', q && q.adx >= 22 ? 'text-positive' : 'text-muted-foreground')}>
                    {q?.ready ? q.adx.toFixed(1) : '—'}
                  </td>
                  <td className={cn('py-1.5 pr-2 text-right tabular-nums', q && q.chop > 61.8 ? 'text-negative' : q && q.chop < 45 ? 'text-positive' : 'text-muted-foreground')}>
                    {q?.ready ? q.chop.toFixed(1) : '—'}
                  </td>
                  <td className="py-1.5 pr-2 tabular-nums">
                    {q?.ready ? (
                      <span className={q.pd_zone === 'DISCOUNT' ? 'text-positive' : q.pd_zone === 'PREMIUM' ? 'text-negative' : 'text-muted-foreground'}>
                        {q.pd_zone.slice(0, 4)} {q.pd_pct.toFixed(0)}%{q.in_ote ? ' · OTE' : ''}
                      </span>
                    ) : '—'}
                  </td>
                  <td className="py-1.5 pr-2 tabular-nums">
                    {q?.ready ? (
                      <span className={q.supertrend_dir === 'LONG' ? 'text-positive' : 'text-negative'}>
                        {q.supertrend_dir === 'LONG' ? '↑' : '↓'} {q.supertrend_level.toFixed(1)}
                      </span>
                    ) : '—'}
                  </td>
                  <td className={cn('py-1.5 pr-2', st.cls)}>
                    {st.label}
                    {q?.structure_level ? <span className="ml-1 text-[9px] text-muted-foreground">{q.structure_level.toFixed(1)}</span> : null}
                  </td>
                  <td className="py-1.5 pr-2">
                    {q?.order_block ? (
                      <span className={q.order_block.side === 'BULL' ? 'text-positive' : 'text-negative'}>
                        {q.order_block.side} {q.order_block.bottom.toFixed(1)}–{q.order_block.top.toFixed(1)}
                      </span>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </td>
                  <td className={cn('py-1.5 text-right tabular-nums', card.gates_passed === (card.gates.length || 12) ? 'font-semibold text-positive' : 'text-muted-foreground')}>
                    {card.gates.length ? `${card.gates_passed}/${card.gates.length}` : '—'}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </Panel>
  )
}

export function PerformanceAnalyticsPanel({ history }: { history: ResolvedSignal[] }) {
  const total = history.length
  const wins = history.filter(h => h.outcome === 'RESOLVED_WIN')
  const losses = history.filter(h => h.outcome === 'RESOLVED_LOSS')
  const winRate = total > 0 ? (wins.length / total) * 100 : null
  const netR = history.reduce((s, h) => s + h.r_multiple, 0)
  const expectancy = total > 0 ? netR / total : null
  const grossWin = wins.reduce((s, h) => s + Math.max(0, h.r_multiple), 0)
  const grossLoss = Math.abs(losses.reduce((s, h) => s + Math.min(0, h.r_multiple), 0))
  const profitFactor = grossLoss > 0 ? grossWin / grossLoss : grossWin > 0 ? 99 : null
  const aPlus = history.filter(h => h.signal.grade === 'A+')
  const aPlusWinRate = aPlus.length > 0 ? (aPlus.filter(h => h.outcome === 'RESOLVED_WIN').length / aPlus.length) * 100 : null

  return (
    <Panel
      title="SESSION EDGE & EXPECTANCY"
      action={<span className="flex items-center gap-1 font-mono text-[9px] text-muted-foreground"><BarChart3 className="size-3 text-primary" />{total} RESOLVED</span>}
    >
      <div className="grid grid-cols-2 gap-2 pb-2">
        <div className="rounded border border-border bg-muted/20 p-2">
          <div className="flex items-center gap-1 text-[8px] tracking-wider text-muted-foreground"><TrendingUp className="size-2.5 text-primary" />WIN RATE</div>
          <div className={cn('mt-1 font-mono text-lg font-semibold tabular-nums', winRate !== null && winRate >= 55 ? 'text-positive' : 'text-foreground')}>
            {winRate === null ? '—' : `${winRate.toFixed(1)}%`}
          </div>
        </div>
        <div className="rounded border border-border bg-muted/20 p-2">
          <div className="flex items-center gap-1 text-[8px] tracking-wider text-muted-foreground"><Activity className="size-2.5 text-primary" />EXPECTANCY</div>
          <div className={cn('mt-1 font-mono text-lg font-semibold tabular-nums', tone(expectancy))}>
            {expectancy === null ? '—' : `${num(expectancy, 2, true)}R`}
          </div>
        </div>
      </div>
      <StatRow label="Net cumulative R" value={total ? `${num(netR, 2, true)}R` : '—'} valueClass={tone(total ? netR : null)} />
      <StatRow label="Profit factor" value={profitFactor === null ? '—' : profitFactor >= 99 ? '∞' : profitFactor.toFixed(2)} valueClass={profitFactor !== null && profitFactor >= 1.5 ? 'text-positive' : undefined} />
      <StatRow label="A+ grade win rate" value={aPlusWinRate === null ? '—' : `${aPlusWinRate.toFixed(1)}% (${aPlus.length})`} valueClass="text-primary" />
      <StatRow label="Wins / Losses / Expired" value={`${wins.length} / ${losses.length} / ${total - wins.length - losses.length}`} />
    </Panel>
  )
}
