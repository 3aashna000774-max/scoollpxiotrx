'use client'

import { Bell, Crosshair, RotateCcw, ShieldCheck, SlidersHorizontal } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { DEFAULT_SETTINGS, playLockChime } from '@/lib/xau/quant'
import type { LockProfile, TerminalSettings } from '@/lib/xau/types'
import { cn } from '@/lib/utils'

const PROFILES: { id: LockProfile; title: string; desc: string }[] = [
  { id: 'A_PLUS_SNIPER', title: 'A+ Sniper Only', desc: 'Locks exclusively on 10/10 gate A+ setups with ≥ 6/8 TF alignment & BOS/CHoCH/OB confirmation.' },
  { id: 'INSTITUTIONAL', title: 'Institutional A / A+', desc: 'Recommended balance. Blocks B-grade trades and dead CHOP regimes; locks A and A+ setups.' },
  { id: 'STANDARD', title: 'Standard 10-Gate', desc: 'Locks any direction that passes all 10 institutional close-candle gates (A+, A, and B).' },
]

export function SettingsDialog({
  open,
  onOpenChange,
  settings,
  onUpdate,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  settings: TerminalSettings
  onUpdate: (patch: Partial<TerminalSettings>) => void
}) {
  const riskUsd = (settings.accountEquity * settings.riskPct) / 100

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg border-border bg-card">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-sm tracking-wider">
            <SlidersHorizontal className="size-4 text-primary" />
            A+ STRATEGY & RISK DESK CONFIG
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Customize lock strictness, killzone gating, and live position sizing across all 8 timeframes. Existing sealed locks remain immutable.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4 pt-1">
          <div>
            <div className="mb-2 flex items-center gap-1.5 text-[10px] font-medium tracking-wider text-muted-foreground">
              <Crosshair className="size-3 text-primary" />
              LOCK STRICTNESS PROFILE
            </div>
            <div className="grid gap-2">
              {PROFILES.map(p => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onUpdate({ profile: p.id })}
                  className={cn(
                    'rounded-md border p-2.5 text-left transition-colors',
                    settings.profile === p.id ? 'border-primary bg-primary/10' : 'border-border bg-muted/20 hover:border-primary/40',
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold text-foreground">{p.title}</span>
                    {settings.profile === p.id && <span className="font-mono text-[9px] text-primary">ACTIVE</span>}
                  </div>
                  <p className="mt-1 text-[11px] text-muted-foreground">{p.desc}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 border-t border-border pt-3">
            <label className="flex flex-col gap-1">
              <span className="text-[10px] tracking-wider text-muted-foreground">ACCOUNT EQUITY (USD)</span>
              <input
                type="number"
                min={100}
                max={10000000}
                step={500}
                value={settings.accountEquity}
                onChange={e => {
                  const v = Number(e.target.value)
                  if (Number.isFinite(v) && v >= 100) onUpdate({ accountEquity: v })
                }}
                className="h-8 rounded border border-border bg-background px-2.5 font-mono text-xs text-foreground focus:border-primary focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[10px] tracking-wider text-muted-foreground">RISK PER TRADE (%)</span>
              <input
                type="number"
                min={0.1}
                max={10}
                step={0.25}
                value={settings.riskPct}
                onChange={e => {
                  const v = Number(e.target.value)
                  if (Number.isFinite(v) && v >= 0.1 && v <= 10) onUpdate({ riskPct: v })
                }}
                className="h-8 rounded border border-border bg-background px-2.5 font-mono text-xs text-foreground focus:border-primary focus:outline-none"
              />
            </label>
            <div className="col-span-2 flex items-center justify-between rounded border border-border bg-muted/20 px-3 py-2 font-mono text-[11px]">
              <span className="text-muted-foreground">1R Dollar Risk per Scalp</span>
              <span className="font-semibold text-primary">${riskUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
            </div>
          </div>

          <div className="flex flex-col gap-2.5 border-t border-border pt-3">
            <label className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-[10px] tracking-wider text-muted-foreground">
                <span>AGREEMENT THRESHOLD OFFSET</span>
                <span className="font-mono text-primary">{settings.agreementOffset >= 0 ? `+${settings.agreementOffset}%` : `${settings.agreementOffset}%`}</span>
              </div>
              <input
                type="range"
                min={-6}
                max={10}
                step={1}
                value={settings.agreementOffset}
                onChange={e => onUpdate({ agreementOffset: Number(e.target.value) })}
                className="accent-primary"
              />
            </label>

            <div className="flex items-center justify-between rounded border border-border bg-muted/20 px-3 py-2">
              <div>
                <div className="text-xs font-medium">Killzone-Only Lock Gate</div>
                <div className="text-[10px] text-muted-foreground">Only allow new locks during London (07–10 UTC) & NY Overlap (12–16 UTC)</div>
              </div>
              <input
                type="checkbox"
                checked={settings.killzoneOnly}
                onChange={e => onUpdate({ killzoneOnly: e.target.checked })}
                className="size-4 accent-primary"
                aria-label="Enable Killzone-Only Lock Gate"
              />
            </div>

            <div className="flex items-center justify-between rounded border border-border bg-muted/20 px-3 py-2">
              <div>
                <div className="text-xs font-medium">A+ Lock Audio Chime</div>
                <div className="text-[10px] text-muted-foreground">Synthesized chime when a new close-confirmed scalp locks</div>
              </div>
              <div className="flex items-center gap-2">
                <Button type="button" size="sm" variant="outline" className="h-6 px-2 text-[10px]" onClick={() => playLockChime('A+')}>
                  <Bell className="mr-1 size-3" />Test
                </Button>
                <input
                  type="checkbox"
                  checked={settings.soundAlerts}
                  onChange={e => onUpdate({ soundAlerts: e.target.checked })}
                  className="size-4 accent-primary"
                  aria-label="Enable A+ Lock Audio Chime"
                />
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
