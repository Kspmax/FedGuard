import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://zjxavtpmuvmqamgtiaeq.supabase.co';
const supabaseAnonKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpqeGF2dHBtdXZtcWFtZ3RpYWVxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTE3NzkzNzEsImV4cCI6MjEwNzM1NTM3MX0.2FwGb9kxm6ucij3w7Z1D4f1v375uX2G5Y0OvVAJnkZI';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
});

export const SUPABASE_PROJECT_REF = 'zjxavtpmuvmqamgtiaeq';
export const SUPABASE_URL = supabaseUrl;
export const BACKEND_API_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000';

/* ══════════════════════════════════════════════════════════
   INDIAN ABDM HFR MULTI-HOSPITAL CARDIAC CONSORTIUM (920 RECORDS)
   ══════════════════════════════════════════════════════════ */
export const DEFAULT_NODES = [
  { id: 'aiims-delhi', hfrId: 'IN-HFR-DL-0001', facilityType: 'Apex Tertiary Cardiac Center', name: 'AIIMS New Delhi', location: 'New Delhi, Delhi', region: 'North India', ip: '10.14.2.11', samples: 303, acc: 0.0, state: 'done', sigma: 1.1, zkProof: 'Pending Round 1', fhirCompliant: true, dpdpCompliant: true },
  { id: 'apollo-chennai', hfrId: 'IN-HFR-TN-0042', facilityType: 'Multi-Specialty Cardiac Institute', name: 'Apollo Hospitals Chennai', location: 'Chennai, Tamil Nadu', region: 'South India', ip: '10.18.4.12', samples: 294, acc: 0.0, state: 'done', sigma: 1.1, zkProof: 'Pending Round 1', fhirCompliant: true, dpdpCompliant: true },
  { id: 'narayana-blr', hfrId: 'IN-HFR-KA-0108', facilityType: 'High-Volume Cardiac Care', name: 'Narayana Health Bengaluru', location: 'Bengaluru, Karnataka', region: 'South India', ip: '10.22.8.91', samples: 123, acc: 0.0, state: 'done', sigma: 1.1, zkProof: 'Pending Round 1', fhirCompliant: true, dpdpCompliant: true },
  { id: 'medanta-gurugram', hfrId: 'IN-HFR-HR-0076', facilityType: 'Quaternary Cardiac Institute', name: 'Medanta Gurugram', location: 'Gurugram, Haryana', region: 'NCR / North India', ip: '10.26.9.44', samples: 200, acc: 0.0, state: 'done', sigma: 1.1, zkProof: 'Pending Round 1', fhirCompliant: true, dpdpCompliant: true },
];

export const DEFAULT_PENDING_NODES = [];

export const DEFAULT_CONSENT_ARTIFACTS = DEFAULT_NODES.map((n) => ({
  id: `CA-${n.id.toUpperCase()}`,
  nodeId: n.id,
  nodeName: n.name,
  hfrId: n.hfrId,
  purpose: 'ICMR / ABDM Multi-Center Cardiac CAD Federated Training (DPDP Act 2023 · Zero PII)',
  fhirResources: ['Observation', 'DiagnosticReport', 'Condition'],
  validUntil: '2027-06-30',
  revoked: false,
  artifactHash: `sha256:${n.id.replace(/-/g, '').padEnd(16, 'a7')}9f2c`,
}));

export const DEFAULT_CONFIG = {
  strategy: 'FedAvg',
  lr: 0.03,
  epochs: 4,
  batchSize: 24,
  epsilonBudget: 8.0,
  l2Clip: 1.5,
  ckksEnabled: true,
  zkProofEnabled: true,
  byzantineFilterEnabled: true,
};

/* ══════════════════════════════════════════════════════════
   SHA-256 TAMPER-EVIDENT AUDIT HASH HELPER
   ══════════════════════════════════════════════════════════ */
let lastAuditHash = 'GENESIS';

async function computeSha256(text) {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const buf = new TextEncoder().encode(text);
    const digest = await crypto.subtle.digest('SHA-256', buf);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('')
      .slice(0, 24);
  }
  return `hash_${Math.abs(text.length * 2654435761).toString(16)}`;
}

