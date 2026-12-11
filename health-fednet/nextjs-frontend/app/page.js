'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Cpu,
  Database,
  Lock,
  Shield,
  TrendingUp,
} from 'lucide-react';
import ThemeToggle from '@/components/ThemeToggle';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card';
import { Button, buttonVariants } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { StatTile } from '@/components/ui/StatTile';
import { DepthStage, DepthLayer, TiltDepthCard } from '@/components/ui/MouseDepth';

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

const INDIAN_CENTERS_PREVIEW = [
  { id: 'aiims-delhi', name: 'AIIMS New Delhi', hfrId: 'IN-HFR-DL-0001', region: 'North India', records: 303 },
  { id: 'apollo-chennai', name: 'Apollo Chennai', hfrId: 'IN-HFR-TN-0042', region: 'South India', records: 294 },
  { id: 'narayana-blr', name: 'Narayana Bengaluru', hfrId: 'IN-HFR-KA-0108', region: 'South India', records: 123 },
  { id: 'medanta-gurugram', name: 'Medanta Gurugram', hfrId: 'IN-HFR-HR-0076', region: 'NCR / North', records: 200 },
];

const PROTOCOL_STAGES = [
  {
    id: 'local-train',
    num: '01',
    shortLabel: 'Local Training',
    summary: 'On-premise SGD across 4 HFR cardiac centers. Zero Aadhaar, ABHA, or patient data leaves the hospital.',
    icon: Cpu,
  },
  {
    id: 'dp-noise',
    num: '02',
    shortLabel: 'DPDP Privacy',
    summary: 'L2-clipped gradients (C=1.5) with Gaussian noise (ε=8.0, δ=1e-5) satisfy DPDP Act 2023 bounds.',
    icon: Shield,
  },
  {
    id: 'ckks-agg',
    num: '03',
    shortLabel: 'CKKS & Security',
    summary: 'Byzantine norm gate and ZK commitments verify encrypted CKKS updates prior to FedAvg/FedProx.',
    icon: Lock,
  },
  {
    id: 'sync-model',
    num: '04',
    shortLabel: 'Fairness Sync',
    summary: 'Global weights are audited for North/South regional accuracy parity and broadcast back to every center.',
    icon: TrendingUp,
  },
];

const SCROLL_SECTIONS = [
  { id: 'execution', label: 'Overview' },
  { id: 'privacy', label: 'Security' },
  { id: 'telemetry', label: 'Telemetry' },
];

