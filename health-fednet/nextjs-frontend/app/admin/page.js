'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Activity,
  Building2,
  Check,
  Database,
  Download,
  GitMerge,
  LayoutGrid,
  Network,
  Plus,
  Shield,
  ShieldCheck,
  Sliders,
  TrendingUp,
  UserCheck,
} from 'lucide-react';
import {
  checkSupabaseHealth,
  checkBackendHealth,
  callBackendApi,
  fetchHospitalNodes,
  saveHospitalNodes,
  fetchPendingNodes,
  savePendingNodes,
  fetchConsentArtifacts,
  saveConsentArtifacts,
  fetchConsortiumConfig,
  saveConsortiumConfig,
  appendAuditLog,
  SUPABASE_PROJECT_REF,
  SUPABASE_URL,
} from '../../lib/supabase';
import { AppShell } from '@/components/ui/AppShell';
import { HowToRunButton } from '@/components/HowToRunModal';
import { LiveSyncBadge } from '@/components/LiveSyncBadge';
import { useLiveSync } from '@/lib/useLiveSync';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card';
import { StatTile } from '@/components/ui/StatTile';
import { Badge } from '@/components/ui/Badge';
import { Button, buttonVariants } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Switch } from '@/components/ui/Switch';
import { Progress } from '@/components/ui/Progress';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table';
import { Modal } from '@/components/ui/Modal';

