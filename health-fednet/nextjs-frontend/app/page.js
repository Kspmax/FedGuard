'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Activity,
  ArrowRight,
  Database,
  Lock,
  Shield,
  TrendingUp,
} from 'lucide-react';
import ThemeToggle from '@/components/ThemeToggle';
import { HowToRunButton } from '@/components/HowToRunModal';
import { LiveSyncBadge } from '@/components/LiveSyncBadge';
import { useLiveSync } from '@/lib/useLiveSync';
import { buttonVariants } from '@/components/ui/Button';
import { SegmentedTabs } from '@/components/ui/SegmentedTabs';
import { StatTile } from '@/components/ui/StatTile';

function LogoMark() {
  return (
    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
      <svg className="h-4 w-4" viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <path d="M16 6v20M6 16h20" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
        <circle cx="16" cy="16" r="4" fill="currentColor" fillOpacity=".25" />
      </svg>
    </div>
  );
}

const PROTOCOL_STEPS = [
  {
    num: '01',
    label: 'Train Locally',
    summary: 'Each hospital trains on its own cardiac records on-premise. Patient names, Aadhaar, and raw files never leave the building.',
  },
  {
    num: '02',
    label: 'Protect Identity',
    summary: 'Mathematical privacy bounds (ε=8.0, δ=1e-5) add calibrated noise so no individual patient can ever be reconstructed.',
  },
  {
    num: '03',
    label: 'Screen & Encrypt',
    summary: 'Abnormal or poisoned updates are filtered out automatically, and verified updates are encrypted before aggregation.',
  },
  {
    num: '04',
    label: 'Verify Fairness',
    summary: 'Every round is checked for balanced accuracy across North and South India before updating the shared diagnostic model.',
  },
];

const HOME_TOUR_STEPS = [
  {
    id: 'home-hero',
    targetId: 'hero-section',
    badge: 'Step 1 · Overview',
    title: 'Zero-Egress Federated Training',
    description:
      'FedGuard boots pre-trained at Round 5 across 4 Indian cardiac hospitals. Follow the interactive Monitor walkthrough to run new rounds, pause, stop, or reset training.',
    highlights: ['Pre-trained Round 5', '4 ABDM HFR Hospitals', 'DPDP Act 2023'],
    action: {
      label: 'Launch Interactive Monitor Tour',
      href: '/dashboard?tour=1',
    },
  },
  {
    id: 'home-network',
    targetId: 'network-section',
    badge: 'After the Run · Telemetry',
    title: 'Live Consortium Metrics & Next Steps',
    description:
      'After any training round completes, evaluate held-out accuracy, ROC-AUC, and North/South parity here, then move to Monitor to screen patients or Analytics to tune thresholds.',
    highlights: ['CAD Screener', 'ROC Threshold Tuning', 'JSON / .pt Export'],
    postRun: true,
    action: {
      label: 'Continue to Dashboard Walkthrough',
      href: '/dashboard?tour=1',
    },
  },
];

const FALLBACK_HOSPITALS = [
  { id: 'aiims-delhi', name: 'AIIMS New Delhi', hfrId: 'IN-HFR-DL-0001', region: 'North India', samples: 303, acc: null },
  { id: 'apollo-chennai', name: 'Apollo Hospitals Chennai', hfrId: 'IN-HFR-TN-0042', region: 'South India', samples: 294, acc: null },
  { id: 'narayana-blr', name: 'Narayana Health Bengaluru', hfrId: 'IN-HFR-KA-0108', region: 'South India', samples: 123, acc: null },
  { id: 'medanta-gurugram', name: 'Medanta Gurugram', hfrId: 'IN-HFR-HR-0076', region: 'NCR / North India', samples: 200, acc: null },
];

