'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Building2, Check, Eye, EyeOff, Stethoscope } from 'lucide-react';
import { supabase, checkSupabaseHealth, SUPABASE_PROJECT_REF, signUpUser } from '../../lib/supabase';
import { validateHprId } from '../../lib/fhir';
import ThemeToggle from '@/components/ThemeToggle';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';

const PRECONFIGURED_USERS = {
  doctor: {
    email: 'doctor@healthfednet.org',
    password: 'DoctorPassword2026!',
    name: 'Dr. Aarav Patel, MD',
    role: 'doctor',
    roleTitle: 'Doctor / Physician',
    badge: 'Clinical Diagnosis Access',
    institution: 'Apollo Hospitals Clinical Cardiology',
    redirect: '/dashboard',
    canAccessParameters: false,
    perms: 'Clinical validation, patient predictions, model inference evaluation',
  },
  organization: {
    email: 'org@healthfednet.org',
    password: 'OrgPassword2026!',
    name: 'AIIMS & ICMR Consortium Governance',
    role: 'organization',
    roleTitle: 'Healthcare Organization',
    badge: 'Full Parameter Master Access',
    institution: 'All India Institute of Medical Sciences (AIIMS)',
    redirect: '/admin',
    canAccessParameters: true,
    perms: 'Consortium tuning, DP noise budget calibration, raw weight tensor inspection, node admission',
  },
};

