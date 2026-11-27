'use client'

import { Activity, CandlestickChart, Layers, LockKeyhole, Radio, ScanLine, ShieldCheck, Waves } from 'lucide-react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'

const sections = [
  { icon: Waves, title: '01 · Solution A order flow + L5 books5 microstructure', body: 'Mechanism 1 estimates historical 1m bars with a 70% CLV / 30% body hybrid; Mechanism 4 overlays today’s tick-exact ring-buffer; Mechanism 3 replaces covered 1m bars with ~1,000 real OKX taker prints; Mechanism 2 rolls 1m deltas into 3m–4H. Live OKX `books5` depth computes weighted 5-level Order Book Imbalance (OBI), Stoikov Microprice skew (bps), and resting liquidity walls, while live trades compute 10s/30s/60s velocity, volume-clocked VPIN order-flow toxicity, and adaptive whale print delta.' },
  { icon: Radio, title: '02 · Zero-polling dual WebSocket', body: 'K-lines stream on /ws/v5/business; BBO tick-by-tick, books5 L5 depth, trades, liquidations, mark, index, funding and open interest stream on /ws/v5/public. Both open before REST hydration and buffer frames until Solution A completes. Gaps heal automatically via before=/after= cursors with a dead-man’s switch.' },
  { icon: Layers, title: '03 · 12-Gate Institutional A++ Signal Lock', body: 'Every timeframe evaluates 12 deterministic gates strictly on candle close: LIVE feed & fresh quote, closed candle intelligence ≥ 55, close-confirmed agreement ≥ threshold, weighted MTF alignment, HTF + Macro anchor alignment, non-chop / TTM Squeeze Fire / Killzone regime, BOS/CHoCH/SuperTrend/OB structure, Premium/Discount & OTE value location, L5 Book OBI & VPIN flow check, no RSI/2SD exhaustion, tight spread, and structural room to TP1. Setups passing 12/12 with high headroom + microstructure/OTE alignment earn the A++ Apex Sniper grade.' },
  { icon: CandlestickChart, title: '04 · Gold-specific SMC, OTE & Session Liquidity', body: 'Tracks Midnight 00:00 UTC Open, Asian High/Low sweeps during London Open (07–10 UTC), London High/Low, PDH/PDL sweeps, 00:00 UTC Session Volume Profile (VPOC / VAH / VAL), Bollinger-inside-Keltner TTM Squeeze Fire, SuperTrend (ATR 10, 2.2), and 30-bar dealing-range Premium/Discount with Optimal Trade Entry (61.8%–78.6%).' },
  { icon: ScanLine, title: '05 · Smart Ideal Limit Entry & 3 Trailing Modes', body: 'Ideal limit entries prioritize OTE 70.5% → unmitigated Order Block edge → nearest open FVG edge → Session VPOC → signal candle 50% → 33% risk. Post-TP1 trailing supports classic BE@TP1 / TP1@TP2, 1.2× ATR Chandelier, or confirmed SuperTrend structure trailing.' },
  { icon: Activity, title: '06 · Zero-lookahead 8-TF Walk-Forward Audit', body: 'Replays your active lock profile, P/D filter, agreement offset, and custom TP1/TP2/TP3 R-multiples across the hydrated OKX candle history on all 8 timeframes with zero lookahead, reporting Win Rate, Profit Factor, Expectancy (R), and Max Drawdown plus one-click Auto-Calibration.' },
  { icon: LockKeyhole, title: '07 · Immutable FNV-1a Sealed Locks', body: 'Entry, ideal limit, structure stop, and targets are deep-frozen on the exact candle close and sealed with a 64-bit FNV-1a fingerprint re-verified every tick and on reload. Tampered or expired locks are discarded automatically.' },
]

export function MethodologyDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  return <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="max-h-[85svh] overflow-y-auto border border-border bg-card p-6 sm:max-w-2xl">
      <DialogHeader>
        <span className="eyebrow">OMNISCIENT v21.0 · TRANSPARENT BY DESIGN</span>
        <DialogTitle className="mt-2 text-2xl">Pure OKX order flow. 12-Gate A++ sealed locks.</DialogTitle>
        <DialogDescription className="mt-1 text-xs leading-relaxed">Every metric is computed live in your browser from public OKX V5 WebSocket & REST data for XAU-USDT-SWAP. Zero API keys, zero synthetic values, zero repainting.</DialogDescription>
      </DialogHeader>
      <Alert className="my-1 border-primary/25 bg-primary/5 p-3"><ShieldCheck className="text-primary" /><AlertTitle className="text-xs text-primary">Rule-based institutional confluence, not a guarantee</AlertTitle><AlertDescription className="mt-1 text-xs leading-relaxed">Signal Agreement and Walk-Forward Audit results reflect deterministic historical and real-time rules on OKX data. They do not guarantee future performance and this terminal does not execute orders.</AlertDescription></Alert>
      <div className="flex flex-col gap-5 text-xs leading-relaxed text-muted-foreground">
        {sections.map(s => <section key={s.title}><h3 className="mb-2 flex items-center gap-2 font-medium text-foreground"><s.icon className="size-4 text-primary" />{s.title}</h3><p>{s.body}</p></section>)}
      </div>
    </DialogContent>
  </Dialog>
}