export default function HealthFedNetHomePage() {
  const [activeStage, setActiveStage] = useState(0);
  const [activeSection, setActiveSection] = useState('execution');
  const [flState, setFlState] = useState({
    round: 0,
    totalRounds: 25,
    totalRecords: 920,
    nodesCount: 4,
    accuracy: null,
    parityRatio: null,
  });

  useEffect(() => {
    fetch('/api/fl/state', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((st) => {
        if (!st) return;
        const accArr = st.accuracyHistory || [];
        setFlState({
          round: st.round ?? 0,
          totalRounds: st.totalRounds ?? 25,
          totalRecords: st.totalRecords ?? 920,
          nodesCount: (st.nodes || []).length || 4,
          accuracy: accArr.length ? accArr[accArr.length - 1] : null,
          parityRatio: st.fairness?.accuracyParityRatio ?? null,
        });
      })
      .catch(() => {});
  }, []);

  const scrollToSection = (id) => {
    setActiveSection(id);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  const currentStage = PROTOCOL_STAGES[activeStage];

  return (
    <div className="min-h-screen overflow-x-hidden bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur-md" role="banner">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2 text-foreground no-underline" aria-label="HealthFedNet India home">
            <LogoMark />
            <span className="text-sm font-bold tracking-tight">HealthFedNet</span>
            <Badge variant="outline" className="hidden text-[10px] sm:inline-flex">IN · ABDM HFR</Badge>
          </Link>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Primary navigation">
            {SCROLL_SECTIONS.map((sec) => (
              <Button
                key={sec.id}
                variant={activeSection === sec.id ? 'secondary' : 'ghost'}
                size="sm"
                onClick={() => scrollToSection(sec.id)}
              >
                {sec.label}
              </Button>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link href="/login" className={buttonVariants({ variant: 'default', size: 'sm' })}>
              Portal
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-12 px-4 py-6 sm:px-6 sm:py-8">
        {/* Hero Stage */}
        <section id="execution" aria-labelledby="exec-heading">
          <DepthStage
            spotlight={false}
            className="relative overflow-hidden rounded-2xl border bg-black text-white shadow-sm"
          >
            <DepthLayer depth={-22} className="pointer-events-none absolute -inset-6 z-0">
              <img
                src="/hero-depth.jpg"
                alt=""
                aria-hidden="true"
                className="h-full w-full object-cover object-right opacity-90 scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-black via-black/80 to-black/30" />
              <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-black/40" />
            </DepthLayer>

            <div className="relative z-10 flex min-h-[360px] flex-col justify-between gap-8 p-5 sm:p-8">
              <DepthLayer depth={8} className="max-w-xl space-y-4">
                <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-medium text-zinc-300 backdrop-blur-sm">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  ABDM HFR Cardiac Network · DPDP Act 2023
                </div>

                <h1 id="exec-heading" className="text-2xl font-bold tracking-tight text-white sm:text-4xl">
                  Federated Indian cardiac AI. Zero patient data egress.
                </h1>

                <p className="text-sm leading-relaxed text-zinc-300">
                  Train CAD diagnostics across AIIMS New Delhi, Apollo Chennai, Narayana Bengaluru, and Medanta Gurugram (920 clinical records) while data stays on-premise.
                </p>

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <Link
                    href="/login"
                    className="inline-flex h-9 items-center gap-2 rounded-md bg-white px-4 text-sm font-medium text-black transition-colors hover:bg-zinc-200 no-underline"
                  >
                    Consortium Portal
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  <Link
                    href="/analytics"
                    className="inline-flex h-9 items-center gap-2 rounded-md border border-white/20 bg-white/5 px-4 text-sm font-medium text-white transition-colors hover:bg-white/10 no-underline"
                  >
                    Clinical Analytics
                  </Link>
                </div>
              </DepthLayer>

              <DepthLayer depth={10} className="space-y-3">
                <div
                  className="grid grid-cols-2 gap-2 lg:grid-cols-4"
                  role="tablist"
                  aria-label="Federation stages"
                >
                  {PROTOCOL_STAGES.map((stg, i) => {
                    const IconCmp = stg.icon;
                    const isActive = i === activeStage;
                    return (
                      <button
                        key={stg.id}
                        role="tab"
                        aria-selected={isActive}
                        type="button"
                        onClick={() => setActiveStage(i)}
                        className={`flex items-center gap-2 rounded-lg border px-3 py-2.5 text-left transition-all cursor-pointer backdrop-blur-md ${
                          isActive
                            ? 'border-white bg-white text-black shadow-sm'
                            : 'border-white/15 bg-black/60 text-zinc-200 hover:border-white/35 hover:bg-black/80'
                        }`}
                      >
                        <span className={`font-mono text-[11px] ${isActive ? 'text-zinc-600' : 'text-zinc-400'}`}>
                          {stg.num}
                        </span>
                        <IconCmp className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate text-xs font-semibold">{stg.shortLabel}</span>
                      </button>
                    );
                  })}
                </div>
                <p className="rounded-lg border border-white/10 bg-black/50 px-3.5 py-2 text-xs text-zinc-300 backdrop-blur-sm">
                  <span className="font-mono font-semibold text-white">{currentStage.num} · {currentStage.shortLabel}:</span>{' '}
                  {currentStage.summary}
                </p>
              </DepthLayer>
            </div>
          </DepthStage>
        </section>

        {/* Privacy Guarantees */}
        <section id="privacy" className="grid grid-cols-1 gap-4 md:grid-cols-3" aria-label="Privacy guarantees">
          <TiltDepthCard maxTilt={4}>
            <Card className="h-full">
              <CardHeader>
                <div className="mb-1 flex h-8 w-8 items-center justify-center rounded-md border bg-muted text-emerald-600 dark:text-emerald-400">
                  <Shield className="h-4 w-4" />
                </div>
                <CardTitle className="text-base">(ε=8.0, δ=1e-5) Privacy</CardTitle>
                <CardDescription>
                  Rényi DP Gaussian noise prevents patient record reconstruction.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Badge variant="success">Opacus Rényi DP</Badge>
              </CardContent>
            </Card>
          </TiltDepthCard>

          <TiltDepthCard maxTilt={4}>
            <Card className="h-full">
              <CardHeader>
                <div className="mb-1 flex h-8 w-8 items-center justify-center rounded-md border bg-muted text-sky-600 dark:text-sky-400">
                  <Lock className="h-4 w-4" />
                </div>
                <CardTitle className="text-base">CKKS + Byzantine Gate</CardTitle>
                <CardDescription>
                  TenSEAL lattice ciphertexts aggregated without plaintext weight exposure.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Badge variant="info">CKKS 8192-poly</Badge>
              </CardContent>
            </Card>
          </TiltDepthCard>

          <TiltDepthCard maxTilt={4}>
            <Card className="h-full">
              <CardHeader>
                <div className="mb-1 flex h-8 w-8 items-center justify-center rounded-md border bg-muted text-foreground">
                  <Database className="h-4 w-4" />
                </div>
                <CardTitle className="text-base">On-Premise Sovereignty</CardTitle>
                <CardDescription>
                  HL7 FHIR R4 clinical records remain strictly inside hospital gateways.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Badge variant="outline">DPDP Act 2023</Badge>
              </CardContent>
            </Card>
          </TiltDepthCard>
        </section>

        {/* Live Telemetry */}
        <section id="telemetry" className="space-y-4" aria-labelledby="telem-heading">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="telem-heading" className="text-xl font-bold tracking-tight">
              Consortium Telemetry
            </h2>
            <Badge variant="success">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Live Indian HFR Evaluation
            </Badge>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatTile
              label="Held-Out Accuracy"
              value={flState.accuracy !== null ? `${flState.accuracy}%` : '—'}
              delta={flState.round === 0 ? 'Round 0 baseline' : `Round ${flState.round}`}
              deltaTone="up"
            />
            <StatTile
              label="Regional Parity Ratio"
              value={flState.parityRatio !== null ? flState.parityRatio.toFixed(2) : '—'}
              delta="North & South India"
              deltaTone="up"
            />
            <StatTile
              label="ABDM HFR Hospitals"
              value={`${flState.nodesCount} / ${flState.nodesCount}`}
              delta={`${flState.totalRecords} cardiac records`}
              deltaTone="up"
            />
            <StatTile
              label="Active Round"
              value={`${flState.round} / ${flState.totalRounds}`}
              delta="FedAvg / FedProx / SCAFFOLD"
              deltaTone="flat"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {INDIAN_CENTERS_PREVIEW.map((center) => (
              <div key={center.id} className="rounded-xl border bg-card p-3.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-semibold text-foreground">{center.name}</span>
                  <Badge variant="outline" className="shrink-0 font-mono text-[10px]">{center.hfrId}</Badge>
                </div>
                <div className="mt-1.5 flex items-center justify-between text-muted-foreground">
                  <span>{center.region}</span>
                  <span className="font-mono">{center.records} records</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t bg-muted/20 py-6" role="contentinfo">
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-3 px-4 text-xs text-muted-foreground sm:flex-row sm:items-center sm:px-6">
          <span>DPDP Act 2023 &amp; ABDM HFR/HPR Compliant Federated Cardiac AI</span>
          <div className="flex items-center gap-4">
            <Link href="/cookies" className="hover:text-foreground">Privacy &amp; Cookies</Link>
            <Link href="/login" className="hover:text-foreground">Portal</Link>
            <span>&copy; {new Date().getFullYear()} HealthFedNet</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