/* ══════════════════════════════════════════════════════════
   LIVE FEDERATED ENGINE BRIDGE (NEXT.JS API + OPTIONAL FASTAPI)
   ══════════════════════════════════════════════════════════ */
function mapToNextFlEndpoint(backendPath, method = 'GET', body = null) {
  if (backendPath === '/state') return { url: '/api/fl/state', method: 'GET' };
  if (backendPath === '/nodes') return { url: '/api/fl/state', method: 'GET', pickNodes: true };
  if (backendPath === '/config') return { url: '/api/fl/config', method, body };
  if (backendPath === '/training/next-round') return { url: '/api/fl/training', method: 'POST', body: { action: 'next-round' } };
  if (backendPath === '/training/pause') return { url: '/api/fl/training', method: 'POST', body: { action: 'pause' } };
  if (backendPath === '/training/resume') return { url: '/api/fl/training', method: 'POST', body: { action: 'resume' } };
  if (backendPath === '/training/stop') return { url: '/api/fl/training', method: 'POST', body: { action: 'stop' } };
  if (backendPath === '/training/reset') return { url: '/api/fl/training', method: 'POST', body: { action: 'reset' } };
  if (backendPath.startsWith('/analytics')) return { url: `/api/fl${backendPath}`, method: 'GET' };
  if (backendPath === '/predict') return { url: '/api/fl/predict', method: 'POST', body };
  if (backendPath === '/checkpoint') return { url: '/api/fl/checkpoint', method: 'GET' };
  if (backendPath.startsWith('/nodes/') || backendPath.startsWith('/consent/')) {
    return { url: `/api/fl${backendPath}`, method, body };
  }
  return null;
}

export async function checkBackendHealth() {
  try {
    const res = await fetch('/api/fl/state', { cache: 'no-store' });
    if (!res.ok) return { online: false };
    const data = await res.json();
    return {
      online: true,
      engine: data.engine || 'node-uci-cardiac-fl',
      round: data.round ?? 0,
      totalRecords: data.totalRecords ?? 920,
      strategy: data.config?.strategy || 'FedAvg',
    };
  } catch {
    return { online: false };
  }
}

export async function callBackendApi(backendPath, method = 'GET', body = null) {
  const mapped = mapToNextFlEndpoint(backendPath, method, body);
  if (mapped && typeof window !== 'undefined') {
    try {
      const res = await fetch(mapped.url, {
        method: mapped.method,
        headers: { 'Content-Type': 'application/json' },
        body: mapped.body ? JSON.stringify(mapped.body) : undefined,
        cache: 'no-store',
      });
      if (!res.ok) return null;
      const json = await res.json();
      return mapped.pickNodes ? { nodes: json.nodes || [] } : json;
    } catch {
      return null;
    }
  }
  return null;
}

/* ══════════════════════════════════════════════════════════
   HEALTH & CONNECTIVITY CHECK
   ══════════════════════════════════════════════════════════ */
export async function checkSupabaseHealth() {
  const start = Date.now();
  try {
    const { error: tableErr } = await supabase
      .from('hospital_nodes')
      .select('id', { head: true, count: 'exact' });
    const latency = Date.now() - start;

    const isNetworkError =
      !!tableErr &&
      (tableErr.status === 0 ||
        String(tableErr.message || '').toLowerCase().includes('fetch failed') ||
        String(tableErr.message || '').toLowerCase().includes('network'));

    if (isNetworkError) {
      return {
        ok: false,
        tablesReady: false,
        latency,
        errorCode: tableErr.code || 'NETWORK_ERROR',
        message: tableErr.message || 'Unable to reach Supabase Cloud',
      };
    }

    return {
      ok: true,
      tablesReady: !tableErr,
      latency: Math.max(12, latency),
      errorCode: tableErr?.code || null,
      message: tableErr
        ? `Auth connected · Tables missing (${tableErr.code || 'run supabase_schema.sql'})`
        : 'Supabase Cloud fully connected',
    };
  } catch (err) {
    return {
      ok: false,
      tablesReady: false,
      latency: Date.now() - start,
      errorCode: 'EXCEPTION',
      message: err?.message || 'Connection failed',
    };
  }
}

/* ══════════════════════════════════════════════════════════
   HOSPITAL NODES API (HFR + FHIR ALIGNED)
   ══════════════════════════════════════════════════════════ */
