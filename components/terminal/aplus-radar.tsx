'use client'

import { Bell, BellOff, Crosshair, Flame, ShieldCheck, SlidersHorizontal, Sparkles, Target } from 'lucide-react'
import { TFS, TF_LABEL, type Tf } from '@/lib/xau/constants'
import { dirTone, pct, px } from '@/lib/xau/format'
import type { Confluence, LockProfile, OrderBookL5, ScalpCard, TapeMicrostructure, TerminalSettings } from '@/lib/xau/types'
import { cn } from '@/lib/utils'

const PROFILE_LABEL: Record<LockProfile, string> = {
  A_PP_APEX: 'A++ APEX',
  A_PLUS_SNIPER: 'A+ SNIPER',
  INSTITUTIONAL: 'A / A+ INST',
  STANDARD: '12-GATE STD',
}

const NEXT_PROFILE: Record<LockProfile, LockProfile> = {
  A_PP_APEX: 'A_PLUS_SNIPER',
  A_PLUS_SNIPER: 'INSTITUTIONAL',
  INSTITUTIONAL: 'A_PP_APEX',
  STANDARD: 'A_PLUS_SNIPER',
}

function rankCard(c: ScalpCard): number {
  if (c.is_locked && c.locked_signal) {
    const g = c.locked_signal.grade === 'A++' ? 4000 : c.locked_signal.grade === 'A+' ? 3200 : c.locked_signal.grade === 'A' ? 2500 : 2000
    return g + c.locked_signal.locked_agreement_pct
  }
  if (c.lock_state === 'SYNCING') return -1
  const g = c.candidate_grade === 'A++' ? 600 : c.candidate_grade === 'A+' ? 400 : c.candidate_grade === 'A' ? 200 : 0
  return c.gates_passed * 100 + g + c.closed_agreement_pct
}

