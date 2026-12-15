'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Activity,
  Download,
  Grid,
  HelpCircle,
  LayoutGrid,
  Network,
  Play,
  ShieldCheck,
  TrendingUp,
  UserCheck,
  Zap,
} from 'lucide-react';
import { FHIR_PATHOLOGY_CATALOG, UCI_CARDIAC_FEATURES } from '../../lib/fhir';
import { SUPABASE_PROJECT_REF } from '../../lib/supabase';
import { useLiveSync } from '@/lib/useLiveSync';
import { LiveSyncBadge } from '@/components/LiveSyncBadge';
import { AppShell } from '@/components/ui/AppShell';
import { HowToRunButton } from '@/components/HowToRunModal';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card';
import { StatTile } from '@/components/ui/StatTile';
import { Badge } from '@/components/ui/Badge';
import { Button, buttonVariants } from '@/components/ui/Button';
import { SegmentedTabs } from '@/components/ui/SegmentedTabs';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table';

const THRESHOLD_PRESETS = [
  { label: 'Screening (0.35)', value: 0.35 },
  { label: 'Balanced (0.50)', value: 0.5 },
  { label: 'Confirm (0.70)', value: 0.7 },
];

export default function AnalyticsPage() {
  const router = useRouter();

  const [user, setUser] = useState({
    name: 'Dr. Aarav Patel, MD',
    role: 'doctor',
    canAccessParameters: false,
    avatar: 'D',
  });

  const [selectedBaseline, setSelectedBaseline] = useState('all');
  const [selectedRegion, setSelectedRegion] = useState('all');
  const [threshold, setThreshold] = useState(0.5);
  const [isTrainingBatch, setIsTrainingBatch] = useState(false);
  const [hoveredRound, setHoveredRound] = useState(null);
  const [hoveredCell, setHoveredCell] = useState(null);
  const [showWhyMetrics, setShowWhyMetrics] = useState(false);
  const [autoSync, setAutoSync] = useState(true);

  const [analytics, setAnalytics] = useState({
    round: 0,
    totalRecords: 920,
    trainRecords: 735,
    testRecords: 185,
    accuracy: 0,
    loss: 0,
    auroc: 0.5,
    f1: 0,
    sensitivity: 0,
    specificity: 0,
    optimalThreshold: 0.5,
    accuracyHistory: [0],
    lossHistory: [0],
    isolatedBaselines: {},
    hospitalDistributions: [],
    confusionMatrix: [
      [0, 0],
      [0, 0],
    ],
    rocCurve: [
      [0, 0],
      [1, 1],
    ],
  });

  useEffect(() => {
    try {
      const sessionStr = localStorage.getItem('healthfednet_user');
      if (sessionStr) {
        const parsed = JSON.parse(sessionStr);
        if (parsed.name) setUser(parsed);
      }
    } catch {}
  }, []);

  const loadAnalytics = useCallback(async (t) => {
    const res = await fetch(`/api/fl/analytics?threshold=${t.toFixed(2)}`, { cache: 'no-store' });
    if (!res.ok) throw new Error(`Analytics sync failed (${res.status})`);
    const data = await res.json();
    setAnalytics(data);
  }, []);

  const fetchCurrentAnalytics = useCallback(() => loadAnalytics(threshold), [loadAnalytics, threshold]);

  const liveSync = useLiveSync(fetchCurrentAnalytics, {
    intervalMs: autoSync ? 5000 : 0,
    enabled: true,
  });

  const isOrg = user.role === 'organization' || user.role === 'admin' || user.canAccessParameters === true;

  const handleRunTrainingBatch = async () => {
    setIsTrainingBatch(true);
    try {
      const res = await fetch('/api/fl/training', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'run-batch', count: 5 }),
      });
      if (res.ok) {
        await loadAnalytics(threshold);
      }
    } finally {
      setIsTrainingBatch(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/session', { method: 'DELETE' });
      localStorage.removeItem('healthfednet_user');
    } catch {}
    router.push('/login');
  };

  const [[tn, fp], [fn, tp]] = analytics.confusionMatrix || [
    [0, 0],
    [0, 0],
  ];
  const fpr = fp / Math.max(1, tn + fp);
  const tpr = tp / Math.max(1, tp + fn);
  const specificityPct = (tn / Math.max(1, tn + fp)) * 100;
  const precision = tp / Math.max(1, tp + fp);
  const f1Live = precision + tpr > 0 ? (2 * precision * tpr) / (precision + tpr) : 0;
  const optimalThresh = Number(analytics.optimalThreshold ?? 0.5);
  const dotCx = 30 + fpr * 240;
  const dotCy = 180 - tpr * 160;

  const W = 560;
  const H = 220;
  const PAD = { t: 20, r: 20, b: 30, l: 44 };
  const plotW = W - PAD.l - PAD.r;
  const plotH = H - PAD.t - PAD.b;
  const roundsList = (analytics.accuracyHistory || [0]).map((_, i) => `R${i}`);
  const nPoints = Math.max(1, roundsList.length);

  const toSvgCoords = (val, idx) => ({
    x: PAD.l + (nPoints === 1 ? plotW / 2 : (idx / (nPoints - 1)) * plotW),
    y: PAD.t + plotH - (Math.max(0, Math.min(100, val)) / 100) * plotH,
  });

  const makePolyline = (arr) =>
    (arr || [])
      .map((v, i) => {
        const { x, y } = toSvgCoords(v, i);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');

  const globalSeries = analytics.accuracyHistory || [0];
  const aiimsSeries = analytics.isolatedBaselines?.['aiims-delhi'] || [];
  const apolloSeries = analytics.isolatedBaselines?.['apollo-chennai'] || [];
  const narayanaSeries = analytics.isolatedBaselines?.['narayana-blr'] || [];
  const medantaSeries = analytics.isolatedBaselines?.['medanta-gurugram'] || [];

  const globalPoints = makePolyline(globalSeries);
  const aiimsPoints = makePolyline(aiimsSeries);
  const apolloPoints = makePolyline(apolloSeries);
  const narayanaPoints = makePolyline(narayanaSeries);
  const medantaPoints = makePolyline(medantaSeries);

  const inspectIdx = hoveredRound !== null ? Math.min(nPoints - 1, Math.max(0, hoveredRound)) : nPoints - 1;
  const inspectX = toSvgCoords(0, inspectIdx).x;

  const handleConvergencePointer = (clientX, currentTarget) => {
    if (nPoints <= 1) {
      setHoveredRound(0);
      return;
    }
    const rect = currentTarget.getBoundingClientRect();
    const relX = ((clientX - rect.left) / Math.max(1, rect.width)) * W;
    const clamped = Math.max(0, Math.min(1, (relX - PAD.l) / plotW));
    setHoveredRound(Math.round(clamped * (nPoints - 1)));
  };

  const rocPathD = useMemo(() => {
    const pts = analytics.rocCurve && analytics.rocCurve.length >= 2 ? analytics.rocCurve : [[0, 0], [1, 1]];
    return pts
      .map(([xVal, yVal], idx) => {
        const px = 30 + xVal * 240;
        const py = 180 - yVal * 160;
        return `${idx === 0 ? 'M' : 'L'} ${px.toFixed(1)} ${py.toFixed(1)}`;
      })
      .join(' ');
  }, [analytics.rocCurve]);

  const filteredHospitals = useMemo(() => {
    const list = analytics.hospitalDistributions || [];
    if (selectedRegion === 'all') return list;
    return list.filter((h) => h.region === selectedRegion);
  }, [analytics.hospitalDistributions, selectedRegion]);

  const isolatedLatestMax = useMemo(() => {
    const baselines = Object.values(analytics.isolatedBaselines || {});
    if (!baselines.length) return 0;
    const latest = baselines.map((arr) => (arr && arr.length ? arr[arr.length - 1] : 0));
    return Math.max(...latest);
  }, [analytics.isolatedBaselines]);

  const fedGain = (analytics.accuracy - isolatedLatestMax).toFixed(1);

  const handleExport = () => {
    const report = {
      project: 'FedGuard — ABDM HFR Cardiac Federated Validation',
      dataset: analytics.dataset,
      supabaseProjectRef: SUPABASE_PROJECT_REF,
      generatedAt: new Date().toISOString(),
      round: analytics.round,
      totalRecords: analytics.totalRecords,
      heldOutTestRecords: analytics.testRecords,
      globalAUROC: analytics.auroc,
      heldOutAccuracyPct: analytics.accuracy,
      macroF1: analytics.f1,
      fairness: analytics.fairness,
      thresholdOperatingPoint: threshold.toFixed(2),
      operatingSensitivityPct: (tpr * 100).toFixed(1),
      operatingSpecificityPct: specificityPct.toFixed(1),
      operatingFalsePositiveRatePct: (fpr * 100).toFixed(1),
      accuracyHistory: analytics.accuracyHistory,
      isolatedBaselines: analytics.isolatedBaselines,
      confusionMatrix: { classes: analytics.classes, matrix: analytics.confusionMatrix },
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `FedGuard_Validation_R${analytics.round}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const navSections = [
    {
      label: 'Management',
      items: [
        ...(isOrg ? [{ id: 'nav-admin', href: '/admin', label: 'Admin Dashboard', icon: <UserCheck className="h-4 w-4" /> }] : []),
        { id: 'nav-dashboard', href: '/dashboard', label: 'Live Monitor', icon: <LayoutGrid className="h-4 w-4" /> },
        {
          id: 'nav-analytics',
          href: '/analytics',
          label: 'Clinical Analytics',
          active: true,
          badge: `R${analytics.round}`,
          badgeClass: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400',
          icon: <TrendingUp className="h-4 w-4" />,
        },
      ],
    },
    {
      label: 'Cardiac AI Validation',
      items: [
        { href: '#convergence-benchmark', label: 'Federated Convergence', icon: <Activity className="h-4 w-4" /> },
        { href: '#roc-auc', label: 'ROC-AUC Scrubber', icon: <TrendingUp className="h-4 w-4" /> },
        { href: '#clinical-matrix', label: 'Confusion Matrix', icon: <Grid className="h-4 w-4" /> },
        { href: '#data-skew', label: 'Hospital Data Skew', icon: <Network className="h-4 w-4" /> },
      ],
    },
  ];

  const analyticsTourSteps = useMemo(
    () => [
      {
        id: 'analytics-convergence',
        targetId: 'convergence-benchmark',
        badge: 'Post-Run Step 1 · Benchmark',
        title: 'Compare Federated vs Local Baselines',
        description:
          'Verify that federated aggregation (FedAvg / FedProx / SCAFFOLD) outperforms isolated single-hospital training across convergence rounds.',
        highlights: ['Multi-center AUROC', 'Baseline Toggle'],
      },
      {
        id: 'analytics-roc',
        targetId: 'roc-auc',
        badge: 'Post-Run Step 2 · Threshold',
        title: 'Tune Clinical Decision Threshold',
        description:
          'Slide the operating threshold or choose Screening (0.35), Balanced (0.50), or Confirm (0.70) to balance sensitivity against false alarms.',
        highlights: ['Sensitivity vs FPR', 'Interactive Slider'],
      },
      {
        id: 'analytics-matrix',
        targetId: 'clinical-matrix',
        badge: 'Post-Run Step 3 · Matrix',
        title: 'Inspect Clinical Confusion Matrix',
        description:
          'Verify True Positives vs False Negatives at your active threshold so missed CAD cases remain clinically safe.',
        highlights: ['TP / TN / FP / FN', 'Live Re-computation'],
      },
      {
        id: 'analytics-skew',
        targetId: 'data-skew',
        badge: 'Post-Run Step 4 · Regional Equity',
        title: 'Audit North vs South Hospital Fairness',
        description:
          'Click individual Indian cardiac centers to check cohort sample balance, non-IID skew, and regional accuracy parity.',
        highlights: ['North / South Parity', 'Non-IID Inspection'],
      },
      {
        id: 'analytics-export',
        targetId: 'analytics-export-btn',
        badge: 'Final Step · Sign Off',
        title: 'Export Clinical Validation Report',
        description:
          'Download the full JSON clinical validation bundle including AUROC, threshold settings, confusion counts, and regional fairness parity.',
        highlights: ['Validation JSON', 'Threshold Snapshot'],
        postRun: true,
        action: {
          label: 'Back to Live Monitor',
          href: '/dashboard',
        },
      },
    ],
    []
  );

  const topbarActions = (
    <>
      <HowToRunButton size="sm" variant="outline" steps={analyticsTourSteps} />
      <Button
        variant={showWhyMetrics ? 'default' : 'outline'}
        size="sm"
        onClick={() => setShowWhyMetrics((v) => !v)}
      >
        <HelpCircle className="h-3.5 w-3.5" />
        {showWhyMetrics ? 'Hide Explanations' : 'Why These Stats?'}
      </Button>
      {isOrg && (
        <Button variant="outline" size="sm" onClick={handleRunTrainingBatch} disabled={isTrainingBatch}>
          <Play className="h-3.5 w-3.5" />
          {isTrainingBatch ? 'Training 5 Rounds…' : 'Run +5 FL Rounds'}
        </Button>
      )}
      <Link href="/dashboard" className={buttonVariants({ variant: 'secondary', size: 'sm' })}>
        Live Monitor
      </Link>
      <Button id="analytics-export-btn" variant="default" size="sm" onClick={handleExport}>
        <Download className="h-3.5 w-3.5" />
        Export Report
      </Button>
    </>
  );

  const cellExplanations = {
    tn: `${tn} healthy patients correctly cleared (True Negatives).`,
    fp: `${fp} healthy patients flagged for follow-up ECG (False Positives — raise threshold to reduce).`,
    fn: `${fn} CAD patients missed at threshold ${threshold.toFixed(2)} (False Negatives — lower threshold to catch more).`,
    tp: `${tp} CAD patients accurately detected (True Positives).`,
  };

  return (
    <AppShell
      pageTitle="FedGuard — Clinical Analytics & Validation"
      navSections={navSections}
      user={user}
      onLogout={handleLogout}
      topbarActions={topbarActions}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-card px-3.5 py-2 text-xs shadow-xs">
        <LiveSyncBadge
          isSyncing={liveSync.isSyncing}
          lastSyncedAt={liveSync.lastSyncedAt}
          latencyMs={liveSync.latencyMs}
          syncError={liveSync.syncError}
          autoEnabled={autoSync}
          onSyncNow={liveSync.syncNow}
          onToggleAuto={() => setAutoSync((v) => !v)}
        />
        <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-muted-foreground tabular-nums">
          <span>Round {analytics.round}</span>
          <span>·</span>
          <span>AUROC {analytics.auroc.toFixed(3)}</span>
          <span>·</span>
          <span>Threshold {threshold.toFixed(2)}</span>
        </div>
      </div>

      <div className="clinical-divider" aria-hidden="true" />
      {/* KPI Row */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-label="Clinical Metrics Overview">
        <StatTile
          label="Evaluated AUROC"
          value={analytics.auroc.toFixed(3)}
          delta={showWhyMetrics ? 'Measures CAD vs Normal separation (0.85+ = strong)' : `${Number(fedGain) >= 0 ? '+' : ''}${fedGain}% vs best isolated hospital`}
          deltaTone={Number(fedGain) >= 0 ? 'up' : 'down'}
          icon={<TrendingUp className="h-4 w-4" />}
        />
        <StatTile
          label="Indian HFR Cohort"
          value={analytics.totalRecords.toLocaleString()}
          delta={showWhyMetrics ? '4 hospitals train locally; 185 unseen pts test' : `${analytics.trainRecords} train / ${analytics.testRecords} held-out test`}
          deltaTone="flat"
          icon={<Network className="h-4 w-4" />}
        />
        <StatTile
          label="F1-Score (CAD)"
          value={analytics.f1.toFixed(3)}
          delta={showWhyMetrics ? 'Balances catching CAD vs avoiding false alarms' : `${analytics.sensitivity}% Sens · ${analytics.specificity}% Spec`}
          deltaTone="up"
          icon={<ShieldCheck className="h-4 w-4" />}
        />
        <StatTile
          label="Held-Out Accuracy"
          value={`${analytics.accuracy}%`}
          delta={showWhyMetrics ? 'Overall correctness on unseen patients' : `Round ${analytics.round} · Loss ${analytics.loss}`}
          deltaTone="up"
          icon={<Zap className="h-4 w-4" />}
        />
      </section>

      {/* Section 1: Interactive Convergence & ROC */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card id="convergence-benchmark">
          <CardHeader className="border-b">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle>Federated vs Isolated Convergence</CardTitle>
              <SegmentedTabs
                layoutId="analytics-baseline-tabs"
                size="xs"
                ariaLabel="Select hospital baseline"
                value={selectedBaseline}
                onChange={setSelectedBaseline}
                items={[
                  { value: 'all', label: 'All' },
                  { value: 'aiims-delhi', label: 'AIIMS' },
                  { value: 'apollo-chennai', label: 'Apollo' },
                  { value: 'narayana-blr', label: 'Narayana' },
                  { value: 'medanta-gurugram', label: 'Medanta' },
                ]}
              />
            </div>
            <CardDescription>
              {showWhyMetrics
                ? 'Why it matters: Proves federated collaboration beats any single hospital training alone on its local records.'
                : 'Hover or tap chart to inspect round-by-round accuracy across federated vs single-center baselines.'}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {/* Live Hover Readout Strip */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted/20 px-3 py-2 font-mono text-[11px]">
              <span className="font-semibold text-foreground">Round R{inspectIdx}</span>
              <div className="flex flex-wrap gap-3">
                <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                  Global {globalSeries[inspectIdx] ?? 0}%
                </span>
                {(selectedBaseline === 'all' || selectedBaseline === 'aiims-delhi') && (
                  <span className="text-red-500">AIIMS {aiimsSeries[inspectIdx] ?? '—'}%</span>
                )}
                {(selectedBaseline === 'all' || selectedBaseline === 'apollo-chennai') && (
                  <span className="text-sky-500">Apollo {apolloSeries[inspectIdx] ?? '—'}%</span>
                )}
                {(selectedBaseline === 'all' || selectedBaseline === 'narayana-blr') && (
                  <span className="text-amber-500">Narayana {narayanaSeries[inspectIdx] ?? '—'}%</span>
                )}
                {(selectedBaseline === 'all' || selectedBaseline === 'medanta-gurugram') && (
                  <span className="text-violet-500">Medanta {medantaSeries[inspectIdx] ?? '—'}%</span>
                )}
              </div>
            </div>

            <div className="h-56 w-full select-none">
              <svg
                id="convergence-svg"
                viewBox="0 0 560 220"
                width="100%"
                height="100%"
                preserveAspectRatio="none"
                className="cursor-crosshair"
                onMouseMove={(e) => handleConvergencePointer(e.clientX, e.currentTarget)}
                onTouchMove={(e) => e.touches[0] && handleConvergencePointer(e.touches[0].clientX, e.currentTarget)}
                onMouseLeave={() => setHoveredRound(null)}
              >
                {[0, 25, 50, 75, 100].map((tick) => {
                  const y = PAD.t + plotH - (tick / 100) * plotH;
                  return (
                    <g key={tick}>
                      <line x1={PAD.l} y1={y} x2={W - PAD.r} y2={y} stroke="currentColor" strokeOpacity="0.1" />
                      <text x={PAD.l - 8} y={y + 4} fontSize="10" fill="currentColor" opacity="0.55" textAnchor="end" fontFamily="var(--font-mono)">
                        {tick}%
                      </text>
                    </g>
                  );
                })}
                {roundsList.map((r, i) => (
                  <text key={r} x={PAD.l + (nPoints === 1 ? plotW / 2 : (i / (nPoints - 1)) * plotW)} y={H - 10} fontSize="10" fill="currentColor" opacity="0.55" textAnchor="middle" fontFamily="var(--font-mono)">
                    {r}
                  </text>
                ))}
                <line x1={inspectX} y1={PAD.t} x2={inspectX} y2={H - PAD.b} stroke="currentColor" strokeOpacity="0.3" strokeDasharray="3,3" />
                {(selectedBaseline === 'all' || selectedBaseline === 'medanta-gurugram') && medantaPoints && (
                  <polyline points={medantaPoints} fill="none" stroke="#8b5cf6" strokeWidth="2" strokeDasharray="3,3" />
                )}
                {(selectedBaseline === 'all' || selectedBaseline === 'narayana-blr') && narayanaPoints && (
                  <polyline points={narayanaPoints} fill="none" stroke="#f59e0b" strokeWidth="2" strokeDasharray="3,3" />
                )}
                {(selectedBaseline === 'all' || selectedBaseline === 'apollo-chennai') && apolloPoints && (
                  <polyline points={apolloPoints} fill="none" stroke="#0ea5e9" strokeWidth="2" strokeDasharray="3,3" />
                )}
                {(selectedBaseline === 'all' || selectedBaseline === 'aiims-delhi') && aiimsPoints && (
                  <polyline points={aiimsPoints} fill="none" stroke="#ef4444" strokeWidth="2" strokeDasharray="4,4" />
                )}
                {globalPoints && (
                  <polyline points={globalPoints} fill="none" stroke="#10b981" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
                )}
                <circle
                  cx={inspectX}
                  cy={toSvgCoords(globalSeries[inspectIdx] ?? 0, inspectIdx).y}
                  r="5"
                  fill="#10b981"
                  stroke="#ffffff"
                  strokeWidth="2"
                />
              </svg>
            </div>
          </CardContent>
        </Card>

        <Card id="roc-auc">
          <CardHeader className="border-b">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle>Interactive ROC-AUC Scrubber</CardTitle>
              <Badge variant="success">AUC = {analytics.auroc.toFixed(3)}</Badge>
            </div>
            <CardDescription>
              {showWhyMetrics
                ? 'Why it matters: Lets doctors trade sensitivity (catching every sick patient) against false alarms in real time.'
                : `Slide threshold or pick a clinical preset across ${analytics.testRecords} unseen patients.`}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="h-44 w-full">
              <svg id="roc-svg" viewBox="0 0 300 200" width="100%" height="100%" preserveAspectRatio="none">
                {[20, 60, 100, 140, 180].map((y) => (
                  <line key={y} x1="30" y1={y} x2="270" y2={y} stroke="currentColor" strokeOpacity="0.1" />
                ))}
                <line x1="30" y1="20" x2="30" y2="180" stroke="currentColor" strokeOpacity="0.2" />
                <line x1="30" y1="180" x2="270" y2="20" stroke="currentColor" strokeOpacity="0.25" strokeWidth="1.5" strokeDasharray="4,4" />
                <path d={rocPathD} fill="none" stroke="#10b981" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                <line x1={dotCx.toFixed(1)} y1="180" x2={dotCx.toFixed(1)} y2={dotCy.toFixed(1)} stroke="#10b981" strokeOpacity="0.35" strokeDasharray="3,3" />
                <line x1="30" y1={dotCy.toFixed(1)} x2={dotCx.toFixed(1)} y2={dotCy.toFixed(1)} stroke="#10b981" strokeOpacity="0.35" strokeDasharray="3,3" />
                <circle id="roc-operating-dot" cx={dotCx.toFixed(1)} cy={dotCy.toFixed(1)} r="6.5" fill="#ffffff" stroke="#10b981" strokeWidth="2.5" />
                <text x="30" y="195" fontSize="9" fill="currentColor" opacity="0.55" fontFamily="var(--font-mono)">0.0 (FPR)</text>
                <text x="250" y="195" fontSize="9" fill="currentColor" opacity="0.55" fontFamily="var(--font-mono)">1.0</text>
                <text x="8" y="25" fontSize="9" fill="currentColor" opacity="0.55" fontFamily="var(--font-mono)">1.0</text>
              </svg>
            </div>

            <div className="space-y-3 rounded-lg border bg-muted/20 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="roc-threshold-slider" className="text-xs font-semibold">
                  Threshold: <span id="roc-thresh-val" className="font-mono">{threshold.toFixed(2)}</span>
                </label>
                <SegmentedTabs
                  layoutId="analytics-roc-presets"
                  size="xs"
                  ariaLabel="ROC threshold presets"
                  value={
                    THRESHOLD_PRESETS.find((p) => Math.abs(threshold - p.value) < 0.01)?.value?.toFixed(2) ??
                    (Math.abs(threshold - optimalThresh) < 0.01 ? 'optimal' : '')
                  }
                  onChange={(val) => setThreshold(val === 'optimal' ? optimalThresh : parseFloat(val))}
                  items={[
                    ...THRESHOLD_PRESETS.map((p) => ({
                      value: p.value.toFixed(2),
                      label: p.label,
                    })),
                    {
                      value: 'optimal',
                      label: `Optimal J (${optimalThresh.toFixed(2)})`,
                      title: "Maximize Youden's J (Sensitivity + Specificity - 1)",
                    },
                  ]}
                />
              </div>
              <input
                type="range"
                id="roc-threshold-slider"
                className="w-full accent-foreground cursor-pointer"
                min="0.05"
                max="0.95"
                step="0.05"
                value={threshold}
                onChange={(e) => setThreshold(parseFloat(e.target.value))}
              />
              <div className="flex flex-wrap gap-2 text-[11px] font-mono tabular-nums">
                <Badge variant="success">Sens: <span id="roc-tpr-val">{(tpr * 100).toFixed(1)}%</span></Badge>
                <Badge variant="outline">Spec: {specificityPct.toFixed(1)}%</Badge>
                <Badge variant="info">PPV: {(precision * 100).toFixed(1)}%</Badge>
                <Badge variant="outline">F1: {f1Live.toFixed(3)}</Badge>
                <Badge variant="warning">FPR: <span id="roc-fpr-val">{(fpr * 100).toFixed(1)}%</span></Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="clinical-divider" aria-hidden="true" />
      {/* Section 2: Interactive Confusion Matrix & Non-IID Distribution */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card id="clinical-matrix">
          <CardHeader className="border-b">
            <div className="flex items-center justify-between gap-2">
              <CardTitle>Confusion Matrix (Interactive)</CardTitle>
              <Badge variant="info">n = {analytics.testRecords} Test Patients</Badge>
            </div>
            <CardDescription>
              {showWhyMetrics
                ? 'Why it matters: Shows exact missed CAD cases (bottom-left) vs false alarms (top-right) at your chosen threshold.'
                : `Click any cell to inspect its clinical meaning at threshold ${threshold.toFixed(2)}.`}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="overflow-x-auto" id="confusion-matrix-container">
              <table className="w-full border-collapse text-center text-xs">
                <thead>
                  <tr>
                    <th className="p-2 text-left text-[11px] font-semibold text-muted-foreground">Actual \ Predicted</th>
                    <th className="p-2 text-[11px] font-semibold text-muted-foreground">Normal (No CAD)</th>
                    <th className="p-2 text-[11px] font-semibold text-muted-foreground">CAD Positive</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    { label: 'Actual Normal', cells: [{ key: 'tn', val: tn }, { key: 'fp', val: fp }], row: [tn, fp], diagIdx: 0 },
                    { label: 'Actual CAD', cells: [{ key: 'fn', val: fn }, { key: 'tp', val: tp }], row: [fn, tp], diagIdx: 1 },
                  ].map((rObj, rIdx) => {
                    const rowTotal = Math.max(1, rObj.row.reduce((a, b) => a + b, 0));
                    return (
                      <tr key={rIdx} className="border-t">
                        <td className="p-3 text-left text-[11px] font-semibold">{rObj.label}</td>
                        {rObj.cells.map((cell, cIdx) => {
                          const isDiagonal = cIdx === rObj.diagIdx;
                          const pct = ((cell.val / rowTotal) * 100).toFixed(1);
                          const isSelected = hoveredCell === cell.key;
                          return (
                            <td
                              key={cell.key}
                              onClick={() => setHoveredCell(isSelected ? null : cell.key)}
                              onMouseEnter={() => setHoveredCell(cell.key)}
                              className={`cursor-pointer p-3 font-mono transition-all ${
                                isDiagonal
                                  ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 font-bold'
                                  : 'bg-amber-500/10 text-muted-foreground'
                              } ${isSelected ? 'ring-2 ring-inset ring-foreground/50' : ''}`}
                            >
                              <div className="text-base">{cell.val}</div>
                              <div className="text-[10px] opacity-75">{pct}%</div>
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="rounded-lg border bg-muted/20 px-3 py-2 text-xs text-muted-foreground">
              {hoveredCell ? cellExplanations[hoveredCell] : 'Hover or tap any matrix cell to inspect clinical impact.'}
            </div>
          </CardContent>
        </Card>

        <Card id="data-skew">
          <CardHeader className="border-b">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle>Non-IID Hospital Cohort Skew</CardTitle>
              <SegmentedTabs
                layoutId="analytics-region-tabs"
                size="xs"
                ariaLabel="Filter by hospital region"
                value={selectedRegion}
                onChange={setSelectedRegion}
                items={['all', 'North India', 'South India', 'NCR / North India'].map((reg) => ({
                  value: reg,
                  label: reg === 'all' ? 'All Regions' : reg,
                }))}
              />
            </div>
            <CardDescription>
              {showWhyMetrics
                ? 'Why it matters: Hospitals see very different Normal vs CAD ratios; click a row to compare its solo curve.'
                : 'Click any hospital row to highlight its isolated baseline on the Convergence chart.'}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5" id="heterogeneity-heatmap">
            <div className="grid grid-cols-4 gap-2 border-b pb-2 text-[11px] font-semibold text-muted-foreground">
              <div className="col-span-2">Hospital (Click to Focus)</div>
              <div className="text-center">Normal</div>
              <div className="text-center">CAD Positive</div>
            </div>
            <div className="space-y-2">
              {filteredHospitals.map((hosp) => {
                const normPct = Math.round((hosp.normal / Math.max(1, hosp.total)) * 100);
                const cadPct = Math.round((hosp.cad / Math.max(1, hosp.total)) * 100);
                const isFocused = selectedBaseline === hosp.id;
                return (
                  <button
                    key={hosp.id}
                    type="button"
                    onClick={() => setSelectedBaseline(isFocused ? 'all' : hosp.id)}
                    className={`grid w-full grid-cols-4 items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-xs transition-colors cursor-pointer ${
                      isFocused ? 'border-primary bg-primary/5' : 'border-transparent hover:bg-muted/40'
                    }`}
                  >
                    <div className="col-span-2 truncate pr-1 font-medium" title={`${hosp.name} (${hosp.total} records)`}>
                      {hosp.name} <span className="font-mono text-[10px] text-muted-foreground">({hosp.acc}%)</span>
                    </div>
                    <div className="rounded border bg-muted/40 py-1 text-center font-mono text-[11px] font-semibold">
                      {hosp.normal} ({normPct}%)
                    </div>
                    <div className={`rounded py-1 text-center font-mono text-[11px] font-semibold ${cadPct >= 60 ? 'bg-primary text-primary-foreground' : 'border bg-muted text-foreground'}`}>
                      {hosp.cad} ({cadPct}%)
                    </div>
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Regional Fairness & Inter-Hospital Equity */}
      {analytics.fairness && (
        <Card>
          <CardHeader className="border-b">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle>Regional Fairness &amp; Inter-Hospital Equity</CardTitle>
                <CardDescription>
                  {showWhyMetrics
                    ? 'Why it matters: Ensures accuracy does not drop sharply for smaller hospitals or specific Indian regions.'
                    : 'Demographic parity & accuracy disparity across North India, South India, and NCR HFR centers.'}
                </CardDescription>
              </div>
              <Badge variant={analytics.fairness.fairnessStatus === 'Equitable' ? 'success' : 'warning'}>
                {analytics.fairness.fairnessStatus} · Parity {analytics.fairness.accuracyParityRatio}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-lg border bg-muted/20 p-3.5 text-xs">
              <div className="text-muted-foreground">Accuracy Parity Ratio (min / max)</div>
              <div className="mt-1 font-mono text-xl font-bold">{analytics.fairness.accuracyParityRatio}</div>
              <div className="mt-1 text-[11px] text-muted-foreground">Target ≥ 0.85 across HFR centers</div>
            </div>
            <div className="rounded-lg border bg-muted/20 p-3.5 text-xs">
              <div className="text-muted-foreground">Max Inter-Hospital Accuracy Gap</div>
              <div className="mt-1 font-mono text-xl font-bold">{analytics.fairness.maxAccuracyGap}%</div>
              <div className="mt-1 text-[11px] text-muted-foreground">Sensitivity gap: {analytics.fairness.sensitivityGap}%</div>
            </div>
            <div className="space-y-1.5 rounded-lg border bg-muted/20 p-3.5 text-xs">
              <div className="font-semibold text-foreground">Regional Accuracy Breakdown</div>
              {(analytics.fairness.regionalSummary || []).map((reg) => (
                <div key={reg.region} className="flex items-center justify-between font-mono text-[11px]">
                  <span className="text-muted-foreground">{reg.region} ({reg.centers})</span>
                  <span className="font-semibold text-foreground">{reg.avgAccuracy}% · {reg.records} rec</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Collapsible HL7 FHIR R4 Reference */}
      <details className="group rounded-xl border bg-card">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-5 py-3.5 text-sm font-semibold">
          <span>HL7 FHIR R4 (ABDM) Schema &amp; 13 Clinical Features</span>
          <Badge variant="outline" className="text-[11px]">Expand Reference</Badge>
        </summary>
        <div className="grid gap-6 border-t p-5 lg:grid-cols-2">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Diagnostic Target</TableHead>
                  <TableHead>SNOMED / ICD-10</TableHead>
                  <TableHead>FHIR R4</TableHead>
                  <TableHead>Live Score</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {FHIR_PATHOLOGY_CATALOG.map((row) => (
                  <TableRow key={row.key}>
                    <TableCell className="font-semibold">{row.label}</TableCell>
                    <TableCell className="font-mono text-[11px] text-muted-foreground">
                      {row.snomedCode} · {row.icd10}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="font-mono">{row.fhirResource}</Badge>
                    </TableCell>
                    <TableCell className="font-mono font-semibold">
                      {row.key === 'cad' ? `${analytics.sensitivity}% Sens` : `${analytics.specificity}% Spec`}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-3">
            {UCI_CARDIAC_FEATURES.map((feat) => (
              <div key={feat.key} className="rounded-lg border bg-muted/20 p-2.5">
                <div className="truncate font-semibold" title={feat.label}>{feat.label}</div>
                <div className="mt-0.5 font-mono text-[10px] text-muted-foreground">LOINC {feat.loinc}</div>
              </div>
            ))}
          </div>
        </div>
      </details>
    </AppShell>
  );
}