export default function FedGuardHomePage() {
  const [activeStep, setActiveStep] = useState(0);
  const [autoSync, setAutoSync] = useState(true);
  const [flState, setFlState] = useState({
    round: 5,
    totalRounds: 25,
    totalRecords: 920,
    accuracy: 80.0,
    auroc: 0.855,
    parityRatio: 0.893,
    isPaused: false,
    isStopped: false,
    accuracyHistory: [47.6, 81.1, 79.5, 80.5, 81.1, 80.0],
    nodes: FALLBACK_HOSPITALS,
  });

  const fetchHomeTelemetry = useCallback(async () => {
    const r = await fetch('/api/fl/state', { cache: 'no-store' });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const st = await r.json();
    const accArr = st.accuracyHistory || [];
    setFlState({
      round: st.round ?? 5,
      totalRounds: st.totalRounds ?? 25,
      totalRecords: st.totalRecords ?? 920,
      accuracy: accArr.length ? accArr[accArr.length - 1] : 80.0,
      auroc: st.auroc ?? 0.855,
      parityRatio: st.fairness?.accuracyParityRatio ?? 0.893,
      isPaused: Boolean(st.isPaused),
      isStopped: Boolean(st.isStopped),
      accuracyHistory: accArr.length ? accArr : [47.6, 80.0],
      nodes: st.nodes?.length ? st.nodes : FALLBACK_HOSPITALS,
    });
  }, []);

  const liveSync = useLiveSync(fetchHomeTelemetry, {
    intervalMs: autoSync ? 5000 : 0,
    enabled: true,
  });

  const hist = flState.accuracyHistory;
  const sparkPoints = hist
    .map((v, i) => {
      const x = hist.length === 1 ? 140 : 12 + (i / (hist.length - 1)) * 256;
      const y = 76 - ((Math.max(30, Math.min(100, v)) - 30) / 70) * 60;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <div className="min-h-screen overflow-x-hidden bg-background text-foreground">
      {/* Clean Top Navigation */}
      <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur-md" role="banner">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5 text-foreground no-underline">
            <LogoMark />
            <span className="text-sm font-bold tracking-tight">FedGuard</span>
            <span className="hidden text-xs text-muted-foreground sm:inline">· Indian Cardiac FL</span>
          </Link>

          <nav className="hidden items-center gap-5 text-xs font-medium text-muted-foreground md:flex" aria-label="Primary navigation">
            <Link href="/analytics" className="transition-colors hover:text-foreground no-underline">
              Live Analytics
            </Link>
            <Link href="/dashboard" className="transition-colors hover:text-foreground no-underline">
              Monitor
            </Link>
            <Link href="/cookies" className="transition-colors hover:text-foreground no-underline">
              Privacy
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            <HowToRunButton size="sm" variant="ghost" steps={HOME_TOUR_STEPS} />
            <ThemeToggle />
            <Link href="/login" className={buttonVariants({ variant: 'default', size: 'sm' })}>
              Sign In
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
        <div className="clinical-divider" aria-hidden="true" />
      </header>

      <main className="mx-auto max-w-6xl space-y-10 px-4 py-8 sm:px-6 sm:py-12">
        {/* Theme-Matched 2-Column Clinical Hero */}
        <section
          id="hero-section"
          aria-labelledby="hero-heading"
          className="relative overflow-hidden rounded-2xl border bg-muted/25 p-6 sm:p-10"
        >
          <div className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-sky-500/12 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-emerald-500/8 blur-3xl" />
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            {/* Left: Clear Clinical Value Prop */}
            <div className="space-y-5 lg:col-span-7">
              <div className="inline-flex items-center gap-2 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                4 Indian Cardiac Centers · DPDP Act 2023 Compliant
              </div>

              <h1 id="hero-heading" className="text-3xl font-bold tracking-tight sm:text-4xl lg:text-[2.6rem] lg:leading-[1.15]">
                Train cardiac AI across hospitals without moving patient data.
              </h1>

              <p className="max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                AIIMS New Delhi, Apollo Chennai, Narayana Bengaluru, and Medanta Gurugram collaborate on Coronary Artery Disease screening across 920 records while clinical data stays strictly on-premise.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link href="/analytics" className={buttonVariants({ variant: 'default', size: 'md' })}>
                  Explore Live Analytics
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link href="/login" className={buttonVariants({ variant: 'outline', size: 'md' })}>
                  Portal Sign In
                </Link>
              </div>
            </div>

            {/* Right: Live Model Snapshot + Plain-English Protocol */}
            <div className="space-y-4 rounded-xl border bg-card p-5 shadow-xs lg:col-span-5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-foreground">Live Consortium Model</span>
                <span className="font-mono text-emerald-600 dark:text-emerald-400">
                  Round {flState.round} / {flState.totalRounds}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-3 border-y py-3">
                <div>
                  <div className="text-[11px] text-muted-foreground">Accuracy</div>
                  <div className="font-mono text-lg font-bold">{flState.accuracy}%</div>
                </div>
                <div>
                  <div className="text-[11px] text-muted-foreground">ROC-AUC</div>
                  <div className="font-mono text-lg font-bold">{Number(flState.auroc).toFixed(3)}</div>
                </div>
                <div>
                  <div className="text-[11px] text-muted-foreground">Fairness</div>
                  <div className="font-mono text-lg font-bold">{Number(flState.parityRatio).toFixed(2)}</div>
                </div>
              </div>

              {/* Compact Live Convergence Sparkline */}
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] text-muted-foreground">
                  <span>Accuracy progression</span>
                  <span className="font-mono">R0 → R{flState.round}</span>
                </div>
                <svg viewBox="0 0 280 86" className="h-16 w-full rounded-md bg-muted/30" preserveAspectRatio="none">
                  <polyline
                    points={sparkPoints}
                    fill="none"
                    stroke="#10b981"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>

              {/* Interactive 4-Step Plain-English Protocol */}
              <div className="space-y-2.5 pt-1">
                <SegmentedTabs
                  layoutId="home-protocol-tabs"
                  fullWidth
                  size="xs"
                  ariaLabel="How FedGuard works"
                  value={String(activeStep)}
                  onChange={(v) => setActiveStep(Number(v))}
                  items={PROTOCOL_STEPS.map((step, idx) => ({
                    value: String(idx),
                    label: step.num,
                    title: step.label,
                  }))}
                />
                <p className="min-h-[3.2rem] text-xs leading-relaxed text-muted-foreground">
                  <strong className="text-foreground">{PROTOCOL_STEPS[activeStep].label}:</strong>{' '}
                  {PROTOCOL_STEPS[activeStep].summary}
                </p>
              </div>
            </div>
          </div>
        </section>

        <div className="clinical-divider" aria-hidden="true" />

        {/* 3 Clean Privacy Pillars (No Badge Clutter) */}
        <section className="grid grid-cols-1 gap-6 md:grid-cols-3" aria-label="Privacy architecture">
          <div className="space-y-2 rounded-xl border bg-card p-5">
            <Shield className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            <h2 className="text-sm font-semibold">Mathematical Patient Privacy</h2>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Every training round clips and adds calibrated noise under a strict privacy budget so individual patient records cannot be inferred.
            </p>
          </div>

          <div className="space-y-2 rounded-xl border bg-card p-5">
            <Lock className="h-5 w-5 text-sky-600 dark:text-sky-400" />
            <h2 className="text-sm font-semibold">Tamper &amp; Poison Defense</h2>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Outlier hospital updates are automatically quarantined and every round is recorded in an immutable SHA-256 audit chain.
            </p>
          </div>

          <div className="space-y-2 rounded-xl border bg-card p-5">
            <Database className="h-5 w-5 text-foreground" />
            <h2 className="text-sm font-semibold">On-Premise Data Sovereignty</h2>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Clinical records remain inside each hospital gateway in HL7 FHIR R4 format, aligned with ABDM and DPDP Act 2023.
            </p>
          </div>
        </section>

        <div className="clinical-divider" aria-hidden="true" />

        {/* Live Telemetry & Connected Indian Hospitals (Unified Clean Layout) */}
        <section id="network-section" className="space-y-5" aria-labelledby="network-heading">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 id="network-heading" className="text-xl font-bold tracking-tight">
                Live Consortium Network
              </h2>
              <p className="text-xs text-muted-foreground">
                Real-time evaluation across 185 held-out test patients from all 4 participating centers.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <LiveSyncBadge
                isSyncing={liveSync.isSyncing}
                lastSyncedAt={liveSync.lastSyncedAt}
                latencyMs={liveSync.latencyMs}
                syncError={liveSync.syncError}
                autoEnabled={autoSync}
                onSyncNow={liveSync.syncNow}
                onToggleAuto={() => setAutoSync((v) => !v)}
              />
              <Link href="/analytics" className={buttonVariants({ variant: 'outline', size: 'sm' })}>
                Inspect ROC &amp; Fairness →
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatTile
              label="Held-Out Accuracy"
              value={`${flState.accuracy}%`}
              delta={`Trained to Round ${flState.round}`}
              deltaTone="up"
              icon={<TrendingUp className="h-4 w-4" />}
            />
            <StatTile
              label="Clinical ROC-AUC"
              value={Number(flState.auroc).toFixed(3)}
              delta="Strong CAD discrimination"
              deltaTone="up"
              icon={<Activity className="h-4 w-4" />}
            />
            <StatTile
              label="Regional Parity"
              value={Number(flState.parityRatio).toFixed(2)}
              delta="North & South India equity"
              deltaTone="up"
            />
            <StatTile
              label="Cohort Records"
              value={flState.totalRecords}
              delta="4 ABDM HFR hospitals"
              deltaTone="flat"
            />
          </div>

          {/* Single Clean Hospital Table instead of 4 redundant boxes */}
          <div className="overflow-x-auto rounded-xl border bg-card">
            <table className="w-full text-left text-xs">
              <thead className="border-b bg-muted/30 text-[11px] uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-medium">Hospital Center</th>
                  <th className="px-4 py-3 font-medium">HFR ID</th>
                  <th className="px-4 py-3 font-medium">Region</th>
                  <th className="px-4 py-3 text-right font-medium">Records</th>
                  <th className="px-4 py-3 text-right font-medium">Local Accuracy</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {flState.nodes.map((node) => (
                  <tr key={node.id} className="transition-colors hover:bg-muted/20">
                    <td className="px-4 py-3 font-semibold text-foreground">
                      <span className="inline-flex items-center gap-2">
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            node.state === 'quarantined' ? 'bg-red-500' : 'bg-emerald-500'
                          }`}
                        />
                        {node.name}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-muted-foreground">{node.hfrId}</td>
                    <td className="px-4 py-3 text-muted-foreground">{node.region}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">{node.samples}</td>
                    <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                      {node.acc !== null && node.acc !== undefined ? `${node.acc}%` : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      <div className="clinical-divider" aria-hidden="true" />
      <footer className="bg-muted/20 py-6" role="contentinfo">
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-3 px-4 text-xs text-muted-foreground sm:flex-row sm:items-center sm:px-6">
          <span>FedGuard · Privacy-Preserving Cardiac AI (DPDP Act 2023 &amp; ABDM HFR)</span>
          <div className="flex items-center gap-4">
            <Link href="/analytics" className="hover:text-foreground">Analytics</Link>
            <Link href="/cookies" className="hover:text-foreground">Privacy &amp; Cookies</Link>
            <Link href="/login" className="hover:text-foreground">Sign In</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
