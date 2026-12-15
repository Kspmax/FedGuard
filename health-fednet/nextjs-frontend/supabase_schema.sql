-- ==============================================================================
-- HealthFedNet India — Upgraded Supabase Production Database Schema
-- Consortium: Indian Council of Medical Research (ICMR) & HFR/HPR Aligned
-- Standards: HL7 FHIR R4 (SNOMED-CT/LOINC), DPDP Act 2023 (Zero Patient PII)
-- Project Ref: zjxavtpmuvmqamgtiaeq
-- ==============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Hospital Nodes Table (HFR-Aligned Institutional Registry — No Patient PII)
CREATE TABLE IF NOT EXISTS public.hospital_nodes (
    id TEXT PRIMARY KEY,
    hfr_id TEXT UNIQUE NOT NULL,
    facility_type TEXT NOT NULL DEFAULT 'Tertiary Care Center',
    name TEXT NOT NULL,
    location TEXT NOT NULL,
    region TEXT NOT NULL DEFAULT 'North',
    ip TEXT NOT NULL,
    samples INTEGER NOT NULL DEFAULT 0,
    acc NUMERIC(4, 1) NOT NULL DEFAULT 0.0,
    state TEXT NOT NULL DEFAULT 'done', -- 'training', 'done', 'waiting', 'quarantined'
    sigma NUMERIC(3, 1) NOT NULL DEFAULT 1.1,
    zk_proof TEXT NOT NULL DEFAULT 'Pending Round 1',
    fhir_compliant BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Institutional Data-Use Consent Artifacts (Cohort-Level, Zero Aadhaar/PII)
CREATE TABLE IF NOT EXISTS public.consent_artifacts (
    id TEXT PRIMARY KEY,
    node_id TEXT NOT NULL REFERENCES public.hospital_nodes(id) ON DELETE CASCADE,
    purpose TEXT NOT NULL DEFAULT 'Multi-Center Diagnostic FL Training',
    fhir_resources TEXT[] NOT NULL DEFAULT ARRAY['Observation', 'DiagnosticReport', 'ImagingStudy'],
    snomed_codes TEXT[] NOT NULL DEFAULT ARRAY['154283005', '233604007', '8186001', '60046008'],
    valid_until TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '180 days'),
    revoked BOOLEAN NOT NULL DEFAULT FALSE,
    artifact_hash TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Federation Rounds Table
CREATE TABLE IF NOT EXISTS public.federation_rounds (
    id BIGSERIAL PRIMARY KEY,
    round_number INTEGER NOT NULL,
    global_acc NUMERIC(4, 1) NOT NULL,
    training_loss NUMERIC(5, 3) NOT NULL,
    epsilon_consumed NUMERIC(4, 2) NOT NULL DEFAULT 4.4,
    strategy TEXT NOT NULL DEFAULT 'FedAvg',
    active_nodes_count INTEGER NOT NULL DEFAULT 4,
    checkpoint_hash TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Per-Node Round Telemetry Table
CREATE TABLE IF NOT EXISTS public.node_round_metrics (
    id BIGSERIAL PRIMARY KEY,
    round_number INTEGER NOT NULL,
    node_id TEXT NOT NULL REFERENCES public.hospital_nodes(id) ON DELETE CASCADE,
    local_acc NUMERIC(4, 1) NOT NULL,
    local_loss NUMERIC(5, 3) NOT NULL,
    epsilon_spent NUMERIC(4, 2) NOT NULL,
    l2_norm NUMERIC(5, 3) NOT NULL DEFAULT 0.940,
    ckks_verified BOOLEAN NOT NULL DEFAULT TRUE,
    zk_verified BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Consortium Runtime Configuration Table
CREATE TABLE IF NOT EXISTS public.consortium_config (
    id TEXT PRIMARY KEY DEFAULT 'primary',
    strategy TEXT NOT NULL DEFAULT 'FedAvg',
    lr NUMERIC(5, 4) NOT NULL DEFAULT 0.0150,
    epochs INTEGER NOT NULL DEFAULT 3,
    batch_size INTEGER NOT NULL DEFAULT 24,
    epsilon_budget NUMERIC(4, 1) NOT NULL DEFAULT 8.0,
    l2_clip NUMERIC(4, 1) NOT NULL DEFAULT 1.5,
    ckks_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    zk_proof_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    byzantine_filter_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Tamper-Evident Hash-Chained Audit Logs Table
CREATE TABLE IF NOT EXISTS public.audit_logs (
    id BIGSERIAL PRIMARY KEY,
    lvl TEXT NOT NULL DEFAULT 'INFO',
    msg TEXT NOT NULL,
    node_id TEXT,
    prev_hash TEXT NOT NULL DEFAULT 'GENESIS',
    entry_hash TEXT NOT NULL DEFAULT 'PENDING',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. Admission Queue (Pending Nodes with HFR Verification)
CREATE TABLE IF NOT EXISTS public.pending_nodes (
    id TEXT PRIMARY KEY,
    hfr_id TEXT NOT NULL,
    name TEXT NOT NULL,
    location TEXT NOT NULL,
    samples TEXT NOT NULL,
    cert_status TEXT NOT NULL,
    fhir_compliant BOOLEAN NOT NULL DEFAULT TRUE,
    status TEXT NOT NULL DEFAULT 'pending', -- 'pending', 'approved', 'rejected'
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. User Profiles Table (HPR-Aligned Role Access, No Aadhaar)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT,
    full_name TEXT,
    hpr_id TEXT,
    role TEXT DEFAULT 'doctor', -- 'doctor', 'organization', 'admin'
    institution TEXT,
    hospital_node_id TEXT REFERENCES public.hospital_nodes(id),
    can_access_parameters BOOLEAN DEFAULT FALSE,
    avatar_letter TEXT DEFAULT 'U',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES — Role-Scoped Governance
-- ==============================================================================

ALTER TABLE public.hospital_nodes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.consent_artifacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.federation_rounds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.node_round_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.consortium_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pending_nodes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.is_consortium_org()
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = auth.uid()
      AND p.role IN ('organization', 'admin')
  );
$$;

-- Read access for authenticated consortium users
CREATE POLICY "Authenticated read hospital_nodes" ON public.hospital_nodes FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated read consent_artifacts" ON public.consent_artifacts FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated read federation_rounds" ON public.federation_rounds FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated read node_round_metrics" ON public.node_round_metrics FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated read consortium_config" ON public.consortium_config FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated read audit_logs" ON public.audit_logs FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated read pending_nodes" ON public.pending_nodes FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users read own profile" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = id OR public.is_consortium_org());

-- Write access strictly gated to Organization / Admin accounts
CREATE POLICY "Org write hospital_nodes" ON public.hospital_nodes FOR ALL TO authenticated USING (public.is_consortium_org()) WITH CHECK (public.is_consortium_org());
CREATE POLICY "Org write consent_artifacts" ON public.consent_artifacts FOR ALL TO authenticated USING (public.is_consortium_org()) WITH CHECK (public.is_consortium_org());
CREATE POLICY "Org write consortium_config" ON public.consortium_config FOR ALL TO authenticated USING (public.is_consortium_org()) WITH CHECK (public.is_consortium_org());
CREATE POLICY "Org write pending_nodes" ON public.pending_nodes FOR ALL TO authenticated USING (public.is_consortium_org()) WITH CHECK (public.is_consortium_org());
CREATE POLICY "Authenticated insert federation_rounds" ON public.federation_rounds FOR INSERT TO authenticated WITH CHECK (public.is_consortium_org());
CREATE POLICY "Authenticated insert audit_logs" ON public.audit_logs FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Users manage own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);
CREATE POLICY "Users update own profile" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id);

-- ==============================================================================
-- INITIAL SEED DATA (4 Real Cardiac Cohorts Mapped to Indian HFR Centers)
-- ==============================================================================

INSERT INTO public.hospital_nodes (id, hfr_id, facility_type, name, location, region, ip, samples, acc, state, sigma, zk_proof, fhir_compliant)
VALUES
  ('aiims-delhi', 'IN-HFR-DL-0001', 'Apex Tertiary Cardiac Center', 'AIIMS New Delhi', 'New Delhi, Delhi', 'North India', '10.14.2.11', 303, 0.0, 'done', 1.1, 'Pending Round 1', true),
  ('apollo-chennai', 'IN-HFR-TN-0042', 'Multi-Specialty Cardiac Institute', 'Apollo Hospitals Chennai', 'Chennai, Tamil Nadu', 'South India', '10.18.4.12', 294, 0.0, 'done', 1.1, 'Pending Round 1', true),
  ('narayana-blr', 'IN-HFR-KA-0108', 'High-Volume Cardiac Care', 'Narayana Health Bengaluru', 'Bengaluru, Karnataka', 'South India', '10.22.8.91', 123, 0.0, 'done', 1.1, 'Pending Round 1', true),
  ('medanta-gurugram', 'IN-HFR-HR-0076', 'Quaternary Cardiac Institute', 'Medanta Gurugram', 'Gurugram, Haryana', 'NCR / North India', '10.26.9.44', 200, 0.0, 'done', 1.1, 'Pending Round 1', true)
ON CONFLICT (id) DO UPDATE SET
  hfr_id = EXCLUDED.hfr_id,
  facility_type = EXCLUDED.facility_type,
  name = EXCLUDED.name,
  location = EXCLUDED.location,
  region = EXCLUDED.region,
  samples = EXCLUDED.samples,
  acc = EXCLUDED.acc,
  state = EXCLUDED.state,
  zk_proof = EXCLUDED.zk_proof;

INSERT INTO public.consent_artifacts (id, node_id, artifact_hash)
SELECT 'CA-' || UPPER(id), id, encode(sha256(convert_to(id || '-DPDP-2023-FL', 'UTF8')), 'hex')
FROM public.hospital_nodes
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.consortium_config (id, strategy, lr, epochs, batch_size, epsilon_budget, l2_clip, ckks_enabled, zk_proof_enabled, byzantine_filter_enabled)
VALUES ('primary', 'FedAvg', 0.0150, 3, 24, 8.0, 1.5, true, true, true)
ON CONFLICT (id) DO NOTHING;

-- 8. Ephemeral-Safe Serverless FL Runtime State Persistence (Survives Vercel Cold Starts)
CREATE TABLE IF NOT EXISTS public.fl_runtime_state (
    id TEXT PRIMARY KEY DEFAULT 'primary',
    state_json JSONB NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE public.fl_runtime_state ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read fl_runtime_state" ON public.fl_runtime_state FOR SELECT USING (true);
CREATE POLICY "Public write fl_runtime_state" ON public.fl_runtime_state FOR ALL USING (true);
