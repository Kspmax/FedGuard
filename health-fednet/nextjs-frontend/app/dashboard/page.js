'use client';

import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Activity,
  AlertCircle,
  Building2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Database,
  Download,
  FileText,
  LayoutGrid,
  Lock,
  Network,
  Pause,
  Play,
  Radio,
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
import { SAMPLE_CARDIAC_PATIENTS, UCI_CARDIAC_FEATURES } from '../../lib/fhir';
import { useLiveSync } from '@/lib/useLiveSync';
import { LiveSyncBadge } from '@/components/LiveSyncBadge';
import { AppShell } from '@/components/ui/AppShell';
import { HowToRunButton } from '@/components/HowToRunModal';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card';
import { StatTile } from '@/components/ui/StatTile';
import { Badge } from '@/components/ui/Badge';
import { Button, buttonVariants } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Progress } from '@/components/ui/Progress';
import { ScrollArea } from '@/components/ui/ScrollArea';
import { Modal } from '@/components/ui/Modal';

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
  const [totalTestRecords, setTotalTestRecords] = useState(185);
  const [runtimeConfig, setRuntimeConfig] = useState({ strategy: 'FedAvg', lr: 0.015, epochs: 3, batchSize: 24 });

  const [nodeFilter, setNodeFilter] = useState('all');
  const [nodeSearch, setNodeSearch] = useState('');
  const [selectedNode, setSelectedNode] = useState(null);
  const [hoveredAccIdx, setHoveredAccIdx] = useState(null);
  const [hoveredLossIdx, setHoveredLossIdx] = useState(null);
  const [logFilter, setLogFilter] = useState('all');
  const [controlTab, setControlTab] = useState('controls');
  const [autoSync, setAutoSync] = useState(true);
  const [autoTrain, setAutoTrain] = useState(false);
  const [isStepping, setIsStepping] = useState(false);
  const [showAllBiomarkers, setShowAllBiomarkers] = useState(false);
  const [actionError, setActionError] = useState(null);

  const [supabaseStatus, setSupabaseStatus] = useState({ ok: true, tablesReady: false, latency: null, checking: true });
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

  const syncFromFlState = useCallback((st) => {
    if (!st) return;
    if (st.round !== undefined) setRound(st.round);
    if (st.isPaused !== undefined) setIsPaused(st.isPaused);
    if (st.isStopped !== undefined) setIsStopped(st.isStopped);
    if (st.accuracyHistory) setAccuracyHistory(st.accuracyHistory);
    if (st.lossHistory) setLossHistory(st.lossHistory);
    if (st.epsilon !== undefined) setEpsilon(st.epsilon);
    if (st.maxEpsilon !== undefined) setMaxEpsilon(st.maxEpsilon);
    if (st.totalRecords !== undefined) setTotalRecords(st.totalRecords);
    if (st.totalTest !== undefined) setTotalTestRecords(st.totalTest);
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
  }, []);

  const fetchDashboardTelemetry = useCallback(async () => {
    const st = await callBackendApi('/state');
    if (!st) throw new Error('Unable to reach federated engine');
    syncFromFlState(st);
  }, [syncFromFlState]);

  const liveSync = useLiveSync(fetchDashboardTelemetry, {
    intervalMs: autoSync ? 4000 : 0,
    enabled: true,
  });

  useEffect(() => {
    let mounted = true;
    checkSupabaseHealth().then((res) => {
      if (mounted) setSupabaseStatus({ ...res, checking: false });
    });
    checkBackendHealth().then((res) => {
      if (mounted) setBackendStatus(res);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const handleLogout = async () => {
    setAutoTrain(false);
    try {
      await fetch('/api/auth/session', { method: 'DELETE' });
      localStorage.removeItem('healthfednet_user');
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

  const sendTrainingCommand = useCallback(
    async (action, extraBody = {}) => {
      if (isStepping) return null;
      setIsStepping(true);
      setActionError(null);
      try {
        const res = await fetch('/api/fl/training', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action, ...extraBody }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          setAutoTrain(false);
          setActionError(
            res.status === 401 || res.status === 403
              ? 'Organization session required for training mutations. Sign in as Organization.'
              : data?.error || `Training action failed (${res.status}).`
          );
          return null;
        }
        syncFromFlState(data);
        if ((action === 'next-round' || action === 'run-batch') && data?.round !== undefined) {
          const lastAcc = data.accuracyHistory?.[data.accuracyHistory.length - 1] ?? 0;
          const lastLoss = data.lossHistory?.[data.lossHistory.length - 1] ?? 0;
          recordFederationRound({
            round: data.round,
            acc: lastAcc,
            loss: lastLoss,
            epsilon: data.epsilon,
            strategy: data.config?.strategy || runtimeConfig.strategy,
            nodesCount: (data.nodes || []).length,
          });
        }
        return data;
      } catch (err) {
        setAutoTrain(false);
        setActionError(err?.message || 'Network error calling federated engine.');
        return null;
      } finally {
        setIsStepping(false);
      }
    },
    [isStepping, syncFromFlState, runtimeConfig.strategy]
  );

  // Continuous live federated streaming loop for real-time operation
  useEffect(() => {
    if (!autoTrain) return;
    if (isStopped || isPaused || round >= totalRounds || epsilon >= maxEpsilon) {
      setAutoTrain(false);
      return;
    }
    const timer = window.setTimeout(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      sendTrainingCommand('next-round');
    }, 2400);
    return () => window.clearTimeout(timer);
  }, [autoTrain, isStopped, isPaused, round, totalRounds, epsilon, maxEpsilon, sendTrainingCommand]);

  const togglePause = async () => {
    if (isPaused) {
      await sendTrainingCommand('resume');
    } else {
      setAutoTrain(false);
      await sendTrainingCommand('pause');
    }
  };

  const handleNextRound = async () => {
    if (isStopped) return;
    await sendTrainingCommand('next-round');
  };

  const handleRunBatch = async (count = 5) => {
    await sendTrainingCommand('run-batch', { count });
  };

  const handleResetTraining = async () => {
    setAutoTrain(false);
    await sendTrainingCommand('reset');
  };

  const handlePredictCardiac = async () => {
    setIsPredicting(true);
    setActionError(null);
    try {
      const res = await callBackendApi('/predict', 'POST', { features: cardiacFeatures });
      if (res?.cadProbabilityPct !== undefined) setScreenerResult(res);
    } finally {
      setIsPredicting(false);
    }
  };

  const handleStop = async () => {
    setAutoTrain(false);
    await sendTrainingCommand('stop');
  };

  const handleExport = () => {
    const report = {
      project: 'FedGuard — Live Consortium Telemetry',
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
    const a = Object.assign(document.createElement('a'), { href: url, download: `fedguard-report-round${round}.json` });
    a.click();
    URL.revokeObjectURL(url);
    addLog('OK', `Report exported: fedguard-report-round${round}.json`);
  };

  const handleDownloadModel = async () => {
    const liveCkpt = await callBackendApi('/checkpoint');
    const checkpoint = liveCkpt || {
      consortium: 'FedGuard · ABDM HFR Cardiac Consortium',
      model_type: 'CardiacNet-India-HFR-Federated',
      aggregation_round: round,
      consensus_accuracy: curAcc,
      training_loss: curLoss,
      privacy_epsilon: epsilon,
      export_date: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(checkpoint, null, 2)], { type: 'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    const a = Object.assign(document.createElement('a'), { href: url, download: `fedguard_round_${round}_checkpoint.pt` });
    a.click();
    URL.revokeObjectURL(url);
    addLog('OK', `Model checkpoint downloaded: fedguard_round_${round}_checkpoint.pt`);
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
  const filteredLogs = useMemo(() => {
    if (logFilter === 'all') return logs;
    return logs.filter((l) => l.lvl === logFilter);
  }, [logs, logFilter]);

  const activeAccIdx = hoveredAccIdx !== null ? Math.min(accData.length - 1, Math.max(0, hoveredAccIdx)) : accData.length - 1;
  const activeAccRound = round - (accData.length - 1) + activeAccIdx;
  const activeLossIdx = hoveredLossIdx !== null ? Math.min(lossData.length - 1, Math.max(0, hoveredLossIdx)) : lossData.length - 1;
  const activeLossRound = round - (lossData.length - 1) + activeLossIdx;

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

  const dashboardTourSteps = useMemo(
    () => [
      {
        id: 'dash-training',
        targetId: 'training-card',
        badge: 'Step 1 · Run Training',
        title: 'Start, Pause, Stop, or Reset Training',
        description: isOrg
          ? 'Use FL Controls inside Training Control to execute +1 Round or +5 Rounds, pause aggregation, stop the session, or reset back to Round 0.'
          : 'Training Control displays round progress and FL execution controls. Organization access unlocks Start (+1 / +5), Pause, Stop, and Reset buttons.',
        highlights: ['+1 / +5 Rounds', 'Pause / Resume', 'Stop & Reset R0'],
        tip: !isOrg
          ? 'You are in Doctor Clinical View. Sign in via "Quick fill: Organization" to unlock Start, Pause, Stop, and Reset training controls.'
          : null,
        action: !isOrg
          ? { label: 'Sign In as Organization', href: '/login?role=organization' }
          : null,
        onEnter: () => {
          if (isOrg) setControlTab('controls');
        },
      },
      {
        id: 'dash-nodes',
        targetId: 'nodes-card',
        badge: 'Step 2 · Hospital Fleet',
        title: 'Monitor & Guard Hospital Nodes',
        description:
          'AIIMS Delhi, Apollo Chennai, Narayana Bengaluru, and Medanta Gurugram compute local updates on-premise. Click any row to inspect round metrics or quarantine a noisy node.',
        highlights: ['4 Indian HFR Centers', 'Local SGD Only', 'Byzantine Quarantine'],
      },
      {
        id: 'dash-accuracy',
        targetId: 'accuracy-card',
        badge: 'Step 3 · Convergence',
        title: 'Track Global Accuracy & Loss',
        description:
          'Hover across points on the chart to inspect held-out accuracy and AUROC after each federated aggregation round (currently Round ' +
          round +
          ' of ' +
          totalRounds +
          ').',
        highlights: ['185 Held-out Patients', 'Per-Round AUROC', 'Hover Crosshair'],
      },
      {
        id: 'dash-privacy',
        targetId: 'privacy-card',
        badge: 'Step 4 · DPDP Compliance',
        title: 'Monitor Differential Privacy Budget',
        description:
          'Subsampled Rényi DP accumulates privacy spend (ε) toward the 8.0ε ceiling. Stop rounds or adjust noise multiplier in Admin if ε nears its limit.',
        highlights: ['Rényi DP (ε, δ)', 'Ceiling: 8.0ε', 'Zero Raw Data Egress'],
      },
      {
        id: 'dash-logs',
        targetId: 'log-card',
        badge: 'Step 5 · Tamper Audit',
        title: 'Verify Hash-Chained Training Logs',
        description:
          'Every completed round and threshold event appends a SHA-256 hash-linked entry. Filter by OK, INFO, or WARN to verify run integrity.',
        highlights: ['SHA-256 Hash Chain', 'OK / INFO / WARN Filters'],
      },
      {
        id: 'dash-postrun-screener',
        targetId: 'training-card',
        badge: 'After the Run · Screen Patients',
        title: 'Run Live CAD Risk Prediction',
        description:
          'After your training run finishes, use Live Cardiac CAD Screener right here: load a sample cohort row (Normal #5 or CAD #3) or adjust clinical biomarkers and click Run CAD Prediction.',
        highlights: ['Normal #5 / CAD #3 Presets', '13 Biomarkers', 'Real Round ' + round + ' Weights'],
        postRun: true,
        onEnter: () => setControlTab('screener'),
      },
      {
        id: 'dash-postrun-export',
        targetId: 'export-actions',
        badge: 'After the Run · Validate & Export',
        title: 'Validate Analytics & Export Artifacts',
        description:
          'Next, open Clinical Analytics to tune ROC thresholds, verify the confusion matrix, and check North/South parity — or export your JSON audit / .pt model checkpoint right here.',
        highlights: ['ROC Sensitivity Scrubber', 'Fairness Audit', isOrg ? 'Export JSON + .pt' : 'Clinical Report'],
        postRun: true,
        action: {
          label: 'Continue to Analytics Tour',
          href: '/analytics?tour=1',
        },
      },
    ],
    [isOrg, round, totalRounds]
  );

  const topbarActions = (
    <>
      <HowToRunButton size="sm" variant="outline" steps={dashboardTourSteps} />
      <Badge variant={isStopped ? 'danger' : isPaused ? 'warning' : 'success'} id="system-status">
        <span className={`h-1.5 w-1.5 rounded-full ${isStopped ? 'bg-red-500' : isPaused ? 'bg-amber-500' : 'bg-emerald-500 animate-pulse'}`} />
        <span id="status-text">
          {isStopped ? `Stopped at R${round}` : isPaused ? `Paused — R${round}/${totalRounds}` : `Training — R${round}/${totalRounds}`}
        </span>
      </Badge>

      <div id="export-actions" className="flex flex-wrap items-center gap-2">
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
      </div>
    </>
  );

  return (
    <AppShell
      pageTitle="FedGuard — Live Consortium Monitor"
      navSections={navSections}
      user={user}
      onLogout={handleLogout}
      topbarActions={topbarActions}
    >
      {/* Real-Time Status & Sync Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-muted/20 px-3.5 py-2.5 text-xs">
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
          <Badge variant={supabaseStatus.ok && supabaseStatus.tablesReady ? 'success' : 'warning'}>
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                supabaseStatus.ok && supabaseStatus.tablesReady ? 'bg-emerald-500' : 'bg-amber-500'
              }`}
            />
            {supabaseStatus.checking
              ? 'Supabase...'
              : !supabaseStatus.ok
              ? 'Local Mode'
              : supabaseStatus.tablesReady
              ? 'Supabase Live'
              : 'Auth OK'}
          </Badge>
          <Badge variant={backendStatus.online ? 'success' : 'warning'}>
            {backendStatus.online
              ? `${backendStatus.engine === 'python-fastapi-uci-fl' ? 'FastAPI' : 'FL Engine'} · R${round}`
              : 'Connecting…'}
          </Badge>
          <span className="font-mono text-muted-foreground tabular-nums">
            {runtimeConfig.strategy} · LR {runtimeConfig.lr}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {autoTrain && (
            <Badge variant="info">
              <Radio className="mr-1 h-3 w-3 animate-pulse" />
              Streaming R{round} → R{totalRounds}
            </Badge>
          )}
          {isOrg ? (
            <>
              <Button variant="outline" size="xs" onClick={() => setShowSqlModal(true)}>
                <Database className="h-3.5 w-3.5" />
                Schema
              </Button>
              <Link href="/admin" className={buttonVariants({ variant: 'default', size: 'xs' })}>
                Tune Parameters →
              </Link>
            </>
          ) : (
            <Badge variant="outline" className="text-[11px]">
              <Lock className="h-3 w-3" />
              Doctor Clinical View
            </Badge>
          )}
        </div>
      </div>

      {actionError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-red-500/35 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300"
        >
          <span className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {actionError}
          </span>
          <div className="flex items-center gap-2">
            {!isOrg && (
              <Link href="/login?role=organization" className={buttonVariants({ variant: 'outline', size: 'xs' })}>
                Sign In as Org
              </Link>
            )}
            <button
              type="button"
              onClick={() => setActionError(null)}
              className="rounded px-1.5 py-0.5 font-semibold hover:bg-red-500/15 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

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
          delta={round === 0 ? `Evaluated on ${totalTestRecords} test patients` : `${lossDelta >= 0 ? '↓ ' : '↑ '}${Math.abs(lossDelta)} change`}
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
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle>Global Model Accuracy</CardTitle>
              <Badge variant="success" className="font-mono">
                R{activeAccRound}: {accData[activeAccIdx]}%
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="h-48 w-full select-none">
              <svg
                className="h-full w-full cursor-crosshair"
                viewBox="0 0 500 200"
                preserveAspectRatio="none"
                onMouseMove={(e) => {
                  if (accData.length <= 1) return setHoveredAccIdx(0);
                  const rect = e.currentTarget.getBoundingClientRect();
                  const rel = Math.max(0, Math.min(1, (e.clientX - rect.left - 10) / Math.max(1, rect.width - 20)));
                  setHoveredAccIdx(Math.round(rel * (accData.length - 1)));
                }}
                onMouseLeave={() => setHoveredAccIdx(null)}
              >
                <defs>
                  <linearGradient id="bw-acc-area" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10b981" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
                  </linearGradient>
                </defs>
                {[0, 50, 100, 150, 200].map((y) => (
                  <line key={y} x1="0" y1={y} x2="500" y2={y} stroke="currentColor" strokeOpacity="0.08" />
                ))}
                {accPoints[activeAccIdx] && (
                  <line
                    x1={accPoints[activeAccIdx][0]}
                    y1="10"
                    x2={accPoints[activeAccIdx][0]}
                    y2="190"
                    stroke="currentColor"
                    strokeOpacity="0.25"
                    strokeDasharray="3,3"
                  />
                )}
                <path d={accAreaPath} fill="url(#bw-acc-area)" />
                <polyline points={accPolyline} fill="none" stroke="#10b981" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                {accPoints.map(([x, y], i) => (
                  <circle
                    key={i}
                    cx={x}
                    cy={y}
                    r={i === activeAccIdx ? 5.5 : 3.5}
                    fill={i === activeAccIdx ? '#10b981' : '#ffffff'}
                    stroke={i === activeAccIdx ? '#ffffff' : '#10b981'}
                    strokeWidth="2"
                  />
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
                <div className="font-mono font-semibold">{totalTestRecords} pts</div>
              </div>
            </div>

            {isOrg && (
              <div className="grid grid-cols-2 gap-1.5 rounded-lg border bg-muted/30 p-1">
                <Button
                  variant={controlTab === 'controls' ? 'default' : 'ghost'}
                  size="xs"
                  onClick={() => setControlTab('controls')}
                >
                  FL Controls
                </Button>
                <Button
                  variant={controlTab === 'screener' ? 'default' : 'ghost'}
                  size="xs"
                  onClick={() => setControlTab('screener')}
                >
                  CAD Screener
                </Button>
              </div>
            )}

            {isOrg && controlTab === 'controls' ? (
              <div className="space-y-2">
                <Button
                  variant={autoTrain ? 'danger' : 'default'}
                  size="sm"
                  className="w-full"
                  disabled={isStopped || isPaused || round >= totalRounds || epsilon >= maxEpsilon}
                  onClick={() => setAutoTrain((v) => !v)}
                >
                  <Radio className={`h-3.5 w-3.5 ${autoTrain ? 'animate-pulse' : ''}`} />
                  {autoTrain
                    ? `Stop Live Auto-Run (R${round}/${totalRounds})`
                    : epsilon >= maxEpsilon
                    ? 'Privacy Budget Exhausted'
                    : round >= totalRounds
                    ? 'Target Round Reached'
                    : 'Auto-Run Live Rounds (2.4s/round)'}
                </Button>
                <div className="grid grid-cols-3 gap-2">
                  <Button variant="outline" size="sm" onClick={handleNextRound} disabled={isStepping || isStopped || autoTrain}>
                    <SkipForward className="h-3.5 w-3.5" />
                    +1 Round
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => handleRunBatch(5)} disabled={isStepping || isStopped || autoTrain}>
                    <Play className="h-3.5 w-3.5" />
                    +5 Rounds
                  </Button>
                  <Button variant="secondary" size="sm" onClick={togglePause} disabled={isStepping || isStopped}>
                    {isPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                    {isPaused ? 'Resume' : 'Pause'}
                  </Button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Button variant="outline" size="xs" onClick={handleResetTraining} disabled={isStepping}>
                    Reset to Round 0
                  </Button>
                  <Button variant="danger" size="xs" onClick={handleStop} disabled={isStepping || isStopped}>
                    <Square className="h-3 w-3" />
                    Stop
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5 rounded-lg border bg-muted/20 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold">Live Cardiac CAD Screener</span>
                  <Badge variant="success">Round {round} Weights</Badge>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <div className="flex gap-1.5">
                    <Button
                      variant="outline"
                      size="xs"
                      onClick={() => {
                        setCardiacFeatures([...SAMPLE_CARDIAC_PATIENTS.lowRisk.values]);
                        setScreenerResult(null);
                      }}
                    >
                      Normal (#5)
                    </Button>
                    <Button
                      variant="outline"
                      size="xs"
                      onClick={() => {
                        setCardiacFeatures([...SAMPLE_CARDIAC_PATIENTS.elevatedRisk.values]);
                        setScreenerResult(null);
                      }}
                    >
                      CAD (#3)
                    </Button>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAllBiomarkers((v) => !v)}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    {showAllBiomarkers ? (
                      <>
                        Primary 6 <ChevronUp className="h-3 w-3" />
                      </>
                    ) : (
                      <>
                        All 13 Biomarkers <ChevronDown className="h-3 w-3" />
                      </>
                    )}
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-1.5 text-[10px]">
                  {(showAllBiomarkers
                    ? UCI_CARDIAC_FEATURES.map((f, idx) => ({
                        idx,
                        label: f.label.replace(/\s*\(.*?\)/, ''),
                        min: f.min,
                        max: f.max,
                        step: f.step,
                        loinc: f.loinc,
                      }))
                    : [
                        { idx: 0, label: 'Age', min: 20, max: 90, step: 1 },
                        { idx: 3, label: 'BP mmHg', min: 80, max: 220, step: 1 },
                        { idx: 4, label: 'Chol mg/dL', min: 0, max: 600, step: 1 },
                        { idx: 7, label: 'MaxHR bpm', min: 60, max: 210, step: 1 },
                        { idx: 9, label: 'Oldpeak', min: 0, max: 6.5, step: 0.1 },
                        { idx: 11, label: 'Vessels 0-3', min: 0, max: 3, step: 1 },
                      ]
                  ).map((f) => (
                    <label key={f.idx} className="space-y-0.5" title={f.loinc ? `LOINC ${f.loinc} (${f.min}–${f.max})` : undefined}>
                      <span className="block truncate text-muted-foreground">{f.label}</span>
                      <Input
                        type="number"
                        min={f.min}
                        max={f.max}
                        step={f.step ?? 0.1}
                        className="h-7 px-1.5 font-mono text-[11px] tabular-nums"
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
                {screenerResult && (() => {
                  const prob = Number(screenerResult.cadProbabilityPct || 0);
                  const tier =
                    prob >= 70
                      ? {
                          label: 'High Risk — Recommend Cardiology / ECG',
                          badge: 'danger',
                          textClass: 'text-red-500',
                          barClass: 'bg-red-500',
                        }
                      : prob >= 35
                      ? {
                          label: 'Borderline — Monitor / Stress Screen',
                          badge: 'warning',
                          textClass: 'text-amber-500',
                          barClass: 'bg-amber-500',
                        }
                      : {
                          label: 'Low CAD Risk',
                          badge: 'success',
                          textClass: 'text-emerald-600 dark:text-emerald-400',
                          barClass: 'bg-emerald-500',
                        };
                  return (
                    <div className="space-y-1.5 rounded border bg-background px-2.5 py-2 text-xs">
                      <div className="flex items-center justify-between gap-2 font-semibold">
                        <span className="truncate">{screenerResult.prediction}</span>
                        <span className={`font-mono tabular-nums ${tier.textClass}`}>{prob}% CAD</span>
                      </div>
                      <Progress value={prob} indicatorClassName={tier.barClass} />
                      <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                        <span>{tier.label}</span>
                        <span className="font-mono">R{round}</span>
                      </div>
                    </div>
                  );
                })()}
                {!isOrg && (
                  <p className="text-[11px] text-muted-foreground">
                    Training Start/Pause/Stop controls require{' '}
                    <Link href="/login?role=organization" className="underline hover:text-foreground">
                      Organization sign-in
                    </Link>.
                  </p>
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
                <span className="font-mono font-semibold">1.3</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Gradient clip C</span>
                <span className="font-mono font-semibold">{runtimeConfig.l2Clip || 1.5}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Loss Chart */}
        <Card id="loss-card">
          <CardHeader className="border-b">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle>Training Loss</CardTitle>
              <Badge variant="info" className="font-mono">
                R{activeLossRound}: {lossData[activeLossIdx]}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="h-44 w-full select-none">
              <svg
                className="h-full w-full cursor-crosshair"
                viewBox="0 0 500 200"
                preserveAspectRatio="none"
                onMouseMove={(e) => {
                  if (lossData.length <= 1) return setHoveredLossIdx(0);
                  const rect = e.currentTarget.getBoundingClientRect();
                  const rel = Math.max(0, Math.min(1, (e.clientX - rect.left - 10) / Math.max(1, rect.width - 20)));
                  setHoveredLossIdx(Math.round(rel * (lossData.length - 1)));
                }}
                onMouseLeave={() => setHoveredLossIdx(null)}
              >
                <defs>
                  <linearGradient id="bw-loss-area" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#0ea5e9" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0" />
                  </linearGradient>
                </defs>
                {[0, 50, 100, 150, 200].map((y) => (
                  <line key={y} x1="0" y1={y} x2="500" y2={y} stroke="currentColor" strokeOpacity="0.08" />
                ))}
                {lossPoints[activeLossIdx] && (
                  <line
                    x1={lossPoints[activeLossIdx][0]}
                    y1="10"
                    x2={lossPoints[activeLossIdx][0]}
                    y2="190"
                    stroke="currentColor"
                    strokeOpacity="0.25"
                    strokeDasharray="3,3"
                  />
                )}
                <path d={lossAreaPath} fill="url(#bw-loss-area)" />
                <polyline points={lossPolyline} fill="none" stroke="#0ea5e9" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                {lossPoints.map(([x, y], i) => (
                  <circle
                    key={i}
                    cx={x}
                    cy={y}
                    r={i === activeLossIdx ? 5 : 3}
                    fill={i === activeLossIdx ? '#0ea5e9' : '#ffffff'}
                    stroke={i === activeLossIdx ? '#ffffff' : '#0ea5e9'}
                    strokeWidth="2"
                  />
                ))}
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
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CardTitle>Live Training Log</CardTitle>
                <Badge variant="success">● Hash-Chained</Badge>
              </div>
              <div className="flex flex-wrap gap-1">
                {['all', 'OK', 'INFO', 'WARN'].map((lvl) => (
                  <Button
                    key={lvl}
                    variant={logFilter === lvl ? 'default' : 'outline'}
                    size="xs"
                    onClick={() => setLogFilter(lvl)}
                  >
                    {lvl === 'all' ? 'All' : lvl}
                  </Button>
                ))}
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-52 rounded-lg border bg-muted/30 p-3">
              <div ref={logContainerRef} className="space-y-1.5 font-mono text-xs" role="log">
                {filteredLogs.length === 0 ? (
                  <div className="py-8 text-center text-muted-foreground">No {logFilter} events recorded yet.</div>
                ) : (
                  filteredLogs.map((item) => (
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
                  ))
                )}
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
