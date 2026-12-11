'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowRight,
  Building2,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Database,
  Lock,
  Shield,
  Stethoscope,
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
    label: 'On-Premise HFR Training',
    runtime: 'PyTorch / SGD',
    summary: 'ABDM HFR-verified cardiac centers train locally on-premise. Zero Aadhaar, ABHA, or clinical attributes cross the hospital gateway.',
    specs: [
      { k: 'Cohort', v: '920 Patients' },
      { k: 'Data Egress', v: '0 bytes' },
      { k: 'Standard', v: 'HL7 FHIR R4' },
    ],
    diagram: {
      from: 'Indian HFR Cardiac Node',
      fromSub: 'On-Premise EHR DB',
      flow1: 'Local Weights',
      mid: 'Opacus + TenSEAL',
      midSub: 'DP + CKKS Gateway',
      flow2: 'Ciphertexts',
      to: 'Flower FedAvg',
      toSub: 'ICMR Coordinator',
    },
    icon: Cpu,
  },
  {
    id: 'dp-noise',
    num: '02',
    shortLabel: 'DPDP Privacy',
    label: 'Differential Privacy & DPDP Guard',
    runtime: 'Opacus 1.4',
    summary: 'Gradients are L2-clipped (C=1.5) and perturbed with calibrated Gaussian noise to enforce DPDP Act 2023 non-reconstruction bounds.',
    specs: [
      { k: 'Guarantee', v: '(ε=8.0, δ=1e-5)' },
      { k: 'L2 Clip Bound', v: 'C = 1.5' },
      { k: 'Accountant', v: 'Rényi DP' },
    ],
    diagram: {
      from: 'Local Gradients',
      fromSub: 'Raw Tensor Update',
      flow1: 'L2 Clip (C=1.5)',
      mid: 'Gaussian Mechanism',
      midSub: 'Noise σ = 1.1',
      flow2: 'Bounded Update',
      to: 'CKKS Gateway',
      toSub: 'Ready for Encryption',
    },
    icon: Shield,
  },
  {
    id: 'ckks-agg',
    num: '03',
    shortLabel: 'CKKS & Security',
    label: 'Homomorphic & Byzantine Aggregation',
    runtime: 'TenSEAL 0.3',
    summary: 'Byzantine outlier filtering and ZK gradient commitments screen updates before CKKS homomorphic aggregation.',
    specs: [
      { k: 'Scheme', v: 'CKKS 8192-poly' },
      { k: 'Defense', v: 'Byzantine + ZK' },
      { k: 'Aggregator', v: 'FedAvg / Prox' },
    ],
    diagram: {
      from: 'Encrypted Tensors',
      fromSub: 'CKKS + ZK Proof',
      flow1: 'Byzantine Norm Gate',
      mid: 'Flower Aggregator',
      midSub: 'Homomorphic Mean',
      flow2: 'Encrypted Consensus',
      to: 'Master Checkpoint',
      toSub: 'SHA-256 Hash Chain',
    },
    icon: Lock,
  },
  {
    id: 'sync-model',
    num: '04',
    shortLabel: 'Fairness Sync',
    label: 'Regional Fairness & Broadcast',
    runtime: 'ICMR Grid Sync',
    summary: 'Global weights are evaluated for regional accuracy parity across North & South India before broadcasting back to all 4 HFR centers.',
    specs: [
      { k: 'Target', v: 'Cardiac CAD' },
      { k: 'Fairness', v: 'Parity Ratio' },
      { k: 'Hospitals', v: '4 HFR Centers' },
    ],
    diagram: {
      from: 'Global Checkpoint',
      fromSub: 'CardiacNet India',
      flow1: 'TLS 1.3 Broadcast',
      mid: 'Regional Fairness Check',
      midSub: 'North & South India',
      flow2: 'Synced Weights',
      to: 'Clinical Edge',
      toSub: 'Evaluated AUROC',
    },
    icon: TrendingUp,
  },
];