export async function fetchHospitalNodes() {
  const liveBackend = await callBackendApi('/nodes');
  if (liveBackend?.nodes?.length > 0) {
    return liveBackend.nodes;
  }

  try {
    const { data, error } = await supabase.from('hospital_nodes').select('*').order('name');
    if (!error && data && data.length > 0) {
      return data.map((n) => ({
        ...n,
        hfrId: n.hfrId || n.hfr_id || 'IN-HFR-0000',
        facilityType: n.facilityType || n.facility_type || 'Tertiary Care Center',
        fhirCompliant: n.fhirCompliant ?? n.fhir_compliant ?? true,
        acc: Number(n.acc),
        sigma: Number(n.sigma),
        zkProof: n.zkProof || n.zk_proof || 'Verified',
      }));
    }
  } catch {}

  if (typeof window !== 'undefined') {
    try {
      const stored = localStorage.getItem('healthfednet_nodes');
      if (stored) return JSON.parse(stored);
    } catch {}
  }
  return DEFAULT_NODES;
}

export async function saveHospitalNodes(nodes) {
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem('healthfednet_nodes', JSON.stringify(nodes));
      window.dispatchEvent(new Event('healthfednet_nodes_updated'));
    } catch {}
  }

  try {
    const dbRows = nodes.map(({ zkProof, hfrId, facilityType, fhirCompliant, ...rest }) => ({
      ...rest,
      hfr_id: hfrId || rest.hfr_id || `IN-HFR-${rest.id.toUpperCase().slice(0, 6)}`,
      facility_type: facilityType || rest.facility_type || 'Tertiary Care Center',
      fhir_compliant: fhirCompliant ?? rest.fhir_compliant ?? true,
      zk_proof: zkProof || rest.zk_proof || 'Verified',
    }));
    await supabase.from('hospital_nodes').upsert(dbRows);
  } catch {}
}

/* ══════════════════════════════════════════════════════════
   INSTITUTIONAL CONSENT ARTIFACTS API (ZERO PATIENT PII)
   ══════════════════════════════════════════════════════════ */
export async function fetchConsentArtifacts() {
  const live = await callBackendApi('/nodes');
  if (live?.nodes?.length > 0) {
    return live.nodes.map((n) => ({
      id: `CA-${n.id.toUpperCase()}`,
      nodeId: n.id,
      nodeName: n.name,
      hfrId: n.hfrId,
      purpose: 'Multi-Center Cardiac CAD Federated Training (Zero PII)',
      fhirResources: ['Observation', 'DiagnosticReport', 'Condition'],
      validUntil: '2027-06-30',
      revoked: n.consentActive === false,
      artifactHash: n.zkProof || `sha256:${n.id.replace(/-/g, '').padEnd(16, 'a7')}9f2c`,
    }));
  }
  return DEFAULT_CONSENT_ARTIFACTS;
}

export async function saveConsentArtifacts(artifacts, updatedItem = null) {
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem('healthfednet_consents', JSON.stringify(artifacts));
    } catch {}
  }
  if (updatedItem) {
    await callBackendApi(`/consent/${updatedItem.nodeId}`, 'POST', { revoked: updatedItem.revoked });
    try {
      await supabase
        .from('consent_artifacts')
        .update({ revoked: updatedItem.revoked })
        .eq('id', updatedItem.id);
    } catch {}
  }
}

/* ══════════════════════════════════════════════════════════
   PENDING ADMISSION QUEUE API
   ══════════════════════════════════════════════════════════ */
export async function fetchPendingNodes() {
  return DEFAULT_PENDING_NODES;
}

export async function savePendingNodes(nodes, decision = null) {
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem('healthfednet_pending_nodes', JSON.stringify(nodes));
      window.dispatchEvent(new Event('healthfednet_pending_updated'));
    } catch {}
  }

  if (decision?.id && decision?.status) {
    try {
      await supabase.from('pending_nodes').update({ status: decision.status }).eq('id', decision.id);
    } catch {}
  }
}

/* ══════════════════════════════════════════════════════════
   CONSORTIUM CONFIG & HYPERPARAMETERS API
   ══════════════════════════════════════════════════════════ */
