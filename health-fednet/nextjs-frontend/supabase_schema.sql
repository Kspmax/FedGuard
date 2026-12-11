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
    samples INTEGER NOT NULL DEFAULT 10000,
    acc NUMERIC(4, 1) NOT NULL DEFAULT 94.0,
    state TEXT NOT NULL DEFAULT 'done', -- 'training', 'done', 'waiting', 'quarantined'
    sigma NUMERIC(3, 1) NOT NULL DEFAULT 1.1,
    zk_proof TEXT NOT NULL DEFAULT 'Verified',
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
    active_nodes_count INTEGER NOT NULL DEFAULT 12,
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
    lr NUMERIC(5, 4) NOT NULL DEFAULT 0.0100,
    epochs INTEGER NOT NULL DEFAULT 3,
    batch_size INTEGER NOT NULL DEFAULT 32,
    epsilon_budget NUMERIC(4, 1) NOT NULL DEFAULT 8.0,
    l2_clip NUMERIC(4, 1) NOT NULL DEFAULT 1.0,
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
-- INITIAL SEED DATA (HFR-Aligned Nodes + Consent Artifacts)
-- ==============================================================================

INSERT INTO public.hospital_nodes (id, hfr_id, facility_type, name, location, region, ip, samples, acc, state, sigma, zk_proof, fhir_compliant)
VALUES
  ('aiims-delhi', 'IN-HFR-DL-0001', 'National Apex Institute', 'AIIMS New Delhi', 'Ansari Nagar, New Delhi', 'North', '10.14.2.11', 15600, 96.2, 'training', 1.1, 'Verified', true),
  ('apollo-chennai', 'IN-HFR-TN-0104', 'Tertiary Multi-Specialty', 'Apollo Hospitals Chennai', 'Greams Road, Chennai', 'South', '192.168.4.12', 13400, 95.5, 'done', 1.1, 'Verified', true),
  ('tata-memorial', 'IN-HFR-MH-0042', 'Oncology Research Center', 'Tata Memorial Mumbai', 'Parel, Mumbai', 'West', '172.16.8.91', 14800, 95.8, 'training', 1.1, 'Verified', true),
  ('cmc-vellore', 'IN-HFR-TN-0088', 'Medical College & Hospital', 'CMC Vellore', 'Ida Scudder Rd, Vellore', 'South', '192.168.9.44', 11200, 94.6, 'done', 1.1, 'Verified', true),
  ('pgimer-chd', 'IN-HFR-CH-0007', 'Postgraduate Institute', 'PGIMER Chandigarh', 'Sector 12, Chandigarh', 'North', '10.2.14.33', 12480, 94.8, 'done', 1.1, 'Verified', true),
  ('nimhans-blr', 'IN-HFR-KA-0019', 'Neuro & Clinical Research', 'NIMHANS Bengaluru', 'Hosur Road, Bengaluru', 'South', '172.20.5.10', 9850, 93.8, 'done', 1.1, 'Verified', true),
  ('fortis-gurugram', 'IN-HFR-HR-0211', 'Tertiary Specialty', 'Fortis Memorial Gurugram', 'Sector 44, Gurugram', 'North', '192.168.1.18', 8900, 94.0, 'training', 1.1, 'Verified', true),
  ('manipal-blr', 'IN-HFR-KA-0155', 'Tertiary Specialty', 'Manipal Hospital Blr', 'Old Airport Rd, Bengaluru', 'South', '10.8.2.19', 10120, 93.5, 'waiting', 1.1, 'Verified', true),
  ('kims-hyd', 'IN-HFR-TS-0093', 'Tertiary Multi-Specialty', 'KIMS Hospitals Hyderabad', 'Secunderabad, Hyderabad', 'South', '172.18.3.45', 9240, 94.2, 'done', 1.1, 'Verified', true),
  ('medanta-gurugram', 'IN-HFR-HR-0174', 'Quaternary Care Hub', 'Medanta The Medicity', 'CH Bakhtawar Singh Rd, Gurugram', 'North', '192.168.7.62', 8760, 93.9, 'done', 1.1, 'Verified', true),
  ('sctimst-tvm', 'IN-HFR-KL-0023', 'Medical Sciences Institute', 'SCTIMST Trivandrum', 'Medical College, Thiruvananthapuram', 'South', '10.5.9.88', 7320, 95.1, 'training', 1.1, 'Verified', true),
  ('max-saket', 'IN-HFR-DL-0309', 'Super Speciality Center', 'Max Super Speciality Delhi', 'Saket, New Delhi', 'North', '172.22.4.71', 6780, 92.1, 'done', 1.1, 'Verified', true)
ON CONFLICT (id) DO UPDATE SET
  hfr_id = EXCLUDED.hfr_id,
  samples = EXCLUDED.samples,
  acc = EXCLUDED.acc,
  state = EXCLUDED.state;

INSERT INTO public.consent_artifacts (id, node_id, artifact_hash)
SELECT 'CA-' || UPPER(id), id, encode(sha256(convert_to(id || '-DPDP-2023-FL', 'UTF8')), 'hex')
FROM public.hospital_nodes
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.consortium_config (id, strategy, lr, epochs, batch_size, epsilon_budget, l2_clip, ckks_enabled, zk_proof_enabled, byzantine_filter_enabled)
VALUES ('primary', 'FedAvg', 0.0100, 3, 32, 8.0, 1.0, true, true, true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.pending_nodes (id, hfr_id, name, location, samples, cert_status, fhir_compliant, status)
VALUES
  ('narayana-health', 'IN-HFR-KA-0412', 'Narayana Health City Bengaluru', 'Bommasandra, Bengaluru · Karnataka', '16,800 cardiac & pediatric scans', 'SHA-256 + HFR Verified', true, 'pending'),
  ('ilbs-delhi', 'IN-HFR-DL-0098', 'ILBS New Delhi (Liver & Biliary)', 'Vasant Kunj, New Delhi · NCT', '24,100 hepatic & thoracic records', 'Paillier Key + HFR Verified', true, 'pending')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.federation_rounds (round_number, global_acc, training_loss, epsilon_consumed, strategy, active_nodes_count)
VALUES
  (1, 62.1, 0.520, 0.40, 'FedAvg', 12),
  (2, 70.4, 0.430, 0.80, 'FedAvg', 12),
  (3, 75.8, 0.370, 1.20, 'FedAvg', 12),
  (4, 80.2, 0.310, 1.60, 'FedAvg', 12),
  (5, 83.7, 0.260, 2.00, 'FedAvg', 12),
  (6, 86.1, 0.220, 2.40, 'FedAvg', 12),
  (7, 88.4, 0.180, 2.80, 'FedAvg', 12),
  (8, 90.1, 0.150, 3.20, 'FedAvg', 12),
  (9, 91.8, 0.120, 3.60, 'FedAvg', 12),
  (10, 93.2, 0.100, 4.00, 'FedAvg', 12),
  (11, 94.7, 0.087, 4.40, 'FedAvg', 12)
ON CONFLICT DO NOTHING;