const SCROLL_SECTIONS = [
  { id: 'execution', label: '01 Execution', title: 'Round Execution' },
  { id: 'privacy', label: '02 Privacy', title: 'Mathematical Privacy' },
  { id: 'telemetry', label: '03 Telemetry', title: 'Consortium Telemetry' },
  { id: 'deploy', label: '04 Deploy', title: 'Portal Access' },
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
    loss: null,
    parityRatio: null,
  });

  useEffect(() => {
    fetch('/api/fl/state', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((st) => {
        if (!st) return;
        const accArr = st.accuracyHistory || [];
        const lossArr = st.lossHistory || [];
        setFlState({
          round: st.round ?? 0,
          totalRounds: st.totalRounds ?? 25,
          totalRecords: st.totalRecords ?? 920,
          nodesCount: (st.nodes || []).length || 4,
          accuracy: accArr.length ? accArr[accArr.length - 1] : null,
          loss: lossArr.length ? lossArr[lossArr.length - 1] : null,
          parityRatio: st.fairness?.accuracyParityRatio ?? null,
        });
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      const scrollPos = window.scrollY + window.innerHeight * 0.35;
      for (const sec of SCROLL_SECTIONS) {
        const el = document.getElementById(sec.id);
        if (el && scrollPos >= el.offsetTop && scrollPos < el.offsetTop + el.offsetHeight) {
          setActiveSection(sec.id);
          break;
        }
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToSection = (id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  const currentStage = PROTOCOL_STAGES[activeStage];

  return (
    <div className="min-h-screen overflow-x-hidden bg-background text-foreground">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur-md" role="banner">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5 text-foreground no-underline" aria-label="HealthFedNet India home">
            <LogoMark />
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold tracking-tight">HealthFedNet</span>
              <Badge variant="outline" className="hidden text-[10px] sm:inline-flex">IN · ABDM HFR</Badge>
            </div>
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
            <Link href="/login" className={buttonVariants({ variant: 'ghost', size: 'sm' })}>
              Sign In
            </Link>
            <Link href="/login" className={buttonVariants({ variant: 'default', size: 'sm' })}>
              Consortium Portal
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Right Floating Section Navigator */}
      <aside
        aria-label="Section navigator"
        className="fixed top-1/2 right-4 z-30 hidden -translate-y-1/2 flex-col gap-2 rounded-full border bg-card/85 p-2 backdrop-blur-md xl:flex"
      >
        {SCROLL_SECTIONS.map((sec) => {
          const isCurrent = activeSection === sec.id;
          return (
            <button
              key={sec.id}
              type="button"
              onClick={() => scrollToSection(sec.id)}
              aria-label={sec.title}
              title={sec.label}
              className={`h-2.5 w-2.5 rounded-full transition-all cursor-pointer ${
                isCurrent ? 'scale-125 bg-primary' : 'bg-muted-foreground/40 hover:bg-foreground/70'
              }`}
            />
          );
        })}
      </aside>

      <main className="mx-auto max-w-6xl space-y-16 px-4 py-8 sm:px-6">
        {/* Section 1: Hero Stage Frame with Mouse-Depth Image Sitting Below Components */}
        <section id="execution" aria-labelledby="exec-heading" className="space-y-6">
          <DepthStage
            spotlight={false}
            className="relative overflow-hidden rounded-2xl border bg-black text-white shadow-sm"
          >
            {/* Mouse-Depth Architectural Image Layer (sits below all foreground components) */}
            <DepthLayer
              depth={-22}
              className="pointer-events-none absolute -inset-6 z-0"
            >
              <img
                src="/hero-depth.jpg"
                alt=""
                aria-hidden="true"
                className="h-full w-full object-cover object-right opacity-90 scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-black via-black/75 to-black/25" />
              <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-black/40" />
            </DepthLayer>

            {/* Foreground Components Container (above depth image) */}
            <div className="relative z-10 flex min-h-[420px] flex-col justify-between gap-10 p-6 sm:p-10">
              {/* Top-Left Concise Headline Block (matches wireframe box) */}
              <DepthLayer depth={8} className="max-w-xl space-y-4">
                <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-medium text-zinc-300 backdrop-blur-sm">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  ABDM HFR Cardiac Consortium · DPDP Act 2023 · Zero PII
                </div>

                <h1 id="exec-heading" className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
                  Federated Indian cardiac AI. Zero patient data egress.
                </h1>

                <p className="text-sm leading-relaxed text-zinc-300 sm:text-base">
                  Collaboratively train coronary artery disease diagnostics across AIIMS New Delhi, Apollo Chennai, Narayana Bengaluru, and Medanta Gurugram (920 clinical records) while data remains strictly on-premise.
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

              {/* Bottom Full-Width 4-Stage Bar (matches wireframe bottom bar & screenshot A–B) */}
              <DepthLayer depth={10}>
                <div
                  className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4"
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
                        className={`flex items-center gap-2.5 rounded-lg border px-3.5 py-3 text-left transition-all cursor-pointer backdrop-blur-md ${
                          isActive
                            ? 'border-white bg-white text-black shadow-sm'
                            : 'border-white/15 bg-black/60 text-zinc-200 hover:border-white/35 hover:bg-black/80'
                        }`}
                      >
                        <span className={`font-mono text-xs ${isActive ? 'text-zinc-600' : 'text-zinc-400'}`}>
                          {stg.num}
                        </span>
                        <IconCmp className="h-4 w-4 shrink-0" />
                        <span className="truncate text-xs font-semibold">{stg.shortLabel}</span>
                      </button>
                    );
                  })}
                </div>
              </DepthLayer>
            </div>
          </DepthStage>

          {/* How HealthFedNet Works — Visual Architecture Diagram */}
          <Card>
            <CardHeader className="border-b">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base">How HealthFedNet Works</CardTitle>
                  <CardDescription>
                    End-to-end zero-egress training across on-premise hospitals, Opacus DP, TenSEAL CKKS, and Flower FedAvg.
                  </CardDescription>
                </div>
                <Badge variant="outline">Architecture Flow</Badge>
              </div>
            </CardHeader>
            <CardContent>
              <TiltDepthCard maxTilt={2.5} scaleOnHover={1.005}>
                <div className="overflow-hidden rounded-xl border bg-black">
                  <img
                    src="/how-it-works.svg"
                    alt="How HealthFedNet works: Hospital edge nodes train locally, apply Opacus DP and TenSEAL CKKS encryption, aggregate via Flower FedAvg, and broadcast global checkpoints."
                    className="h-auto w-full object-contain"
                  />
                </div>
              </TiltDepthCard>
            </CardContent>
          </Card>

          {/* Concise Stage Context Inspector */}
          <AnimatePresence mode="wait">
            <motion.div
              key={activeStage}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18 }}
              role="tabpanel"
            >
              <Card>
                <CardContent className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                  <div className="space-y-4">
                    <div className="flex items-center gap-2">
                      <Badge variant="default">Stage {currentStage.num}</Badge>
                      <Badge variant="outline">{currentStage.runtime}</Badge>
                    </div>
                    <div className="space-y-1.5">
                      <h2 className="text-lg font-bold tracking-tight">{currentStage.label}</h2>
                      <p className="text-sm text-muted-foreground">{currentStage.summary}</p>
                    </div>

                    <div className="grid grid-cols-3 gap-2 rounded-lg border bg-muted/20 p-3 text-xs">
                      {currentStage.specs.map((spec) => (
                        <div key={spec.k}>
                          <div className="text-[11px] text-muted-foreground">{spec.k}</div>
                          <div className="mt-0.5 font-mono font-semibold">{spec.v}</div>
                        </div>
                      ))}
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={activeStage === 0}
                        onClick={() => setActiveStage((p) => Math.max(0, p - 1))}
                      >
                        <ChevronLeft className="h-3.5 w-3.5" />
                        Previous
                      </Button>
                      <Button
                        variant="default"
                        size="sm"
                        disabled={activeStage === PROTOCOL_STAGES.length - 1}
                        onClick={() => setActiveStage((p) => Math.min(PROTOCOL_STAGES.length - 1, p + 1))}
                      >
                        Next
                        <ChevronRight className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>

                  <div className="flex flex-col justify-center gap-2.5 rounded-lg border bg-muted/20 p-4">
                    <div className="flex items-center justify-between rounded-md border bg-card px-3.5 py-2.5 text-xs">
                      <span className="font-semibold">{currentStage.diagram.from}</span>
                      <span className="text-muted-foreground">{currentStage.diagram.fromSub}</span>
                    </div>
                    <div className="text-center font-mono text-[11px] text-emerald-600 dark:text-emerald-400">
                      ↓ {currentStage.diagram.flow1}
                    </div>
                    <div className="flex items-center justify-between rounded-md border bg-card px-3.5 py-2.5 text-xs">
                      <span className="font-semibold">{currentStage.diagram.mid}</span>
                      <span className="text-muted-foreground">{currentStage.diagram.midSub}</span>
                    </div>
                    <div className="text-center font-mono text-[11px] text-sky-600 dark:text-sky-400">
                      ↓ {currentStage.diagram.flow2}
                    </div>
                    <div className="flex items-center justify-between rounded-md border bg-primary px-3.5 py-2.5 text-xs text-primary-foreground">
                      <span className="font-semibold">{currentStage.diagram.to}</span>
                      <span className="opacity-80">{currentStage.diagram.toSub}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </AnimatePresence>
        </section>

        {/* Section 2: Mathematical Privacy */}
        <section id="privacy" className="space-y-5" aria-labelledby="priv-heading">
          <div className="space-y-1.5">
            <h2 id="priv-heading" className="text-2xl font-bold tracking-tight">
              Provable privacy guarantees
            </h2>
            <p className="text-sm text-muted-foreground">
              Cryptographic bounds protect model updates in transit and at aggregation.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <TiltDepthCard maxTilt={5}>
              <Card className="h-full">
                <CardHeader>
                  <div className="mb-1 flex h-9 w-9 items-center justify-center rounded-md border bg-muted text-emerald-600 dark:text-emerald-400">
                    <Shield className="h-4 w-4" />
                  </div>
                  <CardTitle className="text-base">(ε=8.0, δ=1e-5) Privacy</CardTitle>
                  <CardDescription>
                    Calibrated Gaussian noise via Opacus Rényi DP prevents patient inference.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Badge variant="success">Dwork et al. 2016</Badge>
                </CardContent>
              </Card>
            </TiltDepthCard>

            <TiltDepthCard maxTilt={5}>
              <Card className="h-full">
                <CardHeader>
                  <div className="mb-1 flex h-9 w-9 items-center justify-center rounded-md border bg-muted text-sky-600 dark:text-sky-400">
                    <Lock className="h-4 w-4" />
                  </div>
                  <CardTitle className="text-base">CKKS Encryption</CardTitle>
                  <CardDescription>
                    TenSEAL lattice ciphertexts allow FedAvg aggregation without plaintext exposure.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Badge variant="info">ISO/IEC 18033-8</Badge>
                </CardContent>
              </Card>
            </TiltDepthCard>

            <TiltDepthCard maxTilt={5}>
              <Card className="h-full">
                <CardHeader>
                  <div className="mb-1 flex h-9 w-9 items-center justify-center rounded-md border bg-muted text-foreground">
                    <Database className="h-4 w-4" />
                  </div>
                  <CardTitle className="text-base">On-Premise Storage</CardTitle>
                  <CardDescription>
                    EHR records and DICOM imaging remain strictly inside hospital gateways.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Badge variant="outline">DPDP Act 2023</Badge>
                </CardContent>
              </Card>
            </TiltDepthCard>
          </div>
        </section>

        {/* Section 3: Telemetry */}
        <section id="telemetry" className="space-y-5" aria-labelledby="telem-heading">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="telem-heading" className="text-2xl font-bold tracking-tight">
              Consortium telemetry
            </h2>
            <Badge variant="success">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Live Indian HFR Consortium Evaluation
            </Badge>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <TiltDepthCard maxTilt={4}>
              <StatTile
                label="Held-Out Accuracy"
                value={flState.accuracy !== null ? `${flState.accuracy}%` : 'Loading...'}
                delta={flState.round === 0 ? 'Round 0 baseline (run rounds in portal)' : `Evaluated at Round ${flState.round}`}
                deltaTone="up"
              />
            </TiltDepthCard>
            <TiltDepthCard maxTilt={4}>
              <StatTile
                label="Regional Parity Ratio"
                value={flState.parityRatio !== null ? flState.parityRatio.toFixed(2) : '—'}
                delta="North & South India fairness"
                deltaTone="up"
              />
            </TiltDepthCard>
            <TiltDepthCard maxTilt={4}>
              <StatTile label="ABDM HFR Hospitals" value={`${flState.nodesCount} / ${flState.nodesCount}`} delta={`${flState.totalRecords} cardiac records`} deltaTone="up" />
            </TiltDepthCard>
            <TiltDepthCard maxTilt={4}>
              <StatTile label="Active Round" value={`${flState.round} / ${flState.totalRounds}`} delta="FedAvg / FedProx / SCAFFOLD" deltaTone="flat" />
            </TiltDepthCard>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {INDIAN_CENTERS_PREVIEW.map((center) => (
              <div key={center.id} className="rounded-xl border bg-card p-3.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-foreground">{center.name}</span>
                  <Badge variant="outline" className="font-mono text-[10px]">{center.hfrId}</Badge>
                </div>
                <div className="mt-1.5 flex items-center justify-between text-muted-foreground">
                  <span>{center.region}</span>
                  <span className="font-mono">{center.records} records</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Section 4: Portal Access */}
        <section id="deploy" aria-label="Portal Access">
          <Card>
            <CardContent className="space-y-6">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="space-y-1">
                  <h2 className="text-xl font-bold tracking-tight">Institutional Portal Access</h2>
                  <p className="text-sm text-muted-foreground">
                    Select clinical diagnostics or consortium governance access.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link href="/login" className={buttonVariants({ variant: 'default', size: 'md' })}>
                    Enter Portal
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link href="/analytics" className={buttonVariants({ variant: 'outline', size: 'md' })}>
                    Clinical Analytics
                  </Link>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Link href="/login?role=doctor" className="no-underline">
                  <Card className="h-full py-4 transition-colors hover:bg-muted/40">
                    <CardContent className="flex items-start justify-between gap-3 py-0">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-sm font-semibold">
                          <Stethoscope className="h-4 w-4 text-emerald-500" />
                          Doctor Access
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Diagnostic inference, ROC thresholds, and clinical validation reports.
                        </p>
                      </div>
                      <Badge variant="success">Clinical</Badge>
                    </CardContent>
                  </Card>
                </Link>

                <Link href="/login?role=organization" className="no-underline">
                  <Card className="h-full py-4 transition-colors hover:bg-muted/40">
                    <CardContent className="flex items-start justify-between gap-3 py-0">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-sm font-semibold">
                          <Building2 className="h-4 w-4 text-sky-500" />
                          Organization Access
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Hyperparameters, privacy budgets, CKKS policies, and node approvals.
                        </p>
                      </div>
                      <Badge variant="info">Governance</Badge>
                    </CardContent>
                  </Card>
                </Link>
              </div>
            </CardContent>
          </Card>
        </section>
      </main>

      <footer className="border-t bg-muted/20 py-8" role="contentinfo">
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-4 px-4 text-xs text-muted-foreground sm:flex-row sm:items-center sm:px-6">
          <div className="flex items-center gap-2.5">
            <LogoMark />
            <span>Decentralized Indian clinical AI infrastructure compliant with DPDP Act 2023 &amp; ABDM HFR/HPR.</span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/cookies" className="hover:text-foreground">Privacy &amp; Cookies</Link>
            <Link href="/login" className="hover:text-foreground">Portal Login</Link>
            <span>&copy; {new Date().getFullYear()} HealthFedNet</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