export function APlusRadar({
  cards,
  confluence,
  book,
  micro,
  settings,
  activeTf,
  onSelectTf,
  onUpdateSettings,
  onOpenSettings,
}: {
  cards: Record<Tf, ScalpCard>
  confluence: Confluence
  book?: OrderBookL5
  micro?: TapeMicrostructure
  settings: TerminalSettings
  activeTf: Tf
  onSelectTf: (tf: Tf) => void
  onUpdateSettings: (patch: Partial<TerminalSettings>) => void
  onOpenSettings: () => void
}) {
  const ranked = [...TFS].map(tf => cards[tf]).sort((a, b) => rankCard(b) - rankCard(a))
  const top = ranked[0]
  const lockedCount = TFS.filter(tf => cards[tf].is_locked).length
  const apexCount = TFS.filter(tf => {
    const g = cards[tf].locked_signal?.grade ?? cards[tf].candidate_grade
    return g === 'A++' || g === 'A+'
  }).length
  const kz = confluence.killzone
  const vp = confluence.vp
  const riskUsd = (settings.accountEquity * settings.riskPct) / 100

  const topSig = top?.locked_signal
  const topDir = topSig?.direction ?? top?.closed_dir ?? 'SYNCING'
  const topAgree = topSig ? topSig.locked_agreement_pct : top?.closed_agreement_pct ?? 0
  const topGrade = topSig?.grade ?? top?.candidate_grade

  const kzTone = kz.quality === 'PEAK'
    ? 'border-positive/40 bg-positive/10 text-positive'
    : kz.quality === 'HIGH'
      ? 'border-primary/40 bg-primary/10 text-primary'
      : 'border-border bg-muted/40 text-muted-foreground'

  return (
    <section aria-label="A++ Apex Scalp Radar and Gold Killzone Command Strip" className="grid gap-3 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_auto]">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-primary/35 bg-card px-3.5 py-2.5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-md border border-primary/45 bg-primary/12 text-primary">
            <Sparkles className="size-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[9px] font-medium tracking-[0.14em] text-primary">A++ APEX SCALP RADAR</span>
              <span className="rounded border border-border px-1.5 py-0.5 font-mono text-[8px] text-muted-foreground">
                {lockedCount} LOCKED · {apexCount} A+/A++
              </span>
              {top && top.lock_state !== 'SYNCING' && (
                <button
                  type="button"
                  onClick={() => onSelectTf(top.tf)}
                  className={cn(
                    'inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[9px] font-semibold transition-colors',
                    top.tf === activeTf ? 'border-primary bg-primary/15 text-primary' : 'border-border hover:border-primary/40 text-foreground',
                  )}
                >
                  <Target className="size-2.5" aria-hidden="true" />
                  TOP: {TF_LABEL[top.tf]}
                  {topGrade && <span className="text-primary">{topGrade}</span>}
                </button>
              )}
              {top?.quant?.ready && top.quant.squeeze_fire && (
                <span className="rounded border border-primary/50 bg-primary/15 px-1.5 py-0.5 font-mono text-[8px] font-semibold text-primary">
                  SQUEEZE FIRE
                </span>
              )}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 font-mono text-[10px] text-muted-foreground">
              {top && top.lock_state !== 'SYNCING' ? (
                <>
                  <span className={cn('font-semibold', dirTone(topDir))}>
                    {topSig ? `LOCKED ${topDir}` : `SCAN ${topDir}`}
                  </span>
                  <span>Agree {pct(topAgree)}</span>
                  <span>Gates {top.gates_passed}/{top.gates.length || 12}</span>
                  {top.quant?.ready && (
                    <span>
                      {top.quant.pd_zone} {top.quant.pd_pct.toFixed(0)}%{top.quant.in_ote ? ' · OTE' : ''}
                    </span>
                  )}
                  {book?.ready && (
                    <span className={book.obi_l5 >= 10 ? 'text-positive' : book.obi_l5 <= -10 ? 'text-negative' : ''}>
                      OBI {book.obi_l5 >= 0 ? '+' : ''}{book.obi_l5.toFixed(0)}%
                    </span>
                  )}
                  {micro?.ready && (
                    <span>VPIN {micro.vpin_pct.toFixed(0)}%</span>
                  )}
                </>
              ) : (
                <span>Warming 12-gate institutional A++ scanner across 8 timeframes…</span>
              )}
            </div>
          </div>
        </div>
        {top && top.lock_state !== 'SYNCING' && (
          <div className="flex shrink-0 items-center gap-3 border-l border-border pl-3 font-mono text-[10px]">
            <div>
              <div className="font-sans text-[8px] text-muted-foreground">IDEAL LIMIT</div>
              <div className="text-primary">{px(topSig?.ideal_entry ?? top.preview?.ideal)}</div>
            </div>
            <div>
              <div className="font-sans text-[8px] text-muted-foreground">STOP</div>
              <div className="text-negative">{px(topSig?.initial_sl ?? top.preview?.sl)}</div>
            </div>
            <div>
              <div className="font-sans text-[8px] text-muted-foreground">TP1 ({settings.tp1R.toFixed(1)}R)</div>
              <div className="text-positive">{px(topSig?.tp1_price ?? top.preview?.tp1)}</div>
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-card px-3.5 py-2.5">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <Flame className={cn('size-3', kz.active_killzone ? 'text-positive' : 'text-muted-foreground')} aria-hidden="true" />
            <span className={cn('rounded border px-1.5 py-0.5 font-mono text-[9px] font-semibold', kzTone)}>
              {kz.label} · {kz.quality}
            </span>
            {(confluence.asian_high_sweep || confluence.asian_low_sweep) && (
              <span className="rounded border border-primary/40 bg-primary/10 px-1 py-0.5 font-mono text-[8px] text-primary">
                ASIAN SWEEP
              </span>
            )}
          </div>
          <div className="mt-1 truncate text-[9px] text-muted-foreground">{kz.next_label}</div>
        </div>
        <div className="flex items-center gap-3 border-l border-border pl-3 font-mono text-[10px]">
          <div>
            <div className="font-sans text-[8px] text-muted-foreground">VAL</div>
            <div>{px(vp.val, 1)}</div>
          </div>
          <div>
            <div className="font-sans text-[8px] text-primary">VPOC</div>
            <div className="font-semibold text-primary">{px(vp.poc, 1)}</div>
          </div>
          <div>
            <div className="font-sans text-[8px] text-muted-foreground">VAH</div>
            <div>{px(vp.vah, 1)}</div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-md border border-border bg-card px-3 py-2">
        <button
          type="button"
          onClick={() => onUpdateSettings({ profile: NEXT_PROFILE[settings.profile] })}
          className={cn(
            'inline-flex h-7 items-center gap-1.5 rounded border px-2 font-mono text-[9px] font-semibold transition-colors',
            settings.profile === 'A_PP_APEX' || settings.profile === 'A_PLUS_SNIPER'
              ? 'border-primary/55 bg-primary/15 text-primary'
              : 'border-border bg-muted/30 text-foreground hover:border-primary/40',
          )}
          title="Cycle lock profile: A++ APEX → A+ SNIPER → A/A+ INST"
        >
          <Crosshair className="size-3" aria-hidden="true" />
          {PROFILE_LABEL[settings.profile]}
        </button>

        <button
          type="button"
          onClick={() => onUpdateSettings({ soundAlerts: !settings.soundAlerts })}
          aria-pressed={settings.soundAlerts}
          aria-label={settings.soundAlerts ? 'Disable A+ audio chime' : 'Enable A+ audio chime'}
          title={settings.soundAlerts ? 'A+ Audio Chime ON' : 'A+ Audio Chime OFF'}
          className={cn(
            'inline-flex size-7 items-center justify-center rounded border transition-colors',
            settings.soundAlerts ? 'border-positive/40 bg-positive/10 text-positive' : 'border-border text-muted-foreground hover:text-foreground',
          )}
        >
          {settings.soundAlerts ? <Bell className="size-3.5" /> : <BellOff className="size-3.5" />}
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          className="inline-flex h-7 items-center gap-1.5 rounded border border-border bg-muted/30 px-2.5 font-mono text-[9px] text-foreground transition-colors hover:border-primary/50 hover:text-primary"
        >
          <SlidersHorizontal className="size-3" aria-hidden="true" />
          <span>RISK ${riskUsd.toFixed(0)} · {settings.leverage}x</span>
          <ShieldCheck className="size-3 text-primary" aria-hidden="true" />
        </button>
      </div>
    </section>
  )
}
