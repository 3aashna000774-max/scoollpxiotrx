'use client'

import { Bell, Crosshair, RotateCcw, ShieldCheck, SlidersHorizontal, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { DEFAULT_SETTINGS, playLockChime } from '@/lib/xau/quant'
import type { LockProfile, TerminalSettings, TrailMode } from '@/lib/xau/types'
import { cn } from '@/lib/utils'

const PROFILES: { id: LockProfile; title: string; desc: string }[] = [
  { id: 'A_PP_APEX', title: 'A++ Apex Sniper (Highest Precision)', desc: 'Locks exclusively on 12/12 gate A++ setups: Macro HTF aligned + BOS/CHoCH/OB + OTE/L5 Microstructure.' },
  { id: 'A_PLUS_SNIPER', title: 'A+ Sniper Only', desc: 'Locks A++ and A+ setups with 12/12 gates, ≥ 6/8 TF alignment & structural confirmation.' },
  { id: 'INSTITUTIONAL', title: 'Institutional A / A+', desc: 'Balanced institutional flow. Blocks B-grade setups and chop regimes; locks A, A+, and A++.' },
  { id: 'STANDARD', title: 'Standard 12-Gate', desc: 'Locks any direction that passes all 12 institutional close-candle gates (A++ through B).' },
]

const TRAIL_MODES: { id: TrailMode; label: string; desc: string }[] = [
  { id: 'BREAKEVEN_TP1', label: 'BE @ TP1 → TP1 @ TP2', desc: 'Classic institutional step-trail' },
  { id: 'ATR_CHANDELIER', label: 'ATR Chandelier', desc: '1.2× ATR dynamic trail after TP1' },
  { id: 'STRUCTURE_TRAIL', label: 'SuperTrend Trail', desc: 'Trails confirmed SuperTrend level' },
]

export function SettingsDialog({
  open,
  onOpenChange,
  settings,
  onUpdate,
  onAutoCalibrate,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  settings: TerminalSettings
  onUpdate: (patch: Partial<TerminalSettings>) => void
  onAutoCalibrate?: () => void
}) {
  const riskUsd = (settings.accountEquity * settings.riskPct) / 100

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[88svh] max-w-xl overflow-y-auto border-border bg-card">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-sm tracking-wider">
            <SlidersHorizontal className="size-4 text-primary" />
            A++ STRATEGY, MICROSTRUCTURE & RISK DESK
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Customize 12-gate lock strictness, R-multiples, trailing stop algorithm, and leverage sizing across all 8 timeframes. Existing sealed locks remain immutable.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4 pt-1">
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-[10px] font-medium tracking-wider text-muted-foreground">
                <Crosshair className="size-3 text-primary" />
                LOCK STRICTNESS PROFILE
              </span>
              {onAutoCalibrate && (
                <button
                  type="button"
                  onClick={onAutoCalibrate}
                  className="inline-flex items-center gap-1 rounded border border-primary/40 bg-primary/10 px-2 py-0.5 font-mono text-[9px] text-primary hover:bg-primary/20"
                >
                  <Sparkles className="size-2.5" />Auto-Calibrate on Live History
                </button>
              )}
            </div>
            <div className="grid gap-1.5">
              {PROFILES.map(p => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onUpdate({ profile: p.id })}
                  className={cn(
                    'rounded-md border p-2 text-left transition-colors',
                    settings.profile === p.id ? 'border-primary bg-primary/10' : 'border-border bg-muted/20 hover:border-primary/40',
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] font-semibold text-foreground">{p.title}</span>
                    {settings.profile === p.id && <span className="font-mono text-[9px] text-primary">ACTIVE</span>}
                  </div>
                  <p className="mt-0.5 text-[10px] text-muted-foreground">{p.desc}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 border-t border-border pt-3 sm:grid-cols-4">
            <label className="flex flex-col gap-1">
              <span className="text-[9px] tracking-wider text-muted-foreground">EQUITY (USD)</span>
              <input
                type="number"
                min={100}
                max={10000000}
                step={500}
                value={settings.accountEquity}
                onChange={e => { const v = Number(e.target.value); if (Number.isFinite(v) && v >= 100) onUpdate({ accountEquity: v }) }}
                className="h-8 rounded border border-border bg-background px-2 font-mono text-xs text-foreground focus:border-primary focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[9px] tracking-wider text-muted-foreground">RISK / TRADE (%)</span>
              <input
                type="number"
                min={0.1}
                max={10}
                step={0.25}
                value={settings.riskPct}
                onChange={e => { const v = Number(e.target.value); if (Number.isFinite(v) && v >= 0.1 && v <= 10) onUpdate({ riskPct: v }) }}
                className="h-8 rounded border border-border bg-background px-2 font-mono text-xs text-foreground focus:border-primary focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[9px] tracking-wider text-muted-foreground">LEVERAGE (X)</span>
              <input
                type="number"
                min={1}
                max={100}
                step={5}
                value={settings.leverage}
                onChange={e => { const v = Number(e.target.value); if (Number.isFinite(v) && v >= 1 && v <= 100) onUpdate({ leverage: Math.round(v) }) }}
                className="h-8 rounded border border-border bg-background px-2 font-mono text-xs text-foreground focus:border-primary focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[9px] tracking-wider text-muted-foreground">MAX DAILY DD (R)</span>
              <input
                type="number"
                min={1}
                max={10}
                step={0.5}
                value={settings.maxDailyLossR}
                onChange={e => { const v = Number(e.target.value); if (Number.isFinite(v) && v >= 1 && v <= 10) onUpdate({ maxDailyLossR: v }) }}
                className="h-8 rounded border border-border bg-background px-2 font-mono text-xs text-foreground focus:border-primary focus:outline-none"
              />
            </label>
            <div className="col-span-2 flex items-center justify-between rounded border border-border bg-muted/20 px-3 py-1.5 font-mono text-[10px] sm:col-span-4">
              <span className="text-muted-foreground">1R Risk / Scalp · Daily Loss Guard ({settings.maxDailyLossR}R)</span>
              <span className="font-semibold text-primary">
                ${riskUsd.toFixed(0)} · Guard ${(riskUsd * settings.maxDailyLossR).toFixed(0)}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5 border-t border-border pt-3">
            <label className="flex flex-col gap-1">
              <span className="text-[9px] tracking-wider text-muted-foreground">TP1 TARGET (R)</span>
              <input
                type="number"
                min={0.6}
                max={2.0}
                step={0.1}
                value={settings.tp1R}
                onChange={e => { const v = Number(e.target.value); if (Number.isFinite(v) && v >= 0.6 && v <= 2.0) onUpdate({ tp1R: v }) }}
                className="h-8 rounded border border-border bg-background px-2 font-mono text-xs text-positive focus:border-primary focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[9px] tracking-wider text-muted-foreground">TP2 TARGET (R)</span>
              <input
                type="number"
                min={1.4}
                max={4.0}
                step={0.1}
                value={settings.tp2R}
                onChange={e => { const v = Number(e.target.value); if (Number.isFinite(v) && v >= 1.4 && v <= 4.0) onUpdate({ tp2R: v }) }}
                className="h-8 rounded border border-border bg-background px-2 font-mono text-xs text-positive focus:border-primary focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[9px] tracking-wider text-muted-foreground">TP3 RUNNER (R)</span>
              <input
                type="number"
                min={2.2}
                max={6.0}
                step={0.1}
                value={settings.tp3R}
                onChange={e => { const v = Number(e.target.value); if (Number.isFinite(v) && v >= 2.2 && v <= 6.0) onUpdate({ tp3R: v }) }}
                className="h-8 rounded border border-border bg-background px-2 font-mono text-xs text-positive focus:border-primary focus:outline-none"
              />
            </label>
          </div>

          <div className="border-t border-border pt-3">
            <div className="mb-1.5 text-[9px] font-medium tracking-wider text-muted-foreground">POST-TP1 TRAILING STOP ALGORITHM</div>
            <div className="grid grid-cols-3 gap-1.5">
              {TRAIL_MODES.map(m => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onUpdate({ trailMode: m.id })}
                  className={cn(
                    'rounded border p-2 text-left transition-colors',
                    settings.trailMode === m.id ? 'border-primary bg-primary/10' : 'border-border bg-muted/20 hover:border-primary/40',
                  )}
                >
                  <div className="font-mono text-[10px] font-semibold text-foreground">{m.label}</div>
                  <div className="mt-0.5 text-[9px] text-muted-foreground">{m.desc}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2 border-t border-border pt-3">
            <label className="flex flex-col gap-1">
              <div className="flex items-center justify-between text-[10px] tracking-wider text-muted-foreground">
                <span>AGREEMENT THRESHOLD OFFSET</span>
                <span className="font-mono text-primary">{settings.agreementOffset >= 0 ? `+${settings.agreementOffset}%` : `${settings.agreementOffset}%`}</span>
              </div>
              <input
                type="range"
                min={-8}
                max={12}
                step={1}
                value={settings.agreementOffset}
                onChange={e => onUpdate({ agreementOffset: Number(e.target.value) })}
                className="accent-primary"
              />
            </label>

            <div className="grid gap-1.5 sm:grid-cols-2">
              <label className="flex items-center justify-between gap-2 rounded border border-border bg-muted/20 px-2.5 py-2">
                <div>
                  <div className="text-[11px] font-medium">Killzone-Only Gate</div>
                  <div className="text-[9px] text-muted-foreground">London 07–10 & NY 12–16 UTC</div>
                </div>
                <input type="checkbox" checked={settings.killzoneOnly} onChange={e => onUpdate({ killzoneOnly: e.target.checked })} className="size-4 accent-primary" />
              </label>

              <label className="flex items-center justify-between gap-2 rounded border border-border bg-muted/20 px-2.5 py-2">
                <div>
                  <div className="text-[11px] font-medium">Strict P/D & OTE Gate</div>
                  <div className="text-[9px] text-muted-foreground">Block chasing extreme premium/discount</div>
                </div>
                <input type="checkbox" checked={settings.strictPdZone} onChange={e => onUpdate({ strictPdZone: e.target.checked })} className="size-4 accent-primary" />
              </label>

              <label className="flex items-center justify-between gap-2 rounded border border-border bg-muted/20 px-2.5 py-2">
                <div>
                  <div className="text-[11px] font-medium">L5 Orderbook & Tape Gate</div>
                  <div className="text-[9px] text-muted-foreground">Block opposing walls & high VPIN</div>
                </div>
                <input type="checkbox" checked={settings.strictBookFlow} onChange={e => onUpdate({ strictBookFlow: e.target.checked })} className="size-4 accent-primary" />
              </label>

              <div className="flex items-center justify-between gap-2 rounded border border-border bg-muted/20 px-2.5 py-2">
                <div>
                  <div className="text-[11px] font-medium">A++ Lock Audio Chime</div>
                  <div className="text-[9px] text-muted-foreground">Four-note chime on A++ lock</div>
                </div>
                <div className="flex items-center gap-1.5">
                  <Button type="button" size="sm" variant="outline" className="h-6 px-1.5 text-[9px]" onClick={() => playLockChime('A++')}>
                    <Bell className="mr-1 size-2.5" />Test
                  </Button>
                  <input type="checkbox" checked={settings.soundAlerts} onChange={e => onUpdate({ soundAlerts: e.target.checked })} className="size-4 accent-primary" aria-label="Enable A++ Lock Audio Chime" />
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-border pt-3">
            <Button type="button" variant="ghost" size="sm" className="text-xs text-muted-foreground" onClick={() => onUpdate(DEFAULT_SETTINGS)}>
              <RotateCcw className="mr-1.5 size-3" />Reset defaults
            </Button>
            <Button type="button" size="sm" onClick={() => onOpenChange(false)}>
              <ShieldCheck className="mr-1.5 size-3.5" />Apply to Engine
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