export default function AdminPage() {
  const router = useRouter();

  const [user, setUser] = useState({
    name: 'Dr. Ananya Sharma',
    role: 'ICMR Federated Super Admin',
    avatar: 'A',
  });

  const [pendingNodes, setPendingNodes] = useState([]);
  const [fleet, setFleet] = useState([]);
  const [consents, setConsents] = useState([]);
  const [backendStatus, setBackendStatus] = useState({ online: false });

  const [strategy, setStrategy] = useState('FedAvg');
  const [lr, setLr] = useState(0.03);
  const [epochs, setEpochs] = useState(4);
  const [batchSize, setBatchSize] = useState(24);
  const [epsilonBudget, setEpsilonBudget] = useState(8.0);
  const [l2Clip, setL2Clip] = useState(1.5);
  const [isBroadcasting, setIsBroadcasting] = useState(false);

  const [ckksEnabled, setCkksEnabled] = useState(true);
  const [zkProofEnabled, setZkProofEnabled] = useState(true);
  const [byzantineFilterEnabled, setByzantineFilterEnabled] = useState(true);

  const [liveRound, setLiveRound] = useState(0);
  const [liveEpsilon, setLiveEpsilon] = useState(0.0);
  const [liveAcc, setLiveAcc] = useState(0.0);
  const [totalRecords, setTotalRecords] = useState(920);
  const [totalTrainRecords, setTotalTrainRecords] = useState(735);
  const [totalTestRecords, setTotalTestRecords] = useState(185);
  const [ckptHash, setCkptHash] = useState('Round 0 Untrained');

  const [supabaseStatus, setSupabaseStatus] = useState({ ok: true, tablesReady: true, latency: null, checking: true });
  const [showSqlModal, setShowSqlModal] = useState(false);
  const [toast, setToast] = useState(null);
  const [autoSync, setAutoSync] = useState(true);
  const [isSteppingRound, setIsSteppingRound] = useState(false);

  const triggerToast = useCallback((message, type = 'info') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  }, []);

  const buildCurrentConfig = useCallback(
    (overrides = {}) => ({
      strategy,
      lr,
      epochs,
      batchSize,
      epsilonBudget,
      l2Clip,
      ckksEnabled,
      zkProofEnabled,
      byzantineFilterEnabled,
      ...overrides,
    }),
    [strategy, lr, epochs, batchSize, epsilonBudget, l2Clip, ckksEnabled, zkProofEnabled, byzantineFilterEnabled]
  );

  const [roleAuthorized, setRoleAuthorized] = useState(false);

  useEffect(() => {
    try {
      const sessionStr = localStorage.getItem('healthfednet_user');
      if (sessionStr) {
        const parsed = JSON.parse(sessionStr);
        const allowed = parsed.role === 'organization' || parsed.role === 'admin' || parsed.canAccessParameters === true;
        if (!allowed) {
          router.replace('/dashboard');
          return;
        }
        if (parsed.name) setUser(parsed);
        setRoleAuthorized(true);
      } else {
        setRoleAuthorized(true);
      }
    } catch {
      setRoleAuthorized(true);
    }

    let mounted = true;
    checkSupabaseHealth().then((res) => {
      if (mounted) setSupabaseStatus(res);
    });
    checkBackendHealth().then((res) => {
      if (mounted) setBackendStatus(res);
    });
    fetchPendingNodes().then((pending) => {
      if (mounted && pending) setPendingNodes(pending);
    });
    fetchConsentArtifacts().then((items) => {
      if (mounted && items) setConsents(items);
    });

    return () => {
      mounted = false;
    };
  }, []);

  const syncAdminState = useCallback(async () => {
    const [st, ck] = await Promise.all([callBackendApi('/state'), callBackendApi('/checkpoint')]);
    if (!st) throw new Error('Unable to sync consortium state');
    setLiveRound(st.round ?? 0);
    setLiveEpsilon(st.epsilon ?? 0);
    setTotalRecords(st.totalRecords ?? 920);
    if (st.totalTrain !== undefined) setTotalTrainRecords(st.totalTrain);
    if (st.totalTest !== undefined) setTotalTestRecords(st.totalTest);
    if (st.accuracyHistory?.length) setLiveAcc(st.accuracyHistory[st.accuracyHistory.length - 1]);
    if (st.nodes) setFleet(st.nodes);
    if (st.config) {
      setStrategy(st.config.strategy || 'FedAvg');
      setLr(st.config.lr || 0.03);
      setEpochs(st.config.epochs || 4);
      setBatchSize(st.config.batchSize || 24);
      setEpsilonBudget(st.config.epsilonBudget || 8.0);
      setL2Clip(st.config.l2Clip || 1.5);
      setCkksEnabled(st.config.ckksEnabled ?? true);
      setZkProofEnabled(st.config.zkProofEnabled ?? true);
      setByzantineFilterEnabled(st.config.byzantineFilterEnabled ?? true);
    }
    if (ck?.checkpoint_hash) setCkptHash(ck.checkpoint_hash.slice(0, 18));
  }, []);

  const liveSync = useLiveSync(syncAdminState, {
    intervalMs: autoSync ? 5000 : 0,
    enabled: roleAuthorized,
  });

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/session', { method: 'DELETE' });
      localStorage.removeItem('healthfednet_user');
    } catch {}
    triggerToast('Session ended. Returning to login...', 'info');
    setTimeout(() => router.push('/login'), 500);
  };

  const handleApprove = (nodeId) => {
    const target = pendingNodes.find((n) => n.id === nodeId);
    if (!target) return;

    const newFleetNode = {
      id: target.id,
      hfrId: target.hfrId || `IN-HFR-${target.id.toUpperCase().slice(0, 6)}`,
      facilityType: 'HFR Verified Medical Center',
      name: target.name,
      location: target.location,
      ip: target.ip || '10.28.0.10',
      samples: parseInt(String(target.samples).replace(/[^0-9]/g, ''), 10) || 0,
      acc: 0.0,
      sigma: 1.1,
      zkProof: 'Pending Round 1',
      fhirCompliant: true,
      state: 'waiting',
    };

    const updatedFleet = [...fleet, newFleetNode];
    const updatedPending = pendingNodes.filter((n) => n.id !== nodeId);

    setFleet(updatedFleet);
    setPendingNodes(updatedPending);

    saveHospitalNodes(updatedFleet);
    savePendingNodes(updatedPending, { id: nodeId, status: 'approved' });

    appendAuditLog('OK', `Admitted ${target.name} (${newFleetNode.hfrId}) to consortium.`, target.id);
    triggerToast(`Admitted ${target.name} (${newFleetNode.hfrId}) to consortium!`, 'success');
  };

  const handleReject = (nodeId) => {
    const target = pendingNodes.find((n) => n.id === nodeId);
    if (!target) return;
    const updatedPending = pendingNodes.filter((n) => n.id !== nodeId);
    setPendingNodes(updatedPending);
    savePendingNodes(updatedPending, { id: nodeId, status: 'rejected' });

    appendAuditLog('WARN', `Rejected admission request from ${target.name}.`, target.id);
    triggerToast(`Rejected admission request from ${target.name}.`, 'info');
  };

  const handlePing = async (name) => {
    const t0 = performance.now();
    try {
      const res = await fetch('/api/fl/state', { cache: 'no-store' });
      const ms = Math.max(1, Math.round(performance.now() - t0));
      if (!res.ok) {
        triggerToast(`Probe ${name}: HTTP ${res.status} (${ms}ms)`, 'info');
        return;
      }
      const data = await res.json();
      const matched = (data.nodes || []).find((n) => n.name === name);
      const statusText = matched ? `${matched.state}, ${matched.acc}% acc, ${matched.samples} pts` : 'reachable';
      triggerToast(`Live probe ${name}: ${ms}ms (${statusText})`, 'success');
    } catch {
      triggerToast(`Probe ${name} failed: control plane unreachable`, 'info');
    }
  };

  const toggleQuarantine = async (id) => {
    await callBackendApi(`/nodes/${id}/quarantine`, 'POST');
    const updatedFleet = fleet.map((n) => {
      if (n.id === id) {
        const isQuarantined = n.state === 'quarantined';
        const nextState = isQuarantined ? 'done' : 'quarantined';
        triggerToast(
          isQuarantined
            ? `Restored node ${n.name} to active gradient pool.`
            : `Quarantined node ${n.name}. Gradients excluded from FedAvg.`,
          isQuarantined ? 'success' : 'info'
        );
        appendAuditLog(isQuarantined ? 'OK' : 'WARN', `${n.name} state changed to ${nextState}`, id);
        return { ...n, state: nextState };
      }
      return n;
    });

    setFleet(updatedFleet);
    saveHospitalNodes(updatedFleet);
  };

  const handleSaveHyperparams = async (e) => {
    if (e) e.preventDefault();
    if (lr < 0.0001 || lr > 0.1 || epochs < 1 || epochs > 10 || batchSize < 8 || batchSize > 128 || epsilonBudget < 1 || epsilonBudget > 20 || l2Clip < 0.1 || l2Clip > 5) {
      triggerToast('Hyperparameters out of safe federated bounds (check LR, Epochs, Batch, ε, or Clip).', 'info');
      return;
    }
    setIsBroadcasting(true);

    await saveConsortiumConfig(buildCurrentConfig());
    appendAuditLog('INFO', `Hyperparameters broadcasted: ${strategy}, LR: ${lr}, Epochs: ${epochs}, Budget: ${epsilonBudget}ε`);

    setTimeout(() => {
      setIsBroadcasting(false);
      triggerToast(
        `Hyperparameters updated & broadcasted! Strategy: ${strategy}, LR: ${lr}, Epochs: ${epochs}, Target ε: ${epsilonBudget}`,
        'success'
      );
    }, 500);
  };

  const applyGovernancePreset = (preset) => {
    setStrategy(preset.strategy);
    setLr(preset.lr);
    setEpochs(preset.epochs);
    setBatchSize(preset.batchSize);
    setEpsilonBudget(preset.epsilonBudget);
    setL2Clip(preset.l2Clip);
    triggerToast(`Applied "${preset.label}" preset — click Save & Broadcast to apply live.`, 'info');
  };

  const handleSecurityToggle = async (field, checked, label) => {
    if (field === 'ckksEnabled') setCkksEnabled(checked);
    if (field === 'zkProofEnabled') setZkProofEnabled(checked);
    if (field === 'byzantineFilterEnabled') setByzantineFilterEnabled(checked);

    await saveConsortiumConfig(buildCurrentConfig({ [field]: checked }));
    appendAuditLog('INFO', `${label} ${checked ? 'enabled' : 'disabled'} by consortium admin.`);
    triggerToast(`${label} ${checked ? 'enabled' : 'disabled'}.`, 'info');
  };

  const handleTriggerFedAvg = async () => {
    if (isSteppingRound) return;
    setIsSteppingRound(true);
    try {
      const res = await callBackendApi('/training/next-round', 'POST');
      if (res?.round !== undefined) {
        setLiveRound(res.round);
        setLiveEpsilon(res.epsilon ?? liveEpsilon);
        if (res.accuracyHistory?.length) setLiveAcc(res.accuracyHistory[res.accuracyHistory.length - 1]);
        if (res.nodes) setFleet(res.nodes);
        const ck = await callBackendApi('/checkpoint');
        if (ck?.checkpoint_hash) setCkptHash(ck.checkpoint_hash.slice(0, 18));
      }
      appendAuditLog('OK', `Organization triggered ${strategy} Round ${res?.round ?? liveRound + 1} on real cardiac cohort.`);
      triggerToast(
        `Executed ${strategy} Round ${res?.round ?? liveRound + 1} — Held-out accuracy: ${res?.accuracyHistory?.slice(-1)[0] ?? liveAcc}%`,
        'success'
      );
    } finally {
      setIsSteppingRound(false);
    }
  };

  const handleToggleConsent = async (artifact) => {
    const nextRevoked = !artifact.revoked;
    const updatedItem = { ...artifact, revoked: nextRevoked };
    const updatedList = consents.map((c) => (c.id === artifact.id ? updatedItem : c));
    setConsents(updatedList);
    await saveConsentArtifacts(updatedList, updatedItem);
    appendAuditLog(
      nextRevoked ? 'WARN' : 'OK',
      `Institutional consent artifact ${artifact.id} ${nextRevoked ? 'revoked' : 'activated'}`,
      artifact.nodeId
    );
    triggerToast(`Consent ${artifact.id} ${nextRevoked ? 'revoked' : 'activated'}.`, nextRevoked ? 'info' : 'success');
  };

  const handleExportAudit = () => {
    const data = {
      consortium: 'FedGuard · ABDM HFR Cardiac Consortium',
      dataset: 'Multi-Center Indian Cardiac Consortium (920 Patients across 4 HFR Hospitals)',
      supabaseProjectRef: SUPABASE_PROJECT_REF,
      timestamp: new Date().toISOString(),
      round: liveRound,
      heldOutAccuracyPct: liveAcc,
      activeNodes: fleet.length,
      privacyBudget: `${liveEpsilon} / ${epsilonBudget} epsilon`,
      homomorphicKeyLength: 'TenSEAL CKKS 8192-poly',
      runtimeStrategy: strategy,
      checkpointHash: ckptHash,
      securityPolicies: {
        ckksHomomorphicEncryption: ckksEnabled,
        zeroKnowledgeProofs: zkProofEnabled,
        byzantineOutlierFilter: byzantineFilterEnabled,
      },
      nodes: fleet,
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `FedGuard_Consortium_Audit_${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    triggerToast('Cryptographic audit report downloaded (JSON).', 'info');
  };

  const navSections = [
    {
      label: 'Management',
      items: [
        {
          id: 'nav-admin',
          href: '/admin',
          label: 'Admin Dashboard',
          active: true,
          badge: 'ICMR',
          icon: <UserCheck className="h-4 w-4" />,
        },
        {
          id: 'nav-dashboard',
          href: '/dashboard',
          label: 'Live Monitor',
          icon: <LayoutGrid className="h-4 w-4" />,
        },
        {
          id: 'nav-analytics',
          href: '/analytics',
          label: 'Clinical Analytics',
          badge: 'India',
          badgeClass: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400',
          icon: <TrendingUp className="h-4 w-4" />,
        },
      ],
    },
    {
      label: 'Consortium Governance',
      items: [
        {
          href: '#approval-queue',
          label: 'Node Approvals',
          badge: pendingNodes.length,
          badgeClass: 'bg-amber-500/15 text-amber-700 dark:text-amber-400',
          icon: <Network className="h-4 w-4" />,
        },
        {
          href: '#hyperparameters',
          label: 'Hyperparameters',
          icon: <Sliders className="h-4 w-4" />,
        },
        {
          href: '#security-policies',
          label: 'DPDP & Security Engine',
          icon: <Shield className="h-4 w-4" />,
        },
      ],
    },
  ];

  const adminTourSteps = useMemo(
    () => [
      {
        id: 'admin-hyperparams',
        targetId: 'hyperparameters',
        badge: 'Admin Step 1 · Policy',
        title: 'Set Presets & Federated Hyperparameters',
        description:
          'Pick a verified preset (DP Strict, ABDM Balanced, Fast Sync) or customize learning rate, strategy, and ε budget, then broadcast to all active cardiac centers.',
        highlights: ['FedAvg / FedProx / SCAFFOLD', 'DP ε Bounds', 'Live Broadcast'],
      },
      {
        id: 'admin-fleet',
        targetId: 'fleet-card',
        badge: 'Admin Step 2 · Hospital Fleet',
        title: 'Probe Latency & Quarantine Nodes',
        description:
          'Ping individual hospital gateways in real time to verify node health, or quarantine/restore suspicious nodes without restarting training.',
        highlights: ['Live Ping (ms)', 'Byzantine Quarantine'],
      },
      {
        id: 'admin-security',
        targetId: 'security-policies',
        badge: 'Admin Step 3 · Cryptographic Stack',
        title: 'Toggle CKKS Encryption, ZKP & Outlier Gate',
        description:
          'Control TenSEAL CKKS ciphertext aggregation, zero-knowledge gradient verification, and cosine similarity outlier filtering.',
        highlights: ['CKKS 8192-poly', 'ZK Proofs', 'Privacy Runway'],
      },
      {
        id: 'admin-consent',
        targetId: 'consent-artifacts',
        badge: 'After Setup · Audit & Launch',
        title: 'Verify Consent Artifacts & Run Rounds',
        description:
          'Revoke or reactivate institutional FHIR R4 cohort consent artifacts at any time, then launch rounds cleanly from Live Monitor.',
        highlights: ['Zero Patient PII', 'Audit JSON Export'],
        postRun: true,
        action: {
          label: 'Open Live Monitor Tour',
          href: '/dashboard?tour=1',
        },
      },
    ],
    []
  );

  const topbarActions = (
    <>
      <HowToRunButton size="sm" variant="outline" steps={adminTourSteps} />
      <Badge variant="success" id="system-status">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
        {fleet.length} Nodes Active
      </Badge>

      <Button variant="outline" size="sm" onClick={() => setShowSqlModal(true)}>
        <Database className="h-3.5 w-3.5" />
        Supabase DB
      </Button>

      <Link href="/analytics" className={buttonVariants({ variant: 'default', size: 'sm' })}>
        <TrendingUp className="h-3.5 w-3.5" />
        Clinical Analytics
      </Link>

      <Button variant="secondary" size="sm" onClick={handleExportAudit}>
        <Download className="h-3.5 w-3.5" />
        Export Audit
      </Button>
    </>
  );

  if (!roleAuthorized) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-foreground">
        <div className="rounded-xl border bg-card px-6 py-4 text-xs text-muted-foreground">
          Verifying Healthcare Organization permissions…
        </div>
      </div>
    );
  }

  return (
    <AppShell
      pageTitle="FedGuard — Consortium Governance Console"
      navSections={navSections}
      user={user}
      onLogout={handleLogout}
      topbarActions={topbarActions}
    >
      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-lg border px-4 py-3 text-xs font-medium shadow-lg ${
            toast.type === 'success'
              ? 'border-emerald-500/40 bg-emerald-950 text-emerald-200'
              : 'bg-card text-foreground'
          }`}
        >
          <span>{toast.type === 'success' ? '✓' : 'ℹ'}</span>
          <span>{toast.message}</span>
        </div>
      )}

      {/* Compact Action & Real-Time Sync Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-muted/20 px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-2 text-xs">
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
            {!supabaseStatus.ok
              ? 'Local Mode'
              : supabaseStatus.tablesReady
              ? 'Supabase Live'
              : 'Auth OK'}
            {' · '}
            {supabaseStatus.checking || supabaseStatus.latency === null ? '...' : `${supabaseStatus.latency}ms`}
          </Badge>
          <Badge variant={backendStatus.online ? 'success' : 'outline'}>
            {backendStatus.online ? `FastAPI Online · R${backendStatus.round}` : 'Hybrid FL Sync'}
          </Badge>
          <span className="hidden text-muted-foreground sm:inline">ABDM HFR · DPDP Act 2023</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button id="btn-force-agg" variant="default" size="sm" onClick={handleTriggerFedAvg} disabled={isSteppingRound}>
            <Plus className="h-3.5 w-3.5" />
            {isSteppingRound ? `Running R${liveRound + 1}…` : `Run Round ${liveRound + 1} (${strategy})`}
          </Button>
          <Link href="/dashboard" className={buttonVariants({ variant: 'outline', size: 'sm' })}>
            <LayoutGrid className="h-3.5 w-3.5" />
            Monitor
          </Link>
        </div>
      </div>

      {/* KPI Grid */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-label="Admin KPI overview">
        <StatTile
          label="Cardiac Hospital Nodes"
          value={fleet.length}
          delta={`${totalRecords} real patient records`}
          deltaTone="up"
          icon={<Network className="h-4 w-4" />}
        />
        <StatTile
          label="Held-Out Accuracy"
          value={`${liveAcc}%`}
          delta={`Round ${liveRound} · ${strategy} (LR: ${lr})`}
          deltaTone="flat"
          icon={<GitMerge className="h-4 w-4" />}
        />
        <StatTile
          label="Privacy Budget (DP)"
          value={`${liveEpsilon}ε`}
          subValue={`/ ${epsilonBudget}ε`}
          delta={`${(epsilonBudget - liveEpsilon).toFixed(1)}ε remaining runway`}
          deltaTone="up"
          icon={<Shield className="h-4 w-4" />}
        />
        <StatTile
          label="Model Checkpoint"
          value={ckptHash}
          delta={`Signed SHA-256 · Round ${liveRound}`}
          deltaTone="down"
          icon={<ShieldCheck className="h-4 w-4" />}
        />
      </section>

      {/* Pending Admission Queue (only rendered when requests exist) */}
      {pendingNodes.length > 0 && (
        <Card id="approval-queue">
          <CardHeader className="border-b">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CardTitle>Hospital Admission Queue</CardTitle>
                <Badge variant="warning" id="pending-count-badge">
                  {pendingNodes.length} Pending
                </Badge>
              </div>
              <Badge variant="info">ABDM HFR Consortium</Badge>
            </div>
          </CardHeader>

          <CardContent className="space-y-3" id="approval-list-container">
            {pendingNodes.map((node) => (
              <div
                key={node.id}
                id={`pending-node-${node.id}`}
                className="flex flex-col justify-between gap-3 rounded-lg border bg-muted/20 p-4 sm:flex-row sm:items-center"
              >
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border bg-background text-foreground">
                    <Building2 className="h-4 w-4" />
                  </div>
                  <div className="space-y-1">
                    <div className="text-sm font-semibold">{node.name}</div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <span className="font-mono">{node.hfrId || 'IN-HFR-PENDING'}</span>
                      <span>·</span>
                      <span>{node.location}</span>
                      <span>·</span>
                      <span>{node.samples}</span>
                      <span>·</span>
                      <span className="text-emerald-600 dark:text-emerald-400">{node.certStatus}</span>
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <Button variant="success" size="xs" onClick={() => handleApprove(node.id)}>
                    <Check className="h-3.5 w-3.5" />
                    Approve
                  </Button>
                  <Button variant="danger" size="xs" onClick={() => handleReject(node.id)}>
                    Reject
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Hyperparameters */}
      <Card id="hyperparameters">
          <CardHeader className="border-b">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CardTitle>Federation Hyperparameters</CardTitle>
                <Badge variant="outline">Runtime Config</Badge>
              </div>
              <Badge variant="success">Round {liveRound} Active</Badge>
            </div>
            <CardDescription>
              Configure aggregation strategy, optimization parameters, and differential privacy bounds.
            </CardDescription>
            <div className="flex flex-wrap gap-1.5 pt-2">
              {[
                { label: 'Strict DP (ε=4)', strategy: 'FedAvg', lr: 0.01, epochs: 2, batchSize: 24, epsilonBudget: 4.0, l2Clip: 1.0 },
                { label: 'ABDM Balanced (ε=8)', strategy: 'FedProx', lr: 0.015, epochs: 2, batchSize: 24, epsilonBudget: 8.0, l2Clip: 1.5 },
                { label: 'Fast Sync (ε=12)', strategy: 'Scaffold', lr: 0.03, epochs: 3, batchSize: 32, epsilonBudget: 12.0, l2Clip: 2.0 },
              ].map((preset) => (
                <Button
                  key={preset.label}
                  type="button"
                  variant="outline"
                  size="xs"
                  onClick={() => applyGovernancePreset(preset)}
                >
                  {preset.label}
                </Button>
              ))}
            </div>
          </CardHeader>

          <CardContent>
            <form id="hyperparam-form" className="grid grid-cols-1 gap-4 sm:grid-cols-2" onSubmit={handleSaveHyperparams}>
              <div className="space-y-1.5 sm:col-span-2">
                <label className="block text-xs font-medium" htmlFor="param-strategy">
                  Aggregation Algorithm
                </label>
                <select
                  id="param-strategy"
                  className="border-input bg-background text-foreground h-9 w-full rounded-md border px-3 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  value={strategy}
                  onChange={(e) => setStrategy(e.target.value)}
                >
                  <option value="FedAvg">FedAvg (Federated Averaging)</option>
                  <option value="FedProx">FedProx (Proximal Regularization - Non-IID)</option>
                  <option value="Scaffold">SCAFFOLD (Variance Reduction)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium" htmlFor="param-lr">
                  Server Learning Rate
                </label>
                <Input
                  type="number"
                  id="param-lr"
                  className="font-mono text-xs"
                  value={lr}
                  step="0.001"
                  min="0.0001"
                  max="0.1"
                  onChange={(e) => setLr(parseFloat(e.target.value) || 0.01)}
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium" htmlFor="param-epochs">
                  Local Client Epochs
                </label>
                <Input
                  type="number"
                  id="param-epochs"
                  className="font-mono text-xs"
                  value={epochs}
                  min="1"
                  max="10"
                  onChange={(e) => setEpochs(parseInt(e.target.value, 10) || 1)}
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium" htmlFor="param-batch">
                  Batch Size
                </label>
                <Input
                  type="number"
                  id="param-batch"
                  className="font-mono text-xs"
                  value={batchSize}
                  min="8"
                  max="128"
                  step="8"
                  onChange={(e) => setBatchSize(parseInt(e.target.value, 10) || 32)}
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium" htmlFor="param-epsilon">
                  Target Epsilon Budget (ε)
                </label>
                <Input
                  type="number"
                  id="param-epsilon"
                  className="font-mono text-xs"
                  value={epsilonBudget}
                  step="0.1"
                  min="1.0"
                  max="20.0"
                  onChange={(e) => setEpsilonBudget(parseFloat(e.target.value) || 8.0)}
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <label className="block text-xs font-medium" htmlFor="param-clip">
                  Gradient L2 Clip (C)
                </label>
                <Input
                  type="number"
                  id="param-clip"
                  className="font-mono text-xs"
                  value={l2Clip}
                  step="0.1"
                  min="0.1"
                  max="5.0"
                  onChange={(e) => setL2Clip(parseFloat(e.target.value) || 1.0)}
                />
              </div>

              <div className="flex justify-end pt-2 sm:col-span-2">
                <Button type="submit" id="btn-save-hyperparams" variant="default" size="md" disabled={isBroadcasting}>
                  <Check className="h-4 w-4" />
                  {isBroadcasting
                    ? 'Broadcasting to Cardiac Nodes...'
                    : `Save & Broadcast to ${fleet.length} Cardiac Nodes`}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

      {/* Active Fleet & Security Engine */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card id="fleet-card" className="xl:col-span-2">
          <CardHeader className="border-b">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CardTitle>Active Cardiac Hospital Fleet</CardTitle>
                <Badge variant="outline">{fleet.length} Nodes</Badge>
              </div>
              <Badge variant="success">● ABDM HFR Verified</Badge>
            </div>
          </CardHeader>

          <CardContent className="overflow-x-auto px-0 py-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Hospital Center</TableHead>
                  <TableHead>Node IP</TableHead>
                  <TableHead>Scans</TableHead>
                  <TableHead>Acc</TableHead>
                  <TableHead>DP</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {fleet.map((node) => (
                  <TableRow key={node.id} id={`fleet-row-${node.id}`}>
                    <TableCell>
                      <div className="font-semibold">{node.name}</div>
                      <div className="font-mono text-[11px] text-muted-foreground">
                        {node.hfrId || node.id} · FHIR R4
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-muted-foreground">{node.ip}</TableCell>
                    <TableCell className="font-semibold">{Number(node.samples).toLocaleString()}</TableCell>
                    <TableCell className="font-mono font-semibold">{node.acc}%</TableCell>
                    <TableCell className="font-mono text-muted-foreground">σ={node.sigma || 1.1}</TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          node.state === 'training' ? 'info' : node.state === 'quarantined' ? 'danger' : 'success'
                        }
                      >
                        {node.state === 'training'
                          ? '● Training'
                          : node.state === 'quarantined'
                          ? 'Quarantined'
                          : '✓ Online'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1.5">
                        <Button variant="ghost" size="xs" onClick={() => handlePing(node.name)}>
                          Ping
                        </Button>
                        <Button
                          variant={node.state === 'quarantined' ? 'success' : 'danger'}
                          size="xs"
                          onClick={() => toggleQuarantine(node.id)}
                        >
                          {node.state === 'quarantined' ? 'Restore' : 'Quarantine'}
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card id="security-policies">
          <CardHeader className="border-b">
            <div className="flex items-center justify-between gap-2">
              <CardTitle>Security Engine &amp; Telemetry</CardTitle>
              <Badge variant="info">DPDP Act 2023</Badge>
            </div>
          </CardHeader>

          <CardContent className="space-y-4">
            {[
              {
                key: 'ckksEnabled',
                checked: ckksEnabled,
                title: 'Homomorphic CKKS Encryption',
                desc: 'TenSEAL polynomial modulus degree 8192',
              },
              {
                key: 'zkProofEnabled',
                checked: zkProofEnabled,
                title: 'SHA-256 Gradient Commitments',
                desc: 'Verify gradient norm commitment without exposing raw tensors',
              },
              {
                key: 'byzantineFilterEnabled',
                checked: byzantineFilterEnabled,
                title: 'Byzantine Outlier Filter (L2 Norm)',
                desc: 'Reject poisoned client vectors (>1.8 norm)',
              },
            ].map((policy) => (
              <div
                key={policy.key}
                className="flex items-center justify-between gap-3 rounded-lg border bg-muted/20 p-3.5"
              >
                <div>
                  <div className="text-xs font-semibold">{policy.title}</div>
                  <div className="mt-0.5 text-[11px] text-muted-foreground">{policy.desc}</div>
                </div>
                <Switch
                  checked={policy.checked}
                  onCheckedChange={(checked) => handleSecurityToggle(policy.key, checked, policy.title)}
                  aria-label={policy.title}
                />
              </div>
            ))}

            <div className="space-y-3 border-t pt-4">
              <div className="flex items-center gap-2 text-xs font-semibold">
                <Activity className="h-3.5 w-3.5 text-emerald-500" />
                Indian Cardiac Consortium Telemetry
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Privacy Budget Consumed</span>
                  <strong className="font-mono">{liveEpsilon} / {epsilonBudget}ε</strong>
                </div>
                <Progress value={Math.min(100, (liveEpsilon / Math.max(1, epsilonBudget)) * 100)} />
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Training / Test Cohort Split</span>
                  <strong className="font-mono">{totalTrainRecords} / {totalTestRecords} ({totalRecords} total)</strong>
                </div>
                <Progress value={80} indicatorClassName="bg-emerald-500" />
              </div>

              <div className="flex items-center justify-between rounded-lg border bg-muted/30 px-3 py-2 text-xs">
                <span className="text-muted-foreground">
                  Active Nodes: <strong className="text-foreground">{fleet.filter((n) => n.state !== 'quarantined').length} / {fleet.length}</strong>
                </span>
                <span className="font-semibold text-emerald-600 dark:text-emerald-400">● {backendStatus.engine === 'python-fastapi-uci-fl' ? 'Python FastAPI · India HFR' : 'Live Node FL'}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Institutional Data-Use Consent Artifacts (Cohort Level, Zero Patient PII) */}
      <Card id="consent-artifacts">
        <CardHeader className="border-b">
          <div className="flex items-center justify-between gap-2">
            <div>
              <CardTitle>Institutional Data-Use Consent Artifacts</CardTitle>
              <CardDescription>
                Cohort-level FHIR R4 resource permissions per HFR hospital node (zero Aadhaar or patient PII).
              </CardDescription>
            </div>
            <Badge variant="info">{consents.filter((c) => !c.revoked).length} / {consents.length} Active</Badge>
          </div>
        </CardHeader>
        <CardContent className="overflow-x-auto px-0 py-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Artifact ID</TableHead>
                <TableHead>Hospital Node</TableHead>
                <TableHead>FHIR R4 Resources</TableHead>
                <TableHead>Valid Until</TableHead>
                <TableHead>Hash Proof</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Governance</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {consents.slice(0, 6).map((c) => (
                <TableRow key={c.id}>
                  <TableCell className="font-mono font-semibold">{c.id}</TableCell>
                  <TableCell>{c.nodeName || c.nodeId}</TableCell>
                  <TableCell className="font-mono text-[11px] text-muted-foreground">
                    {(c.fhirResources || []).join(', ')}
                  </TableCell>
                  <TableCell className="font-mono">{c.validUntil}</TableCell>
                  <TableCell className="font-mono text-[11px] text-muted-foreground">{c.artifactHash}</TableCell>
                  <TableCell>
                    <Badge variant={c.revoked ? 'danger' : 'success'}>
                      {c.revoked ? 'Revoked' : 'Active'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant={c.revoked ? 'success' : 'danger'}
                      size="xs"
                      onClick={() => handleToggleConsent(c)}
                    >
                      {c.revoked ? 'Activate' : 'Revoke'}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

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
        <p className="mb-3 text-xs leading-relaxed text-muted-foreground">
          All configuration changes made here (hyperparameters, approved nodes, security toggles) sync with your Supabase database (<strong className="text-foreground">{SUPABASE_PROJECT_REF}</strong>).
        </p>

        <pre className="overflow-x-auto rounded-lg border bg-muted/40 p-4 font-mono text-[11px] leading-relaxed">
{`-- HealthFedNet Production Consortium Schema
CREATE TABLE IF NOT EXISTS public.consortium_config (
    id TEXT PRIMARY KEY DEFAULT 'primary',
    strategy TEXT NOT NULL DEFAULT 'FedAvg',
    lr NUMERIC(5, 4) NOT NULL DEFAULT 0.0100,
    epochs INTEGER NOT NULL DEFAULT 3,
    batch_size INTEGER NOT NULL DEFAULT 32,
    epsilon_budget NUMERIC(4, 1) NOT NULL DEFAULT 8.0,
    l2_clip NUMERIC(4, 1) NOT NULL DEFAULT 1.0,
    ckks_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    zk_proof_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    byzantine_filter_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);`}
        </pre>
      </Modal>
    </AppShell>
  );
}
