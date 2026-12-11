'use client';

import { useState, useEffect, useRef, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Activity,
  Building2,
  ChevronRight,
  Database,
  Download,
  FileText,
  LayoutGrid,
  Lock,
  Network,
  Pause,
  Play,
  Shield,
  SkipForward,
  Square,
  Stethoscope,
  TrendingUp,
  UserCheck,
} from 'lucide-react';
import {
  checkSupabaseHealth,
  checkBackendHealth,
  callBackendApi,
  fetchHospitalNodes,
  saveHospitalNodes,
  fetchConsortiumConfig,
  recordFederationRound,
  appendAuditLog,
  SUPABASE_PROJECT_REF,
  SUPABASE_URL,
} from '../../lib/supabase';
import { SAMPLE_CARDIAC_PATIENTS } from '../../lib/fhir';
import { AppShell } from '@/components/ui/AppShell';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card';
import { StatTile } from '@/components/ui/StatTile';
import { Badge } from '@/components/ui/Badge';
import { Button, buttonVariants } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Progress } from '@/components/ui/Progress';
import { ScrollArea } from '@/components/ui/ScrollArea';
import { Modal } from '@/components/ui/Modal';

const LOG_TEMPLATES = [
  (r) => ({ lvl: 'INFO', msg: `Round ${r} — Distributing global weights across 12 Indian hospital nodes via NKN...` }),
  (r) => ({ lvl: 'OK', msg: `AIIMS New Delhi completed local training (3 epochs, loss: ${(0.085 + Math.random() * 0.02).toFixed(3)})` }),
  (r) => ({ lvl: 'OK', msg: `Apollo Hospitals Chennai completed local training (3 epochs, loss: ${(0.089 + Math.random() * 0.015).toFixed(3)})` }),
  () => ({ lvl: 'INFO', msg: `DP noise σ=1.1 applied to gradients under DPDP Act 2023 guidelines (clip C=1.0)` }),
  () => ({ lvl: 'INFO', msg: `Tata Memorial Mumbai: TenSeal CKKS homomorphic encryption verified (${12288 + Math.floor(Math.random() * 2048)} coeffs)` }),
  () => ({ lvl: 'OK', msg: `FedAvg aggregation complete — weighted consensus across 12 Indian clinical sites` }),
  (_r, eps) => ({ lvl: 'INFO', msg: `ICMR Privacy Tracker: ε consumed = ${eps.toFixed(2)} / 8.0` }),
  () => ({ lvl: 'OK', msg: `Pan-India model accuracy reached: ${(94.7 + Math.random() * 0.3).toFixed(1)}% (+${(0.8 + Math.random() * 1.5).toFixed(1)}%)` }),
  (r) => ({ lvl: 'INFO', msg: `Checkpoint saved to NIC / Supabase cloud (round_${r}_model.pt)` }),
  () => ({ lvl: 'WARN', msg: `KIMS Hyderabad: late gradient submission (140ms NKN latency)` }),
  (r) => ({ lvl: 'INFO', msg: `Initiating round ${r + 1} — broadcasting updated consensus model...` }),
];

function fmtTime() {
  return new Date().toTimeString().slice(0, 8);
}