export async function fetchConsortiumConfig() {
  const backendCfg = await callBackendApi('/config');
  if (backendCfg?.strategy) return backendCfg;

  try {
    const { data, error } = await supabase.from('consortium_config').select('*').eq('id', 'primary').single();
    if (!error && data) {
      return {
        strategy: data.strategy || 'FedAvg',
        lr: Number(data.lr) || 0.01,
        epochs: Number(data.epochs) || 3,
        batchSize: Number(data.batch_size) || 32,
        epsilonBudget: Number(data.epsilon_budget) || 8.0,
        l2Clip: Number(data.l2_clip) || 1.0,
        ckksEnabled: data.ckks_enabled ?? true,
        zkProofEnabled: data.zk_proof_enabled ?? true,
        byzantineFilterEnabled: data.byzantine_filter_enabled ?? true,
      };
    }
  } catch {}

  if (typeof window !== 'undefined') {
    try {
      const stored = localStorage.getItem('healthfednet_config');
      if (stored) return JSON.parse(stored);
    } catch {}
  }
  return DEFAULT_CONFIG;
}

export async function saveConsortiumConfig(config) {
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem('healthfednet_config', JSON.stringify(config));
      window.dispatchEvent(new Event('healthfednet_config_updated'));
    } catch {}
  }

  await callBackendApi('/config', 'POST', config);

  try {
    await supabase.from('consortium_config').upsert({
      id: 'primary',
      strategy: config.strategy,
      lr: config.lr,
      epochs: config.epochs,
      batch_size: config.batchSize,
      epsilon_budget: config.epsilonBudget,
      l2_clip: config.l2Clip,
      ckks_enabled: config.ckksEnabled,
      zk_proof_enabled: config.zkProofEnabled,
      byzantine_filter_enabled: config.byzantineFilterEnabled,
      updated_at: new Date().toISOString(),
    });
  } catch {}
}

/* ══════════════════════════════════════════════════════════
   FEDERATION ROUNDS & HASH-CHAINED AUDIT LOGS
   ══════════════════════════════════════════════════════════ */
export async function recordFederationRound(roundData) {
  try {
    await supabase.from('federation_rounds').insert([
      {
        round_number: roundData.round,
        global_acc: roundData.acc,
        training_loss: roundData.loss,
        epsilon_consumed: roundData.epsilon,
        strategy: roundData.strategy || 'FedAvg',
        active_nodes_count: roundData.nodesCount || 12,
        checkpoint_hash: roundData.checkpointHash || null,
      },
    ]);
  } catch {}
}

export async function appendAuditLog(lvl, msg, nodeId = null) {
  try {
    const prevHash = lastAuditHash;
    const entryHash = await computeSha256(`${prevHash}|${lvl}|${nodeId || ''}|${msg}`);
    lastAuditHash = entryHash;
    await supabase.from('audit_logs').insert([
      { lvl, msg, node_id: nodeId, prev_hash: prevHash, entry_hash: entryHash },
    ]);
    return { prevHash, entryHash };
  } catch {
    return null;
  }
}

/* ══════════════════════════════════════════════════════════
   AUTH HELPERS (HPR-ALIGNED DOCTOR & ORGANIZATION)
   ══════════════════════════════════════════════════════════ */
export async function signIn(email, password) {
  return await supabase.auth.signInWithPassword({ email, password });
}

export async function signUpUser(email, password, { fullName, role, institution, hprId }) {
  const isOrg = role === 'organization';
  const meta = {
    full_name: fullName,
    role: role || 'doctor',
    institution: institution || 'Clinical Partner',
    hpr_id: hprId || null,
    can_access_parameters: isOrg,
    redirect_path: isOrg ? '/admin' : '/dashboard',
  };

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: meta },
  });

  if (!error && data?.user) {
    try {
      await supabase.from('profiles').upsert({
        id: data.user.id,
        email,
        full_name: fullName,
        hpr_id: hprId || null,
        role: role || 'doctor',
        institution: institution || 'Clinical Partner',
        can_access_parameters: isOrg,
        created_at: new Date().toISOString(),
      });
    } catch {}
  }

  return { data, error, meta };
}

export async function signOut() {
  return await supabase.auth.signOut();
}

export async function getSession() {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  return session;
}
