'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Activity,
  Download,
  Grid,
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
import { AppShell } from '@/components/ui/AppShell';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card';
import { StatTile } from '@/components/ui/StatTile';
import { Badge } from '@/components/ui/Badge';
import { Button, buttonVariants } from '@/components/ui/Button';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table';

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

  const [analytics, setAnalytics] = useState({
    round: 0,
    totalRecords: 920,
    trainRecords: 736,
    testRecords: 184,
    accuracy: 0,
    loss: 0,
    auroc: 0.5,
    f1: 0,
    sensitivity: 0,
    specificity: 0,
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
    try {
      const res = await fetch(`/api/fl/analytics?threshold=${t.toFixed(2)}`, { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        setAnalytics(data);
      }
    } catch {}
  }, []);

  useEffect(() => {
    loadAnalytics(threshold);
  }, [threshold, loadAnalytics]);

  const isOrg = user.role === 'organization' || user.role === 'admin' || user.canAccessParameters === true;

  const handleRunTrainingBatch = async () => {
    setIsTrainingBatch(true);
    try {
      await fetch('/api/fl/training', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'run-batch', count: 5 }),
      });
      await loadAnalytics(threshold);
    } finally {
      setIsTrainingBatch(false);
    }
  };

  const handleLogout = () => {
    try {
      localStorage.removeItem('healthfednet_user');
      document.cookie = 'hfn_role=; path=/; max-age=0';
    } catch {}
    router.push('/login');
  };

  const [[tn, fp], [fn, tp]] = analytics.confusionMatrix || [
    [0, 0],
    [0, 0],
  ];
  const fpr = fp / Math.max(1, tn + fp);
  const tpr = tp / Math.max(1, tp + fn);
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

  const globalPoints = makePolyline(analytics.accuracyHistory);
  const aiimsPoints = makePolyline(analytics.isolatedBaselines?.['aiims-delhi'] || []);
  const apolloPoints = makePolyline(analytics.isolatedBaselines?.['apollo-chennai'] || []);
  const narayanaPoints = makePolyline(analytics.isolatedBaselines?.['narayana-blr'] || []);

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
      project: 'HealthFedNet India — ICMR / ABDM HFR Cardiac Federated Validation',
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
      operatingFalsePositiveRatePct: (fpr * 100).toFixed(1),
      accuracyHistory: analytics.accuracyHistory,
      isolatedBaselines: analytics.isolatedBaselines,
      confusionMatrix: { classes: analytics.classes, matrix: analytics.confusionMatrix },
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `HealthFedNet_India_Validation_R${analytics.round}.json`;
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

  const topbarActions = (
    <>
      {isOrg && (
        <Button variant="outline" size="sm" onClick={handleRunTrainingBatch} disabled={isTrainingBatch}>
          <Play className="h-3.5 w-3.5" />
          {isTrainingBatch ? 'Training 5 Rounds…' : 'Run +5 FL Rounds'}
        </Button>
      )}
      <Link href="/dashboard" className={buttonVariants({ variant: 'secondary', size: 'sm' })}>
        Live Monitor
      </Link>
      <Button variant="default" size="sm" onClick={handleExport}>
        <Download className="h-3.5 w-3.5" />
        Export Validation Report
      </Button>
    </>
  );

  return (
    <AppShell
      pageTitle="Cardiac Federated Clinical Analytics & Validation"
      navSections={navSections}
      user={user}
      onLogout={handleLogout}
      topbarActions={topbarActions}
    >
      {/* Hero Summary Card */}
      <Card>
        <CardContent className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="space-y-2">
            <h2 className="text-lg font-bold tracking-tight sm:text-xl">
              Multi-Center Indian Cardiac CAD Validation (ABDM HFR Cohort)
            </h2>
            <p className="max-w-3xl text-xs leading-relaxed text-muted-foreground sm:text-sm">
              Evaluating the federated Coronary Artery Disease (CAD) model on{' '}
              <strong className="text-foreground">{analytics.totalRecords} clinical cardiac patient records</strong> across{' '}
              AIIMS New Delhi, Apollo Hospitals Chennai, Narayana Health Bengaluru, and Medanta Gurugram ({analytics.testRecords} held-out test patients).
              {analytics.round === 0 && ' Currently at untrained Round 0 baseline — run federated rounds to train across Indian centers.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <Badge variant="success">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              {analytics.hospitalDistributions.length || 4} ABDM HFR Centers
            </Badge>
            <Badge variant="info">{analytics.auroc} ROC-AUC</Badge>
            <Badge variant="outline">{analytics.sensitivity}% Sensitivity</Badge>
          </div>
        </CardContent>
      </Card>

      {/* Analytics Usage & Role Permissions Guide */}
      <Card className="overflow-hidden">
        <CardHeader className="flex flex-col gap-2 border-b sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-sm font-semibold">
              Clinical Analytics Guide &amp; Role Boundaries
            </CardTitle>
            <CardDescription className="text-xs">
              How to interpret live ROC thresholds, convergence gains, and Non-IID skew under your active Doctor or Organization permissions.
            </CardDescription>
          </div>
          <Badge variant={isOrg ? 'info' : 'success'}>
            {isOrg ? 'Organization Full Audit' : 'Doctor Clinical View'}
          </Badge>
        </CardHeader>
        <CardContent className="grid gap-4 p-4 sm:p-5 lg:grid-cols-2">
          <div className="overflow-hidden rounded-xl border bg-black">
            <img
              src="/guide-analytics.svg"
              alt="Clinical Analytics usage workflow: convergence, ROC threshold tuning, Non-IID skew, and certificate export"
              className="h-auto w-full object-contain"
            />
          </div>
          <div className="overflow-hidden rounded-xl border bg-black">
            <img
              src={isOrg ? '/guide-organization.svg' : '/guide-doctor.svg'}
              alt={isOrg ? 'Organization permissions and governance guide' : 'Doctor clinical permissions and restrictions guide'}
              className="h-auto w-full object-contain"
            />
          </div>
        </CardContent>
      </Card>

      {/* KPI Row */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-label="Clinical Metrics Overview">
        <StatTile
          label="Evaluated AUROC"
          value={analytics.auroc.toFixed(3)}
          delta={`${Number(fedGain) >= 0 ? '+' : ''}${fedGain}% vs best isolated hospital`}
          deltaTone={Number(fedGain) >= 0 ? 'up' : 'down'}
          icon={<TrendingUp className="h-4 w-4" />}
        />
        <StatTile
          label="Indian HFR Cohort"
          value={analytics.totalRecords.toLocaleString()}
          delta={`${analytics.trainRecords} train / ${analytics.testRecords} held-out test`}
          deltaTone="flat"
          icon={<Network className="h-4 w-4" />}
        />
        <StatTile
          label="F1-Score (CAD)"
          value={analytics.f1.toFixed(3)}
          delta={`${analytics.sensitivity}% Sens · ${analytics.specificity}% Spec`}
          deltaTone="up"
          icon={<ShieldCheck className="h-4 w-4" />}
        />
        <StatTile
          label="Held-Out Accuracy"
          value={`${analytics.accuracy}%`}
          delta={`Round ${analytics.round} · Loss ${analytics.loss}`}
          deltaTone="up"
          icon={<Zap className="h-4 w-4" />}
        />
      </section>

      {/* Section 1: Convergence & ROC */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card id="convergence-benchmark">
          <CardHeader className="border-b">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle>Federated vs Isolated Single-Hospital Convergence</CardTitle>
              <div className="flex gap-1.5">
                {[
                  { id: 'all', label: 'All' },
                  { id: 'aiims-delhi', label: 'AIIMS' },
                  { id: 'apollo-chennai', label: 'Apollo' },
                  { id: 'narayana-blr', label: 'Narayana' },
                ].map((btn) => (
                  <Button
                    key={btn.id}
                    variant={selectedBaseline === btn.id ? 'default' : 'outline'}
                    size="xs"
                    onClick={() => setSelectedBaseline(btn.id)}
                  >
                    {btn.label}
                  </Button>
                ))}
              </div>
            </div>
            <CardDescription>
              Real held-out test accuracy per round compared against models trained only inside one hospital.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="h-56 w-full">
              <svg id="convergence-svg" viewBox="0 0 560 220" width="100%" height="100%" preserveAspectRatio="none">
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
              </svg>
            </div>

            <div className="flex flex-wrap gap-4 border-t pt-3 text-xs">
              <span className="flex items-center gap-1.5 font-semibold text-emerald-600 dark:text-emerald-400">
                <span className="h-1 w-4 rounded bg-emerald-500" />
                Federated Global ({analytics.accuracy}%)
              </span>
              <span className="flex items-center gap-1.5 text-muted-foreground">
                <span className="h-0.5 w-4 bg-red-500" />
                AIIMS Delhi Only ({(analytics.isolatedBaselines?.['aiims-delhi'] || [0]).slice(-1)[0]}%)
              </span>
              <span className="flex items-center gap-1.5 text-muted-foreground">
                <span className="h-0.5 w-4 bg-sky-500" />
                Apollo Chennai Only ({(analytics.isolatedBaselines?.['apollo-chennai'] || [0]).slice(-1)[0]}%)
              </span>
              <span className="flex items-center gap-1.5 text-muted-foreground">
                <span className="h-0.5 w-4 bg-amber-500" />
                Narayana BLR Only ({(analytics.isolatedBaselines?.['narayana-blr'] || [0]).slice(-1)[0]}%)
              </span>
            </div>
          </CardContent>
        </Card>

        <Card id="roc-auc">
          <CardHeader className="border-b">
            <div className="flex items-center justify-between gap-2">
              <CardTitle>Interactive ROC-AUC Diagnostics Scrubber</CardTitle>
              <Badge variant="success">AUC = {analytics.auroc.toFixed(3)}</Badge>
            </div>
            <CardDescription>
              True ROC curve computed across {analytics.testRecords} real held-out cardiac patients. Slide threshold to update confusion matrix.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="h-48 w-full">
              <svg id="roc-svg" viewBox="0 0 300 200" width="100%" height="100%" preserveAspectRatio="none">
                {[20, 60, 100, 140, 180].map((y) => (
                  <line key={y} x1="30" y1={y} x2="270" y2={y} stroke="currentColor" strokeOpacity="0.1" />
                ))}
                <line x1="30" y1="20" x2="30" y2="180" stroke="currentColor" strokeOpacity="0.2" />
                <line x1="30" y1="180" x2="270" y2="20" stroke="currentColor" strokeOpacity="0.25" strokeWidth="1.5" strokeDasharray="4,4" />
                <path d={rocPathD} fill="none" stroke="#10b981" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                <circle id="roc-operating-dot" cx={dotCx.toFixed(1)} cy={dotCy.toFixed(1)} r="6.5" fill="#ffffff" stroke="#10b981" strokeWidth="2.5" />
                <text x="30" y="195" fontSize="9" fill="currentColor" opacity="0.55" fontFamily="var(--font-mono)">0.0 (FPR)</text>
                <text x="250" y="195" fontSize="9" fill="currentColor" opacity="0.55" fontFamily="var(--font-mono)">1.0</text>
                <text x="8" y="25" fontSize="9" fill="currentColor" opacity="0.55" fontFamily="var(--font-mono)">1.0</text>
              </svg>
            </div>

            <div className="space-y-3 rounded-lg border bg-muted/20 p-3.5">
              <div className="flex items-center justify-between gap-4">
                <label htmlFor="roc-threshold-slider" className="text-xs font-semibold">
                  Decision Threshold: <span id="roc-thresh-val" className="font-mono">{threshold.toFixed(2)}</span>
                </label>
                <div className="flex gap-2">
                  <Badge variant="success">Sensitivity: <span id="roc-tpr-val">{(tpr * 100).toFixed(1)}%</span></Badge>
                  <Badge variant="warning">FPR: <span id="roc-fpr-val">{(fpr * 100).toFixed(1)}%</span></Badge>
                </div>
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
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Section 2: Confusion Matrix & Non-IID Distribution */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card id="clinical-matrix">
          <CardHeader className="border-b">
            <div className="flex items-center justify-between gap-2">
              <CardTitle>Held-Out Confusion Matrix (CAD Diagnosis)</CardTitle>
              <Badge variant="info">n = {analytics.testRecords} Test Patients</Badge>
            </div>
            <CardDescription>
              Actual vs. predicted classification on unseen patients from all 4 UCI hospitals at threshold {threshold.toFixed(2)}.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="overflow-x-auto" id="confusion-matrix-container">
              <table className="w-full border-collapse text-center text-xs">
                <thead>
                  <tr>
                    <th className="p-2 text-left text-[11px] font-semibold text-muted-foreground">Actual \ Predicted</th>
                    <th className="p-2 text-[11px] font-semibold text-muted-foreground">Normal (No CAD)</th>
                    <th className="p-2 text-[11px] font-semibold text-muted-foreground">Coronary Artery Disease</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    { label: 'Actual Normal', row: [tn, fp], diagIdx: 0 },
                    { label: 'Actual CAD', row: [fn, tp], diagIdx: 1 },
                  ].map((rObj, rIdx) => {
                    const rowTotal = Math.max(1, rObj.row.reduce((a, b) => a + b, 0));
                    return (
                      <tr key={rIdx} className="border-t">
                        <td className="p-3 text-left text-[11px] font-semibold">{rObj.label}</td>
                        {rObj.row.map((val, cIdx) => {
                          const isDiagonal = cIdx === rObj.diagIdx;
                          const pct = ((val / rowTotal) * 100).toFixed(1);
                          return (
                            <td
                              key={cIdx}
                              className={`p-3 font-mono ${
                                isDiagonal
                                  ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 font-bold'
                                  : 'bg-amber-500/10 text-muted-foreground'
                              }`}
                            >
                              <div className="text-base">{val}</div>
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
          </CardContent>
        </Card>

        <Card id="data-skew">
          <CardHeader className="border-b">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle>Real Non-IID Hospital Cohort Skew</CardTitle>
              <div className="flex flex-wrap gap-1.5">
                {['all', 'North India', 'South India', 'NCR / North India'].map((reg) => (
                  <Button
                    key={reg}
                    variant={selectedRegion === reg ? 'default' : 'outline'}
                    size="xs"
                    onClick={() => setSelectedRegion(reg)}
                  >
                    {reg === 'all' ? 'All Regions' : reg}
                  </Button>
                ))}
              </div>
            </div>
            <CardDescription>
              Actual Normal vs. CAD positive prevalence across the 4 Indian ABDM HFR cardiac institutions.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3" id="heterogeneity-heatmap">
            <div className="grid grid-cols-4 gap-2 border-b pb-2 text-[11px] font-semibold text-muted-foreground">
              <div className="col-span-2">Hospital</div>
              <div className="text-center">Normal</div>
              <div className="text-center">CAD Positive</div>
            </div>
            <div className="space-y-2">
              {filteredHospitals.map((hosp) => {
                const normPct = Math.round((hosp.normal / Math.max(1, hosp.total)) * 100);
                const cadPct = Math.round((hosp.cad / Math.max(1, hosp.total)) * 100);
                return (
                  <div key={hosp.id} className="grid grid-cols-4 items-center gap-2 text-xs">
                    <div className="col-span-2 truncate pr-1 font-medium" title={`${hosp.name} (${hosp.total} records)`}>
                      {hosp.name} <span className="font-mono text-[10px] text-muted-foreground">({hosp.total})</span>
                    </div>
                    <div className="rounded border bg-muted/40 py-1 text-center font-mono text-[11px] font-semibold">
                      {hosp.normal} ({normPct}%)
                    </div>
                    <div className={`rounded py-1 text-center font-mono text-[11px] font-semibold ${cadPct >= 60 ? 'bg-primary text-primary-foreground' : 'border bg-muted text-foreground'}`}>
                      {hosp.cad} ({cadPct}%)
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Regional Fairness & Inter-Hospital Equity (inspired by federated-healthcare-ai fairness module) */}
      {analytics.fairness && (
        <Card>
          <CardHeader className="border-b">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle>Regional Fairness &amp; Inter-Hospital Equity</CardTitle>
                <CardDescription>
                  Demographic parity &amp; accuracy disparity across North India, South India, and NCR HFR centers.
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

      {/* Section 3: HL7 FHIR Cardiac Schema & Clinical Features */}
      <Card>
        <CardHeader className="border-b">
          <div className="flex items-center justify-between gap-2">
            <CardTitle>HL7 FHIR R4 (ABDM) Cardiac Diagnosis &amp; Clinical Features</CardTitle>
            <Badge variant="outline">13 Clinical Attributes · DPDP Zero PII</Badge>
          </div>
        </CardHeader>
        <CardContent className="grid gap-6 lg:grid-cols-2">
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

          <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-3">
            {UCI_CARDIAC_FEATURES.map((feat) => (
              <div key={feat.key} className="rounded-lg border bg-muted/20 p-2.5">
                <div className="font-semibold truncate" title={feat.label}>{feat.label}</div>
                <div className="mt-0.5 font-mono text-[10px] text-muted-foreground">LOINC {feat.loinc}</div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </AppShell>
  );
}