export default function DashboardPage() {
  const router = useRouter();

  const [user, setUser] = useState({
    name: 'Dr. Aarav Patel, MD',
    role: 'doctor',
    canAccessParameters: false,
    avatar: 'D',
  });
  const [cardiacFeatures, setCardiacFeatures] = useState([...SAMPLE_CARDIAC_PATIENTS.elevatedRisk.values]);
  const [screenerResult, setScreenerResult] = useState(null);
  const [isPredicting, setIsPredicting] = useState(false);

  const [round, setRound] = useState(0);
  const totalRounds = 25;
  const [isPaused, setIsPaused] = useState(false);
  const [isStopped, setIsStopped] = useState(false);
  const [accuracyHistory, setAccuracyHistory] = useState([]);
  const [lossHistory, setLossHistory] = useState([]);
  const [nodes, setNodes] = useState([]);
  const [epsilon, setEpsilon] = useState(0.0);
  const [maxEpsilon, setMaxEpsilon] = useState(8.0);
  const [totalRecords, setTotalRecords] = useState(920);
  const [runtimeConfig, setRuntimeConfig] = useState({ strategy: 'FedAvg', lr: 0.03, epochs: 4, batchSize: 24 });

  const [nodeFilter, setNodeFilter] = useState('all');
  const [nodeSearch, setNodeSearch] = useState('');
  const [selectedNode, setSelectedNode] = useState(null);

  const [supabaseStatus, setSupabaseStatus] = useState({ ok: true, tablesReady: false, latency: 24, checking: true });
  const [backendStatus, setBackendStatus] = useState({ online: false });
  const [showSqlModal, setShowSqlModal] = useState(false);
  const [copySuccess, setCopySuccess] = useState(false);

  const [logs, setLogs] = useState([]);
  const logContainerRef = useRef(null);

  useEffect(() => {
    try {
      const sessionStr = localStorage.getItem('healthfednet_user');
      if (sessionStr) {
        const parsed = JSON.parse(sessionStr);
        if (parsed.name) setUser(parsed);
      }
    } catch {}
  }, []);

  const syncFromFlState = (st) => {
    if (!st) return;
    if (st.round !== undefined) setRound(st.round);
    if (st.isPaused !== undefined) setIsPaused(st.isPaused);
    if (st.isStopped !== undefined) setIsStopped(st.isStopped);
    if (st.accuracyHistory) setAccuracyHistory(st.accuracyHistory);
    if (st.lossHistory) setLossHistory(st.lossHistory);
    if (st.epsilon !== undefined) setEpsilon(st.epsilon);
    if (st.maxEpsilon !== undefined) setMaxEpsilon(st.maxEpsilon);
    if (st.totalRecords !== undefined) setTotalRecords(st.totalRecords);
    if (st.config) setRuntimeConfig(st.config);
    if (st.nodes) setNodes(st.nodes);
    if (Array.isArray(st.auditLogs)) {
      setLogs(
        st.auditLogs.map((l) => ({
          id: l.id || Math.random(),
          time: l.time || fmtTime(),
          lvl: l.lvl || 'INFO',
          msg: l.msg,
          hash: l.entry_hash ? String(l.entry_hash).slice(0, 8) : 'live',
        }))
      );
    }
  };

  useEffect(() => {
    let mounted = true;
    checkSupabaseHealth().then((res) => {
      if (mounted) setSupabaseStatus({ ...res, checking: false });
    });
    checkBackendHealth().then((res) => {
      if (mounted) setBackendStatus(res);
    });
    callBackendApi('/state').then((st) => {
      if (mounted && st) syncFromFlState(st);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const handleLogout = () => {
    try {
      localStorage.removeItem('healthfednet_user');
      document.cookie = 'hfn_role=; path=/; max-age=0';
    } catch {}
    router.push('/login');
  };

  const addLog = (lvl, msg) => {
    const entryId = Date.now() + Math.random();
    setLogs((prev) => [...prev.slice(-49), { id: entryId, time: fmtTime(), lvl, msg, hash: 'pending' }]);
    appendAuditLog(lvl, msg)
      .then((res) => {
        if (res?.entryHash) {
          setLogs((prev) => prev.map((l) => (l.id === entryId ? { ...l, hash: res.entryHash.slice(0, 8) } : l)));
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    if (logContainerRef.current) {
      logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
    }
  }, [logs]);

  const togglePause = async () => {
    if (isPaused) {
      const st = await callBackendApi('/training/resume', 'POST');
      if (st) syncFromFlState(st);
      setIsPaused(false);
    } else {
      const st = await callBackendApi('/training/pause', 'POST');
      if (st) syncFromFlState(st);
      setIsPaused(true);
    }
  };

  const handleNextRound = async () => {
    if (isStopped) return;
    const liveState = await callBackendApi('/training/next-round', 'POST');
    if (liveState?.round !== undefined) {
      syncFromFlState(liveState);
      const lastAcc = liveState.accuracyHistory?.[liveState.accuracyHistory.length - 1] ?? 0;
      const lastLoss = liveState.lossHistory?.[liveState.lossHistory.length - 1] ?? 0;
      recordFederationRound({
        round: liveState.round,
        acc: lastAcc,
        loss: lastLoss,
        epsilon: liveState.epsilon,
        strategy: liveState.config?.strategy || runtimeConfig.strategy,
        nodesCount: (liveState.nodes || []).length,
      });
    }
  };

  const handleRunBatch = async (count = 5) => {
    const res = await fetch('/api/fl/training', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'run-batch', count }),
    });
    if (res.ok) {
      const st = await res.json();
      syncFromFlState(st);
    }
  };

  const handleResetTraining = async () => {
    const st = await callBackendApi('/training/reset', 'POST');
    if (st) syncFromFlState(st);
  };

  const handlePredictCardiac = async () => {
    setIsPredicting(true);
    try {
      const res = await callBackendApi('/predict', 'POST', { features: cardiacFeatures });
      if (res?.cadProbabilityPct !== undefined) setScreenerResult(res);
    } finally {
      setIsPredicting(false);
    }
  };

  const handleStop = async () => {
    const st = await callBackendApi('/training/stop', 'POST');
    if (st) syncFromFlState(st);
    setIsStopped(true);
    setIsPaused(false);
  };

  const handleExport = () => {
    const report = {
      project: 'HealthFedNet India — Live Consortium Telemetry',
      governance: 'ICMR & National Health Authority (ABDM)',
      compliance: 'DPDP Act 2023 & Ayushman Bharat Digital Mission',
      timestamp: new Date().toISOString(),
      round,
      strategy: runtimeConfig.strategy,
      accuracy: accuracyHistory,
      loss: lossHistory,
      epsilon: `${epsilon} / ${maxEpsilon}`,
      nodes: nodes.map((n) => ({ name: n.name, location: n.location, acc: n.acc, state: n.state, samples: n.samples })),
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = Object.assign(document.createElement('a'), { href: url, download: `healthfednet-report-round${round}.json` });
    a.click();
    URL.revokeObjectURL(url);
    addLog('OK', `Report exported: healthfednet-report-round${round}.json`);
  };

  const handleDownloadModel = async () => {
    const liveCkpt = await callBackendApi('/checkpoint');
    const checkpoint = liveCkpt || {
      consortium: 'HealthFedNet India · ICMR Cardiac Consortium',
      model_type: 'CardiacNet-India-HFR-Federated',
      aggregation_round: round,
      consensus_accuracy: curAcc,
      training_loss: curLoss,
      privacy_epsilon: epsilon,
      export_date: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(checkpoint, null, 2)], { type: 'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    const a = Object.assign(document.createElement('a'), { href: url, download: `healthfednet_round_${round}_checkpoint.pt` });
    a.click();
    URL.revokeObjectURL(url);
    addLog('OK', `Model checkpoint downloaded: healthfednet_round_${round}_checkpoint.pt`);
  };

  const handleToggleNodeQuarantine = async (nodeId) => {
    await callBackendApi(`/nodes/${nodeId}/quarantine`, 'POST');
    setNodes((prev) => {
      const updated = prev.map((n) => {
        if (n.id === nodeId) {
          const nextState = n.state === 'quarantined' ? 'done' : 'quarantined';
          addLog(
            nextState === 'quarantined' ? 'WARN' : 'OK',
            `${n.name}: ${nextState === 'quarantined' ? 'Quarantined and excluded from FedAvg pool' : 'Restored to active gradient pool'}`
          );
          return { ...n, state: nextState };
        }
        return n;
      });
      saveHospitalNodes(updated);
      return updated;
    });
    if (selectedNode && selectedNode.id === nodeId) {
      setSelectedNode((prev) => ({ ...prev, state: prev.state === 'quarantined' ? 'done' : 'quarantined' }));
    }
  };

  const handleTriggerNodeRetrain = async () => {
    await handleNextRound();
  };

  const filteredNodes = useMemo(() => {
    return nodes.filter((n) => {
      const matchesFilter = nodeFilter === 'all' ? true : n.state === nodeFilter;
      const matchesSearch =
        nodeSearch === '' ||
        n.name.toLowerCase().includes(nodeSearch.toLowerCase()) ||
        (n.location && n.location.toLowerCase().includes(nodeSearch.toLowerCase()));
      return matchesFilter && matchesSearch;
    });
  }, [nodes, nodeFilter, nodeSearch]);

  const handleCopySql = () => {
    const sql = `-- HealthFedNet Supabase Schema
CREATE TABLE IF NOT EXISTS public.hospital_nodes (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    location TEXT NOT NULL,
    ip TEXT NOT NULL,
    samples INTEGER NOT NULL DEFAULT 10000,
    acc NUMERIC(4, 1) NOT NULL DEFAULT 94.0,
    state TEXT NOT NULL DEFAULT 'done',
    sigma NUMERIC(3, 1) NOT NULL DEFAULT 1.1,
    zk_proof TEXT NOT NULL DEFAULT 'Verified'
);
ALTER TABLE public.hospital_nodes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read hospital_nodes" ON public.hospital_nodes FOR SELECT USING (true);
CREATE POLICY "Public write hospital_nodes" ON public.hospital_nodes FOR ALL USING (true);`;
    navigator.clipboard.writeText(sql);
    setCopySuccess(true);
    setTimeout(() => setCopySuccess(false), 2500);
  };

  const chartW = 480;
  const chartH = 180;
  const accData = accuracyHistory.length ? accuracyHistory.slice(-11) : [0];
  const xStepAcc = chartW / Math.max(1, accData.length - 1);
  const accPoints = accData.map((v, i) => [
    accData.length === 1 ? 250 : 10 + i * xStepAcc,
    10 + chartH - (Math.max(0, Math.min(100, v)) / 100) * chartH,
  ]);
  const accPolyline = accPoints.map(([x, y]) => `${x},${y}`).join(' ');
  const accAreaPath =
    accPoints.length > 1
      ? `M${accPoints[0][0]},200 ${accPoints.map(([x, y]) => `L${x},${y}`).join(' ')} L${accPoints[accPoints.length - 1][0]},200 Z`
      : '';

  const lossData = lossHistory.length ? lossHistory.slice(-11) : [0];
  const maxLossScale = Math.max(0.8, ...lossData);
  const xStepLoss = chartW / Math.max(1, lossData.length - 1);
  const lossPoints = lossData.map((v, i) => [
    lossData.length === 1 ? 250 : 10 + i * xStepLoss,
    10 + chartH - (v / maxLossScale) * chartH,
  ]);
  const lossPolyline = lossPoints.map(([x, y]) => `${x},${y}`).join(' ');
  const lossAreaPath =
    lossPoints.length > 1
      ? `M${lossPoints[0][0]},200 ${lossPoints.map(([x, y]) => `L${x},${y}`).join(' ')} L${lossPoints[lossPoints.length - 1][0]},200 Z`
      : '';

  const circumference = 2 * Math.PI * 45;
  const gaugeFraction = Math.min(1, epsilon / Math.max(1, maxEpsilon));
  const gaugeOffset = circumference * (1 - gaugeFraction);

  const curAcc = accuracyHistory.length ? accuracyHistory[accuracyHistory.length - 1] : 0;
  const prevAcc = accuracyHistory.length > 1 ? accuracyHistory[accuracyHistory.length - 2] : curAcc;
  const accDelta = +(curAcc - prevAcc).toFixed(1);
  const curLoss = lossHistory.length ? lossHistory[lossHistory.length - 1] : 0;
  const prevLoss = lossHistory.length > 1 ? lossHistory[lossHistory.length - 2] : curLoss;
  const lossDelta = +(prevLoss - curLoss).toFixed(3);
  const isOrg = user.role === 'organization' || user.role === 'admin' || user.canAccessParameters === true;

  const navSections = [
    {
      label: 'Management',
      items: [
        ...(isOrg
          ? [{ id: 'nav-admin', href: '/admin', label: 'Admin Dashboard', badge: 'Org', icon: <UserCheck className="h-4 w-4" /> }]
          : []),
        { id: 'nav-dashboard', href: '/dashboard', label: 'Live Monitor', active: true, icon: <LayoutGrid className="h-4 w-4" /> },
        {
          id: 'nav-analytics',
          href: '/analytics',
          label: 'Clinical Analytics',
          badge: isOrg ? 'India' : 'Clinical',
          badgeClass: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400',
          icon: <TrendingUp className="h-4 w-4" />,
        },
      ],
    },
    {
      label: 'Consortium',
      items: [
        { id: 'nav-training', href: '#training-card', label: 'Training Rounds', badge: round, icon: <Activity className="h-4 w-4" /> },
        { id: 'nav-nodes', href: '#nodes-card', label: 'Node Status', badge: nodes.length, icon: <Network className="h-4 w-4" /> },
      ],
    },
    {
      label: 'Security & Audit',
      items: [
        { id: 'nav-privacy', href: '#privacy-card', label: 'Privacy Audit', icon: <Shield className="h-4 w-4" /> },
        { id: 'nav-logs', href: '#log-card', label: 'Audit Logs', icon: <FileText className="h-4 w-4" /> },
      ],
    },
  ];

  const topbarActions = (
    <>
      <Badge variant={isStopped ? 'danger' : isPaused ? 'warning' : 'success'} id="system-status">
        <span className={`h-1.5 w-1.5 rounded-full ${isStopped ? 'bg-red-500' : isPaused ? 'bg-amber-500' : 'bg-emerald-500 animate-pulse'}`} />
        <span id="status-text">
          {isStopped ? `Stopped at R${round}` : isPaused ? `Paused — R${round}/${totalRounds}` : `Training — R${round}/${totalRounds}`}
        </span>
      </Badge>

      {isOrg ? (
        <>
          <Button variant="outline" size="sm" onClick={handleDownloadModel}>
            <Download className="h-3.5 w-3.5" />
            Checkpoint (.pt)
          </Button>
          <Link href="/admin" className={buttonVariants({ variant: 'secondary', size: 'sm' })}>
            Admin Console
          </Link>
        </>
      ) : (
        <Link href="/analytics" className={buttonVariants({ variant: 'secondary', size: 'sm' })}>
          Clinical Analytics
        </Link>
      )}

      <Button variant="default" size="sm" onClick={handleExport}>
        <Download className="h-3.5 w-3.5" />
        {isOrg ? 'Export JSON' : 'Clinical Report'}
      </Button>
    </>
  );

  return (
    <AppShell
      pageTitle="HealthFedNet India — Live Consortium Monitor"
      navSections={navSections}
      user={user}
      onLogout={handleLogout}
      topbarActions={topbarActions}
    >
      {/* Supabase Connectivity Banner */}
      <Card className="py-3">
        <CardContent className="flex flex-wrap items-center justify-between gap-3 py-0">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <Badge variant={supabaseStatus.ok && supabaseStatus.tablesReady ? 'success' : 'warning'}>
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  supabaseStatus.ok && supabaseStatus.tablesReady ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
              />
              {supabaseStatus.checking
                ? 'Checking Supabase...'
                : !supabaseStatus.ok
                ? 'Supabase Offline · Local Mode'
                : supabaseStatus.tablesReady
                ? 'Supabase Cloud Live'
                : 'Auth Connected · Tables Pending SQL'}
            </Badge>
            <Badge variant={backendStatus.online ? 'success' : 'warning'}>
              {backendStatus.online
                ? `${backendStatus.engine === 'python-fastapi-uci-fl' ? 'Python FastAPI · India HFR' : 'Live Indian HFR Engine'} (R${round})`
                : 'Connecting FL Engine...'}
            </Badge>
            <span className="text-muted-foreground">
              Project: <strong className="text-foreground font-mono">{SUPABASE_PROJECT_REF}</strong> · Latency:{' '}
              <strong className="text-foreground font-mono">{supabaseStatus.latency}ms</strong> · Strategy:{' '}
              <strong className="text-foreground">{runtimeConfig.strategy}</strong>
            </span>
          </div>

          {isOrg && (
            <Button variant="outline" size="xs" onClick={() => setShowSqlModal(true)}>
              <Database className="h-3.5 w-3.5" />
              Supabase Schema Inspector
            </Button>
          )}
        </CardContent>
      </Card>

      {/* Role Parameter Access Banner */}
      <Card className="py-4">
        <CardContent className="flex flex-wrap items-center justify-between gap-3 py-0">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border bg-muted text-foreground">
              {isOrg ? <Building2 className="h-4 w-4" /> : <Stethoscope className="h-4 w-4" />}
            </div>
            <div>
              <div className="text-sm font-semibold">
                {isOrg ? 'Organization Account: Full Parameter Access' : 'Doctor Account: Clinical Diagnostic View'}
              </div>
              <div className="text-xs text-muted-foreground">
                {isOrg
                  ? 'Full permissions to inspect CKKS encrypted tensors, calibrate DP noise σ, and modify consortium hyperparameters.'
                  : 'Viewing live clinical diagnostic accuracy. Consortium hyperparameters are strictly governed by Organization authority.'}
              </div>
            </div>
          </div>

          {isOrg ? (
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="font-mono">
                LR: {runtimeConfig.lr} · CKKS: 8192 · σ: 1.1
              </Badge>
              <Link href="/admin" className={buttonVariants({ variant: 'default', size: 'xs' })}>
                Tune Parameters →
              </Link>
            </div>
          ) : (
            <Badge variant="success">
              <Lock className="h-3 w-3" />
              Parameter Tuning Reserved for Organizations
            </Badge>
          )}
        </CardContent>
      </Card>

      {/* Role Access & Usage Guide Diagram */}
      <Card className="overflow-hidden">
        <CardHeader className="flex flex-col gap-2 border-b sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-sm font-semibold">
              {isOrg ? 'Organization Role, Governance & Modification Guide' : 'Doctor Role, Diagnostic Access & Restriction Guide'}
            </CardTitle>
            <CardDescription className="text-xs">
              {isOrg
                ? 'Permitted routes, consortium tuning workflows, and read/write governance authority for Healthcare Organizations.'
                : 'Permitted clinical diagnostic workflows, route boundaries, and restricted governance actions for Doctors.'}
            </CardDescription>
          </div>
          <Badge variant={isOrg ? 'info' : 'success'}>
            {isOrg ? 'Organization Scope' : 'Doctor Scope'}
          </Badge>
        </CardHeader>
        <CardContent className="p-4 sm:p-5">
          <div className="overflow-hidden rounded-xl border bg-black">
            <img
              src={isOrg ? '/guide-organization.svg' : '/guide-doctor.svg'}
              alt={isOrg ? 'Healthcare Organization role, route access, and modify permissions guide' : 'Doctor role, route access, and clinical permissions guide'}
              className="h-auto w-full object-contain"
            />
          </div>
        </CardContent>
      </Card>

      {/* KPI Row */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-label="Key performance indicators">
        <StatTile
          id="kpi-accuracy"
          valueId="kpi-acc-val"
          label="Held-Out Accuracy"
          value={`${curAcc}%`}
          delta={round === 0 ? 'Round 0 baseline (untrained)' : `${accDelta >= 0 ? '↑ +' : '↓ '}${accDelta}% vs prev round`}
          deltaTone={accDelta >= 0 ? 'up' : 'down'}
          icon={<TrendingUp className="h-4 w-4" />}
        />
        <StatTile
          id="kpi-loss"
          valueId="kpi-loss-val"
          label="Cross-Entropy Loss"
          value={curLoss}
          delta={round === 0 ? 'Evaluated on 184 test patients' : `${lossDelta >= 0 ? '↓ ' : '↑ '}${Math.abs(lossDelta)} change`}
          deltaTone="down"
          icon={<Activity className="h-4 w-4" />}
        />
        <StatTile
          id="kpi-nodes"
          valueId="kpi-nodes-val"
          label="ABDM HFR Centers"
          value={nodes.length}
          delta={`${totalRecords} cardiac records · ${nodes.filter((n) => n.state !== 'quarantined').length} active`}
          deltaTone="flat"
          icon={<Network className="h-4 w-4" />}
        />
        <StatTile
          id="kpi-privacy"
          valueId="kpi-priv-val"
          label="Privacy Budget"
          value={`${epsilon.toFixed(1)}ε`}
          delta={`${Math.round((1 - epsilon / Math.max(1, maxEpsilon)) * 100)}% budget remaining`}
          deltaTone="up"
          icon={<Shield className="h-4 w-4" />}
        />
      </section>

      {/* Main Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3" id="dash-main-grid">
        {/* Accuracy Chart */}
        <Card id="accuracy-card" className="lg:col-span-2">
          <CardHeader className="border-b">
            <div className="flex items-center justify-between gap-2">
              <CardTitle>Global Model Accuracy</CardTitle>
              <Badge variant="outline">Per Round</Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="h-48 w-full">
              <svg className="h-full w-full" viewBox="0 0 500 200" preserveAspectRatio="none">
                <defs>
                  <linearGradient id="bw-acc-area" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10b981" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
                  </linearGradient>
                </defs>
                {[0, 50, 100, 150, 200].map((y) => (
                  <line key={y} x1="0" y1={y} x2="500" y2={y} stroke="currentColor" strokeOpacity="0.08" />
                ))}
                <path d={accAreaPath} fill="url(#bw-acc-area)" />
                <polyline points={accPolyline} fill="none" stroke="#10b981" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                {accPoints.map(([x, y], i) => (
                  <circle key={i} cx={x} cy={y} r="4" fill="#ffffff" stroke="#10b981" strokeWidth="2" />
                ))}
              </svg>
            </div>
            <div className="flex justify-between font-mono text-[10px] text-muted-foreground" aria-hidden="true">
              {accData.map((_, i) => (
                <span key={i}>R{round - (accData.length - 1) + i}</span>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Training Control */}
        <Card id="training-card">
          <CardHeader className="border-b">
            <div className="flex items-center justify-between gap-2">
              <CardTitle>Training Control</CardTitle>
              <Badge variant={isStopped ? 'danger' : isPaused ? 'warning' : 'success'}>
                {isStopped ? '■ Stopped' : isPaused ? '⏸ Paused' : '● Active'}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-3xl font-bold">{round}</span>
              <span className="text-xs text-muted-foreground">of {totalRounds} rounds</span>
            </div>

            <Progress value={(round / totalRounds) * 100} />

            <div className="grid grid-cols-3 gap-2 rounded-lg border bg-muted/20 p-3 text-xs">
              <div>
                <div className="text-muted-foreground text-[11px]">Clients</div>
                <div className="font-mono font-semibold">{nodes.filter((n) => n.state !== 'quarantined').length} / {nodes.length}</div>
              </div>
              <div>
                <div className="text-muted-foreground text-[11px]">Strategy</div>
                <div className="font-semibold">{runtimeConfig.strategy}</div>
              </div>
              <div>
                <div className="text-muted-foreground text-[11px]">LR</div>
                <div className="font-mono font-semibold">{runtimeConfig.lr}</div>
              </div>
              <div>
                <div className="text-muted-foreground text-[11px]">Epochs</div>
                <div className="font-mono font-semibold">{runtimeConfig.epochs}</div>
              </div>
              <div>
                <div className="text-muted-foreground text-[11px]">Batch</div>
                <div className="font-mono font-semibold">{runtimeConfig.batchSize}</div>
              </div>
              <div>
                <div className="text-muted-foreground text-[11px]">Test Set</div>
                <div className="font-mono font-semibold">184 pts</div>
              </div>
            </div>

            {isOrg ? (
              <div className="space-y-2">
                <div className="grid grid-cols-3 gap-2">
                  <Button variant="default" size="sm" onClick={handleNextRound}>
                    <SkipForward className="h-3.5 w-3.5" />
                    +1 Round
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => handleRunBatch(5)}>
                    <Play className="h-3.5 w-3.5" />
                    +5 Rounds
                  </Button>
                  <Button variant="secondary" size="sm" onClick={togglePause}>
                    {isPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                    {isPaused ? 'Resume' : 'Pause'}
                  </Button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Button variant="outline" size="xs" onClick={handleResetTraining}>
                    Reset to Round 0
                  </Button>
                  <Button variant="danger" size="xs" onClick={handleStop}>
                    <Square className="h-3 w-3" />
                    Stop
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5 rounded-lg border bg-muted/20 p-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold">Live Cardiac CAD Screener</span>
                  <Badge variant="success">Doctor Inference</Badge>
                </div>
                <div className="flex gap-1.5">
                  <Button
                    variant="outline"
                    size="xs"
                    onClick={() => {
                      setCardiacFeatures([...SAMPLE_CARDIAC_PATIENTS.lowRisk.values]);
                      setScreenerResult(null);
                    }}
                  >
                    Low-Risk Profile
                  </Button>
                  <Button
                    variant="outline"
                    size="xs"
                    onClick={() => {
                      setCardiacFeatures([...SAMPLE_CARDIAC_PATIENTS.elevatedRisk.values]);
                      setScreenerResult(null);
                    }}
                  >
                    Elevated-Risk Profile
                  </Button>
                </div>
                <div className="grid grid-cols-3 gap-1.5 text-[10px]">
                  {[
                    { idx: 0, label: 'Age' },
                    { idx: 3, label: 'BP' },
                    { idx: 4, label: 'Chol' },
                    { idx: 7, label: 'MaxHR' },
                    { idx: 9, label: 'Oldpk' },
                    { idx: 11, label: 'Vessels' },
                  ].map((f) => (
                    <label key={f.idx} className="space-y-0.5">
                      <span className="text-muted-foreground">{f.label}</span>
                      <Input
                        type="number"
                        step="0.1"
                        className="h-7 px-1.5 font-mono text-[11px]"
                        value={cardiacFeatures[f.idx]}
                        onChange={(e) => {
                          const next = [...cardiacFeatures];
                          next[f.idx] = parseFloat(e.target.value) || 0;
                          setCardiacFeatures(next);
                        }}
                      />
                    </label>
                  ))}
                </div>
                <Button variant="default" size="sm" className="w-full" onClick={handlePredictCardiac} disabled={isPredicting}>
                  {isPredicting ? 'Evaluating Model...' : `Run CAD Prediction (R${round})`}
                </Button>
                {screenerResult && (
                  <div className="rounded border bg-background px-2.5 py-2 text-xs">
                    <div className="flex items-center justify-between font-semibold">
                      <span>{screenerResult.prediction}</span>
                      <span className="font-mono text-emerald-600 dark:text-emerald-400">
                        {screenerResult.cadProbabilityPct}% CAD
                      </span>
                    </div>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Hospital Node Fleet */}
        <Card id="nodes-card" className="lg:col-span-2">
          <CardHeader className="border-b">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CardTitle>Hospital Node Fleet</CardTitle>
                <Badge variant="success">{nodes.filter((n) => n.state !== 'quarantined').length} Active</Badge>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {['all', 'training', 'done', 'waiting'].map((f) => (
                  <Button
                    key={f}
                    variant={nodeFilter === f ? 'default' : 'outline'}
                    size="xs"
                    onClick={() => setNodeFilter(f)}
                  >
                    {f.charAt(0).toUpperCase() + f.slice(1)}
                  </Button>
                ))}
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <Input
              value={nodeSearch}
              onChange={(e) => setNodeSearch(e.target.value)}
              placeholder="Search by hospital name or city..."
            />

            <ScrollArea className="h-72 pr-2">
              <div className="space-y-2" role="list">
                {filteredNodes.length === 0 ? (
                  <div className="rounded-lg border border-dashed p-6 text-center text-xs text-muted-foreground">
                    No hospital nodes matching &ldquo;{nodeSearch}&rdquo;.
                  </div>
                ) : (
                  filteredNodes.map((node) => (
                    <div
                      key={node.id}
                      role="listitem"
                      onClick={() => setSelectedNode(node)}
                      className="flex items-center justify-between gap-3 rounded-lg border bg-muted/20 px-3.5 py-2.5 transition-colors hover:bg-muted/50 cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`h-2 w-2 shrink-0 rounded-full ${
                            node.state === 'quarantined'
                              ? 'bg-red-500'
                              : node.state === 'training'
                              ? 'bg-sky-500 animate-pulse'
                              : node.state === 'done'
                              ? 'bg-emerald-500'
                              : 'bg-amber-500'
                          }`}
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 truncate text-xs font-semibold">
                            {node.name}
                            {node.hfrId && (
                              <span className="rounded border bg-background px-1.5 py-0.5 font-mono text-[10px] font-normal text-muted-foreground">
                                {node.hfrId}
                              </span>
                            )}
                            <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
                          </div>
                          <div className="text-[11px] text-muted-foreground">
                            {node.region || 'India'} · {Number(node.samples).toLocaleString()} cardiac patients ({node.cadCount || 0} CAD)
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5 shrink-0">
                        <span className="font-mono text-xs font-semibold">{Number(node.acc).toFixed(1)}%</span>
                        <Badge
                          variant={
                            node.state === 'quarantined'
                              ? 'danger'
                              : node.state === 'training'
                              ? 'info'
                              : node.state === 'done'
                              ? 'success'
                              : 'warning'
                          }
                        >
                          {node.state}
                        </Badge>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>

        {/* Privacy Budget */}
        <Card id="privacy-card">
          <CardHeader className="border-b">
            <div className="flex items-center justify-between gap-2">
              <CardTitle>Privacy Budget (DPDP Act 2023)</CardTitle>
              <Badge variant="outline" className="font-mono">
                ε = {epsilon.toFixed(1)} / {maxEpsilon}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex justify-center">
              <div className="relative h-28 w-28">
                <svg className="h-full w-full -rotate-90" viewBox="0 0 100 100">
                  <circle cx="50" cy="50" r="45" fill="none" stroke="currentColor" strokeOpacity="0.1" strokeWidth="8" />
                  <circle
                    cx="50"
                    cy="50"
                    r="45"
                    fill="none"
                    stroke="#10b981"
                    strokeWidth="8"
                    strokeLinecap="round"
                    style={{ strokeDasharray: circumference, strokeDashoffset: gaugeOffset, transition: 'stroke-dashoffset 0.8s ease' }}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-mono text-lg font-bold">{epsilon.toFixed(1)}</span>
                  <span className="text-[10px] text-muted-foreground">of {maxEpsilon}ε</span>
                </div>
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <div className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">ε consumed</span>
                  <span className="font-mono font-semibold">{epsilon.toFixed(1)} / {maxEpsilon}.0</span>
                </div>
                <Progress value={gaugeFraction * 100} />
              </div>
              <div className="flex justify-between border-t pt-2">
                <span className="text-muted-foreground">δ (fixed)</span>
                <span className="font-mono font-semibold">1e-5</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Noise multiplier σ</span>
                <span className="font-mono font-semibold">1.1</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Gradient clip C</span>
                <span className="font-mono font-semibold">1.0</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Loss Chart */}
        <Card id="loss-card">
          <CardHeader className="border-b">
            <div className="flex items-center justify-between gap-2">
              <CardTitle>Training Loss</CardTitle>
              <Badge variant="outline">Per Round</Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="h-44 w-full">
              <svg className="h-full w-full" viewBox="0 0 500 200" preserveAspectRatio="none">
                <defs>
                  <linearGradient id="bw-loss-area" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#0ea5e9" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0" />
                  </linearGradient>
                </defs>
                {[0, 50, 100, 150, 200].map((y) => (
                  <line key={y} x1="0" y1={y} x2="500" y2={y} stroke="currentColor" strokeOpacity="0.08" />
                ))}
                <path d={lossAreaPath} fill="url(#bw-loss-area)" />
                <polyline points={lossPolyline} fill="none" stroke="#0ea5e9" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <div className="flex justify-between font-mono text-[10px] text-muted-foreground" aria-hidden="true">
              {lossData.map((_, i) => (
                <span key={i}>R{round - (lossData.length - 1) + i}</span>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Live Training Log */}
        <Card id="log-card" className="lg:col-span-2">
          <CardHeader className="border-b">
            <div className="flex items-center justify-between gap-2">
              <CardTitle>Live Training Log</CardTitle>
              <Badge variant="success">● Streaming</Badge>
            </div>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-52 rounded-lg border bg-muted/30 p-3">
              <div ref={logContainerRef} className="space-y-1.5 font-mono text-xs" role="log">
                {logs.map((item) => (
                  <div key={item.id} className="flex items-start gap-2">
                    <span className="shrink-0 text-muted-foreground">{item.time}</span>
                    <span
                      className={`shrink-0 font-semibold ${
                        item.lvl === 'OK'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : item.lvl === 'WARN'
                          ? 'text-amber-600 dark:text-amber-400'
                          : item.lvl === 'ERROR'
                          ? 'text-red-600 dark:text-red-400'
                          : 'text-sky-600 dark:text-sky-400'
                      }`}
                    >
                      [{item.lvl}]
                    </span>
                    <span>{item.msg}</span>
                    {item.hash && item.hash !== 'pending' && (
                      <span className="ml-auto shrink-0 text-[10px] text-muted-foreground">#{item.hash}</span>
                    )}
                  </div>
                ))}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      </div>

      {/* Node Inspector Modal */}
      <Modal
        open={!!selectedNode}
        onClose={() => setSelectedNode(null)}
        title={selectedNode?.name}
        subtitle={selectedNode?.location || 'Cardiac Center Node'}
        footer={
          selectedNode && (
            isOrg ? (
              <>
                <Button variant="outline" size="sm" onClick={handleTriggerNodeRetrain}>
                  Run Consortium Round
                </Button>
                <Button
                  variant={selectedNode.state === 'quarantined' ? 'success' : 'danger'}
                  size="sm"
                  onClick={() => handleToggleNodeQuarantine(selectedNode.id)}
                >
                  {selectedNode.state === 'quarantined' ? 'Restore to Gradient Pool' : 'Quarantine Node'}
                </Button>
              </>
            ) : (
              <Button variant="outline" size="sm" onClick={() => setSelectedNode(null)}>
                Close Clinical Summary
              </Button>
            )
          )
        }
      >
        {selectedNode && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-lg border bg-muted/30 p-3">
                <div className="text-[11px] text-muted-foreground">Local Accuracy</div>
                <div className="mt-1 font-mono text-lg font-bold">{selectedNode.acc}%</div>
              </div>
              <div className="rounded-lg border bg-muted/30 p-3">
                <div className="text-[11px] text-muted-foreground">Patient Cohort</div>
                <div className="mt-1 font-mono text-lg font-bold">{Number(selectedNode.samples).toLocaleString()}</div>
              </div>
              <div className="rounded-lg border bg-muted/30 p-3">
                <div className="text-[11px] text-muted-foreground">Privacy Noise (σ)</div>
                <div className="mt-1 font-mono text-lg font-bold text-emerald-600 dark:text-emerald-400">
                  {selectedNode.sigma || 1.1}
                </div>
              </div>
            </div>

            <div className="space-y-1.5 text-xs">
              <p>
                <strong>HFR Facility ID:</strong> <code className="font-mono">{selectedNode.hfrId || 'IN-HFR-VERIFIED'}</code>
              </p>
              <p>
                <strong>NKN IP:</strong> <code className="font-mono">{selectedNode.ip || '10.14.2.11'}</code>
              </p>
              <p>
                <strong>Homomorphic Encryption:</strong> TenSEAL CKKS 2048-bit (polynomial modulus degree 8192)
              </p>
              <p>
                <strong>Data Standard:</strong> HL7 FHIR R4 (SNOMED-CT/LOINC · Zero Aadhaar/Patient PII)
              </p>
              <p>
                <strong>Status:</strong>{' '}
                <Badge variant={selectedNode.state === 'quarantined' ? 'danger' : 'success'}>
                  {selectedNode.state}
                </Badge>
              </p>
            </div>
          </div>
        )}
      </Modal>

      {/* Supabase SQL Modal */}
      <Modal
        open={showSqlModal}
        onClose={() => setShowSqlModal(false)}
        title="Supabase Database Connection & Schema"
        subtitle={
          <span>
            Cloud URL: <code className="font-mono">{SUPABASE_URL}</code>
          </span>
        }
        footer={
          <Button variant="default" size="sm" onClick={() => setShowSqlModal(false)}>
            Done
          </Button>
        }
      >
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold">SQL Migration Script (supabase_schema.sql)</span>
            <Button variant="outline" size="xs" onClick={handleCopySql}>
              {copySuccess ? '✓ Copied SQL!' : 'Copy Migration SQL'}
            </Button>
          </div>
          <pre className="overflow-x-auto rounded-lg border bg-muted/40 p-4 font-mono text-[11px] leading-relaxed">
{`-- HealthFedNet Production Schema
CREATE TABLE IF NOT EXISTS public.hospital_nodes (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    location TEXT NOT NULL,
    ip TEXT NOT NULL,
    samples INTEGER NOT NULL DEFAULT 10000,
    acc NUMERIC(4, 1) NOT NULL DEFAULT 94.0,
    state TEXT NOT NULL DEFAULT 'done',
    sigma NUMERIC(3, 1) NOT NULL DEFAULT 1.1,
    zk_proof TEXT NOT NULL DEFAULT 'Verified'
);`}
          </pre>
        </div>
      </Modal>
    </AppShell>
  );
}