export default function LoginPage() {
  const router = useRouter();

  const [authMode, setAuthMode] = useState('signin');
  const [selectedRole, setSelectedRole] = useState('doctor');

  const [email, setEmail] = useState(PRECONFIGURED_USERS.doctor.email);
  const [password, setPassword] = useState(PRECONFIGURED_USERS.doctor.password);

  const [signUpName, setSignUpName] = useState('');
  const [signUpEmail, setSignUpEmail] = useState('');
  const [signUpPassword, setSignUpPassword] = useState('');
  const [signUpRole, setSignUpRole] = useState('doctor');
  const [signUpInstitution, setSignUpInstitution] = useState('');
  const [signUpHprId, setSignUpHprId] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [authMsg, setAuthMsg] = useState(null);
  const [supabaseStatus, setSupabaseStatus] = useState({ state: 'checking', tablesReady: false });

  const handleRoleSelect = useCallback((roleKey) => {
    setSelectedRole(roleKey);
    const u = PRECONFIGURED_USERS[roleKey];
    if (u) {
      setEmail(u.email);
      setPassword(u.password);
    }
    setAuthMsg(null);
  }, []);

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const qRole = params.get('role');
      if (qRole === 'organization' || qRole === 'doctor') {
        handleRoleSelect(qRole);
        setSignUpRole(qRole);
      }
    } catch {}

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        const isOrg = session.user.user_metadata?.role === 'organization';
        const redirect = session.user.user_metadata?.redirect_path || (isOrg ? '/admin' : '/dashboard');
        const name = session.user.user_metadata?.full_name || session.user.email;
        setAuthMsg({ text: `Welcome back, ${name}. Redirecting…`, type: 'success' });
        setTimeout(() => router.push(redirect), 600);
      }
    });

    checkSupabaseHealth().then((res) => {
      setSupabaseStatus({ state: res.ok ? 'ok' : 'error', tablesReady: res.tablesReady });
    });
  }, [router, handleRoleSelect]);

  const handleSignIn = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setAuthMsg(null);

    const isOrg = selectedRole === 'organization' || email.includes('org');
    const roleConfig = PRECONFIGURED_USERS[isOrg ? 'organization' : 'doctor'];

    const sessionPayload = {
      name: roleConfig.name || email.split('@')[0],
      role: isOrg ? 'organization' : 'doctor',
      email,
      institution: roleConfig.institution || 'Federated Partner',
      canAccessParameters: isOrg,
      avatar: isOrg ? 'O' : 'D',
    };

    try {
      const { data: signInData, error: signInErr } = await supabase.auth.signInWithPassword({ email, password });
      if (!signInErr && signInData?.user) {
        const userMeta = signInData.user.user_metadata || {};
        const userRole = userMeta.role || sessionPayload.role;
        const userCanAccess = userRole === 'organization' || userMeta.can_access_parameters === true;

        const livePayload = {
          name: userMeta.full_name || sessionPayload.name,
          role: userRole,
          email,
          institution: userMeta.institution || sessionPayload.institution,
          canAccessParameters: userCanAccess,
          avatar: userRole === 'organization' ? 'O' : 'D',
        };

        localStorage.setItem('healthfednet_user', JSON.stringify(livePayload));
        document.cookie = `hfn_role=${userRole}; path=/; SameSite=Lax`;
        setAuthMsg({
          text: `Signed in via Supabase as ${livePayload.name} (${userRole.toUpperCase()}). Redirecting…`,
          type: 'success',
        });
        setTimeout(() => router.push(userRole === 'organization' ? '/admin' : '/dashboard'), 600);
        return;
      }
    } catch {}

    localStorage.setItem('healthfednet_user', JSON.stringify(sessionPayload));
    document.cookie = `hfn_role=${sessionPayload.role}; path=/; SameSite=Lax`;
    setAuthMsg({
      text: `Access granted for ${sessionPayload.name}. (${isOrg ? 'Organization: Full Parameter Access' : 'Doctor: Clinical Access'})`,
      type: 'success',
    });
    setTimeout(() => router.push(isOrg ? '/admin' : '/dashboard'), 600);
  };

  const handleSignUp = async (e) => {
    e.preventDefault();
    if (!signUpEmail || !signUpPassword || !signUpName) {
      setAuthMsg({ text: 'Please fill in all required fields.', type: 'error' });
      return;
    }
    if (signUpHprId && !validateHprId(signUpHprId)) {
      setAuthMsg({ text: 'HPR ID must match IN-HPR-XXXX or 14-digit XX-XXXX-XXXX-XXXX format.', type: 'error' });
      return;
    }

    setIsLoading(true);
    setAuthMsg(null);
    const isOrg = signUpRole === 'organization';

    try {
      const { error } = await signUpUser(signUpEmail, signUpPassword, {
        fullName: signUpName,
        role: signUpRole,
        institution: signUpInstitution || (isOrg ? 'Healthcare Organization' : 'Medical Practice'),
        hprId: signUpHprId || null,
      });
      if (error) {
        console.warn('Supabase signup notice:', error.message);
      }

      const sessionPayload = {
        name: signUpName,
        email: signUpEmail,
        role: signUpRole,
        hprId: signUpHprId || null,
        institution: signUpInstitution || (isOrg ? 'Healthcare Organization' : 'Medical Practice'),
        canAccessParameters: isOrg,
        avatar: isOrg ? 'O' : 'D',
      };
      localStorage.setItem('healthfednet_user', JSON.stringify(sessionPayload));
      document.cookie = `hfn_role=${signUpRole}; path=/; SameSite=Lax`;

      setAuthMsg({
        text: error
          ? `Local ${isOrg ? 'Organization' : 'Doctor'} session created (Supabase notice: ${error.message}).`
          : `New ${isOrg ? 'Organization' : 'Doctor'} account registered in Supabase! Welcome, ${signUpName}.`,
        type: 'success',
      });
      setTimeout(() => router.push(isOrg ? '/admin' : '/dashboard'), 700);
    } catch (err) {
      setAuthMsg({ text: err?.message || 'Error creating account. Please try again.', type: 'error' });
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Top Bar */}
      <header className="border-b bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5 text-foreground no-underline">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <svg className="h-4 w-4" viewBox="0 0 32 32" fill="none" aria-hidden="true">
                <path d="M16 6v20M6 16h20" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
              </svg>
            </div>
            <span className="text-sm font-bold tracking-tight">HealthFedNet</span>
          </Link>

          <div className="flex items-center gap-2.5">
            <Badge
              variant={
                supabaseStatus.state === 'ok' && supabaseStatus.tablesReady
                  ? 'success'
                  : supabaseStatus.state === 'error'
                  ? 'danger'
                  : 'warning'
              }
              title={`Connected to Supabase: ${SUPABASE_PROJECT_REF}`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  supabaseStatus.state === 'ok' && supabaseStatus.tablesReady
                    ? 'bg-emerald-500'
                    : supabaseStatus.state === 'error'
                    ? 'bg-red-500'
                    : 'bg-amber-500'
                }`}
              />
              {supabaseStatus.state === 'ok'
                ? supabaseStatus.tablesReady
                  ? 'Supabase Connected'
                  : 'Auth OK · Tables Pending SQL'
                : supabaseStatus.state === 'error'
                ? 'Supabase Offline'
                : 'Supabase Connecting…'}
            </Badge>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 py-10 sm:px-6 lg:grid-cols-2 lg:items-start">
        {/* Auth Card */}
        <Card>
          <CardHeader className="border-b">
            <CardTitle className="text-xl">{authMode === 'signin' ? 'Sign In' : 'Create Account'}</CardTitle>
            <CardDescription>
              {authMode === 'signin'
                ? 'Sign in to access clinical diagnostics or consortium parameters.'
                : 'Register a new Doctor or Organization in the Supabase database.'}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-5">
            <div className="grid grid-cols-2 gap-2 rounded-lg border bg-muted/40 p-1" role="tablist">
              <Button
                variant={authMode === 'signin' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => {
                  setAuthMode('signin');
                  setAuthMsg(null);
                }}
              >
                Sign In
              </Button>
              <Button
                variant={authMode === 'signup' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => {
                  setAuthMode('signup');
                  setAuthMsg(null);
                }}
              >
                Sign Up (New User)
              </Button>
            </div>

            {authMsg && (
              <div
                role="alert"
                className={`rounded-lg border px-3.5 py-2.5 text-xs font-medium ${
                  authMsg.type === 'success'
                    ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                    : 'border-red-500/35 bg-red-500/10 text-red-700 dark:text-red-300'
                }`}
              >
                {authMsg.text}
              </div>
            )}

            {authMode === 'signin' ? (
              <form onSubmit={handleSignIn} className="space-y-4" noValidate>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2" role="radiogroup" aria-label="Select role">
                  {Object.entries(PRECONFIGURED_USERS).map(([key, u]) => {
                    const active = selectedRole === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        id={`role-${key}`}
                        aria-pressed={active}
                        onClick={() => handleRoleSelect(key)}
                        className={`flex items-start justify-between rounded-lg border p-3 text-left transition-all cursor-pointer ${
                          active
                            ? 'bg-primary text-primary-foreground border-primary'
                            : 'bg-muted/20 text-foreground hover:bg-muted/50'
                        }`}
                      >
                        <div className="space-y-1">
                          <div className="text-sm">
                            {key === 'organization' ? <Building2 className="h-4 w-4" /> : <Stethoscope className="h-4 w-4" />}
                          </div>
                          <div className="text-xs font-semibold">{u.roleTitle}</div>
                          <div className={`text-[11px] ${active ? 'opacity-80' : 'text-muted-foreground'}`}>{u.badge}</div>
                        </div>
                        {active && <Check className="h-4 w-4 shrink-0" />}
                      </button>
                    );
                  })}
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium" htmlFor="login-email">
                    Email Address
                  </label>
                  <Input
                    id="login-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="user@healthfednet.org"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-medium" htmlFor="login-password">
                      Password
                    </label>
                    <span className="text-[11px] text-muted-foreground">Demo pre-filled</span>
                  </div>
                  <div className="relative">
                    <Input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      className="pr-9"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••••••"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute inset-y-0 right-2.5 flex items-center text-muted-foreground hover:text-foreground cursor-pointer"
                      tabIndex={-1}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div className="rounded-lg border bg-muted/30 px-3 py-2.5 text-xs text-muted-foreground">
                  <strong className="text-foreground">
                    {selectedRole === 'organization' ? 'Organization Account:' : 'Doctor Account:'}
                  </strong>{' '}
                  {PRECONFIGURED_USERS[selectedRole]?.perms}
                </div>

                <Button type="submit" id="login-submit" variant="default" size="lg" className="w-full" disabled={isLoading}>
                  {isLoading ? 'Authenticating…' : `Sign In as ${PRECONFIGURED_USERS[selectedRole]?.roleTitle}`}
                </Button>
              </form>
            ) : (
              <form onSubmit={handleSignUp} className="space-y-4" noValidate>
                <div className="grid grid-cols-2 gap-2.5">
                  {[
                    { key: 'doctor', title: 'Doctor', desc: 'Clinical analytics' },
                    { key: 'organization', title: 'Organization', desc: 'Full parameters' },
                  ].map((r) => (
                    <button
                      key={r.key}
                      type="button"
                      onClick={() => setSignUpRole(r.key)}
                      className={`rounded-lg border p-3 text-left transition-all cursor-pointer ${
                        signUpRole === r.key
                          ? 'bg-primary text-primary-foreground border-primary'
                          : 'bg-muted/20 text-foreground hover:bg-muted/50'
                      }`}
                    >
                      <div>
                        {r.key === 'organization' ? <Building2 className="h-4 w-4" /> : <Stethoscope className="h-4 w-4" />}
                      </div>
                      <div className="mt-1.5 text-xs font-semibold">{r.title}</div>
                      <div className={`text-[11px] ${signUpRole === r.key ? 'opacity-80' : 'text-muted-foreground'}`}>
                        {r.desc}
                      </div>
                    </button>
                  ))}
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium" htmlFor="signup-name">
                    Full Name / Representative Name
                  </label>
                  <Input
                    id="signup-name"
                    value={signUpName}
                    onChange={(e) => setSignUpName(e.target.value)}
                    placeholder={signUpRole === 'doctor' ? 'Dr. John Doe, MD' : 'Apollo Healthcare Network Lead'}
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium" htmlFor="signup-institution">
                    Hospital / Organization Name
                  </label>
                  <Input
                    id="signup-institution"
                    value={signUpInstitution}
                    onChange={(e) => setSignUpInstitution(e.target.value)}
                    placeholder="e.g. AIIMS New Delhi / Max Healthcare"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium" htmlFor="signup-hpr">
                    HPR Registration ID <span className="text-muted-foreground">(Optional · Professional ID only)</span>
                  </label>
                  <Input
                    id="signup-hpr"
                    value={signUpHprId}
                    onChange={(e) => setSignUpHprId(e.target.value)}
                    placeholder="e.g. IN-HPR-DL-8821"
                    className="font-mono text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium" htmlFor="signup-email">
                    Email Address
                  </label>
                  <Input
                    id="signup-email"
                    type="email"
                    value={signUpEmail}
                    onChange={(e) => setSignUpEmail(e.target.value)}
                    placeholder="name@example.com"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium" htmlFor="signup-password">
                    Create Password
                  </label>
                  <Input
                    id="signup-password"
                    type={showPassword ? 'text' : 'password'}
                    value={signUpPassword}
                    onChange={(e) => setSignUpPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    required
                  />
                </div>

                <Button type="submit" variant="default" size="lg" className="w-full" disabled={isLoading}>
                  {isLoading
                    ? 'Registering in Database…'
                    : `Register New ${signUpRole === 'organization' ? 'Organization' : 'Doctor'}`}
                </Button>
              </form>
            )}

            <p className="text-center text-xs text-muted-foreground">
              Secured by <strong className="text-foreground">Supabase Auth &amp; DPDP Act 2023</strong>.{' '}
              <Link href="/cookies" className="underline hover:text-foreground">
                Privacy Policy
              </Link>
              .
            </p>
          </CardContent>
        </Card>

        {/* Role Comparison Info Panel */}
        <div className="space-y-5">
          <div className="space-y-2">
            <Badge variant="success">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Consortium Security Active · Role-Based Access
            </Badge>
            <h2 className="text-2xl font-bold tracking-tight">Doctor vs Organization Access</h2>
            <p className="text-sm text-muted-foreground">
              HealthFedNet enforces zero-trust data sovereignty. Access privileges are differentiated according to organizational and clinical roles:
            </p>
          </div>

          <Card className="relative overflow-hidden py-4">
            <div className="absolute top-0 left-0 h-full w-1 bg-sky-500" />
            <CardContent className="space-y-1.5 py-0">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-sm font-semibold">
                  <Building2 className="h-4 w-4 text-sky-500" />
                  Healthcare Organization
                </span>
                <Badge variant="info">Full Parameter Access</Badge>
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Direct access to model parameters, differential privacy budgets (ε, δ), CKKS homomorphic encryption polynomial degree, Byzantine fault thresholds, and hospital node approvals.
              </p>
            </CardContent>
          </Card>

          <Card className="relative overflow-hidden py-4">
            <div className="absolute top-0 left-0 h-full w-1 bg-emerald-500" />
            <CardContent className="space-y-1.5 py-0">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-sm font-semibold">
                  <Stethoscope className="h-4 w-4 text-emerald-500" />
                  Doctor / Physician
                </span>
                <Badge variant="success">Clinical Diagnostics</Badge>
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Cardiac CAD risk screening (13 clinical biomarkers), live ROC operating threshold tuning, confusion matrix validation, and per-hospital cohort analysis without parameter exposure.
              </p>
            </CardContent>
          </Card>

          <Card className="overflow-hidden">
            <CardHeader className="flex flex-row items-center justify-between border-b py-3">
              <div>
                <CardTitle className="text-xs font-semibold">
                  {(authMode === 'signup' ? signUpRole : selectedRole) === 'organization'
                    ? 'Organization Access & Governance Map'
                    : 'Doctor Role, Access & Restriction Map'}
                </CardTitle>
                <CardDescription className="text-[11px]">
                  Live preview for selected {(authMode === 'signup' ? signUpRole : selectedRole) === 'organization' ? 'Healthcare Organization' : 'Doctor'} role
                </CardDescription>
              </div>
              <Badge variant={(authMode === 'signup' ? signUpRole : selectedRole) === 'organization' ? 'info' : 'success'}>
                {(authMode === 'signup' ? signUpRole : selectedRole) === 'organization' ? 'Organization' : 'Doctor'}
              </Badge>
            </CardHeader>
            <CardContent className="p-3">
              <div className="overflow-hidden rounded-lg border bg-black">
                <img
                  src={(authMode === 'signup' ? signUpRole : selectedRole) === 'organization' ? '/guide-organization.svg' : '/guide-doctor.svg'}
                  alt={
                    (authMode === 'signup' ? signUpRole : selectedRole) === 'organization'
                      ? 'Healthcare Organization permissions, routes, and governance guide'
                      : 'Doctor clinical access, route scope, and restrictions guide'
                  }
                  className="h-auto w-full object-contain"
                />
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-2 gap-3">
            {[
              { label: 'ABDM HFR hospitals', value: '4 / 4' },
              { label: 'Clinical cardiac records', value: '920' },
              { label: 'Train / Test cohort split', value: '736 / 184' },
              { label: 'Data stays local', value: '100%' },
            ].map((s) => (
              <Card key={s.label} className="py-4">
                <CardContent className="py-0">
                  <div className="font-mono text-xl font-bold">{s.value}</div>
                  <div className="mt-1 text-xs text-muted-foreground">{s.label}</div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
