'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff } from 'lucide-react';
import { supabase, signUpUser } from '../../lib/supabase';
import { validateHprId } from '../../lib/fhir';
import ThemeToggle from '@/components/ThemeToggle';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

const PRECONFIGURED_USERS = {
  doctor: {
    email: 'doctor@healthfednet.org',
    password: 'DoctorPassword2026!',
    label: 'Doctor',
  },
  organization: {
    email: 'org@healthfednet.org',
    password: 'OrgPassword2026!',
    label: 'Organization',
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

    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (session?.user) {
        try {
          await fetch('/api/auth/session', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ accessToken: session.access_token }),
          });
        } catch {}
        const isOrg = session.user.user_metadata?.role === 'organization';
        const redirect = session.user.user_metadata?.redirect_path || (isOrg ? '/admin' : '/dashboard');
        const name = session.user.user_metadata?.full_name || session.user.email;
        setAuthMsg({ text: `Welcome back, ${name}. Redirecting…`, type: 'success' });
        setTimeout(() => router.push(redirect), 500);
      }
    });
  }, [router, handleRoleSelect]);

  const handleSignIn = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setAuthMsg(null);

    try {
      const res = await fetch('/api/auth/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.user) {
        setAuthMsg({ text: data?.error || 'Invalid email or password.', type: 'error' });
        setIsLoading(false);
        return;
      }

      const liveUser = data.user;
      localStorage.setItem('healthfednet_user', JSON.stringify(liveUser));
      setAuthMsg({
        text: `Signed in as ${liveUser.name} (${liveUser.role.toUpperCase()}). Redirecting…`,
        type: 'success',
      });
      setTimeout(() => router.push(liveUser.role === 'organization' ? '/admin' : '/dashboard'), 450);
    } catch {
      setAuthMsg({ text: 'Authentication request failed. Please try again.', type: 'error' });
      setIsLoading(false);
    }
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
      const { data, error } = await signUpUser(signUpEmail, signUpPassword, {
        fullName: signUpName,
        role: signUpRole,
        institution: signUpInstitution || (isOrg ? 'Healthcare Organization' : 'Medical Practice'),
        hprId: signUpHprId || null,
      });
      if (error) {
        setAuthMsg({ text: error.message || 'Sign-up failed.', type: 'error' });
        setIsLoading(false);
        return;
      }

      if (data?.session?.access_token) {
        await fetch('/api/auth/session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ accessToken: data.session.access_token }),
        });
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
        setAuthMsg({
          text: `Registered ${isOrg ? 'Organization' : 'Doctor'} account in Supabase. Redirecting…`,
          type: 'success',
        });
        setTimeout(() => router.push(isOrg ? '/admin' : '/dashboard'), 600);
      } else {
        setAuthMsg({
          text: 'Account created in Supabase! Please check your email to confirm, then sign in.',
          type: 'success',
        });
        setIsLoading(false);
      }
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
            <span className="text-sm font-bold tracking-tight">FedGuard</span>
          </Link>

          <div className="flex items-center gap-2">
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto flex max-w-sm flex-col justify-center px-4 py-10 sm:py-16">
        <Card className="w-full">
          <CardHeader className="border-b">
            <CardTitle className="text-lg">{authMode === 'signin' ? 'Sign In' : 'Create Account'}</CardTitle>
            <CardDescription className="text-xs">
              {authMode === 'signin'
                ? 'Sign in to FedGuard.'
                : 'Register a Doctor or Organization account.'}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-1.5 rounded-lg border bg-muted/40 p-1" role="tablist">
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
                Sign Up
              </Button>
            </div>

            {authMsg && (
              <div
                role="alert"
                className={`rounded-lg border px-3 py-2 text-xs font-medium ${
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
                <div className="space-y-1.5">
                  <span className="block text-[11px] font-medium text-muted-foreground">Account Role</span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {Object.entries(PRECONFIGURED_USERS).map(([key, u]) => (
                      <button
                        key={key}
                        type="button"
                        id={`role-${key}`}
                        onClick={() => handleRoleSelect(key)}
                        className={`rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                          selectedRole === key
                            ? 'border-primary bg-primary text-primary-foreground'
                            : 'bg-muted/20 text-muted-foreground hover:bg-muted/50 hover:text-foreground'
                        }`}
                      >
                        {u.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium" htmlFor="login-email">
                    Email
                  </label>
                  <Input
                    id="login-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@hospital.org"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium" htmlFor="login-password">
                    Password
                  </label>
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

                <Button type="submit" id="login-submit" variant="default" size="md" className="w-full" disabled={isLoading}>
                  {isLoading ? 'Signing in…' : `Sign In as ${PRECONFIGURED_USERS[selectedRole]?.label || 'User'}`}
                </Button>
              </form>
            ) : (
              <form onSubmit={handleSignUp} className="space-y-3.5" noValidate>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { key: 'doctor', title: 'Doctor' },
                    { key: 'organization', title: 'Organization' },
                  ].map((r) => (
                    <button
                      key={r.key}
                      type="button"
                      onClick={() => setSignUpRole(r.key)}
                      className={`rounded-lg border px-3 py-2 text-center text-xs font-medium transition-colors cursor-pointer ${
                        signUpRole === r.key
                          ? 'bg-primary text-primary-foreground border-primary'
                          : 'bg-muted/20 text-foreground hover:bg-muted/50'
                      }`}
                    >
                      {r.title}
                    </button>
                  ))}
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium" htmlFor="signup-name">
                    Full Name
                  </label>
                  <Input
                    id="signup-name"
                    value={signUpName}
                    onChange={(e) => setSignUpName(e.target.value)}
                    placeholder="Dr. Aarav Patel"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium" htmlFor="signup-institution">
                    Hospital / Organization
                  </label>
                  <Input
                    id="signup-institution"
                    value={signUpInstitution}
                    onChange={(e) => setSignUpInstitution(e.target.value)}
                    placeholder="AIIMS New Delhi"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium" htmlFor="signup-hpr">
                    HPR ID <span className="text-muted-foreground">(Optional)</span>
                  </label>
                  <Input
                    id="signup-hpr"
                    value={signUpHprId}
                    onChange={(e) => setSignUpHprId(e.target.value)}
                    placeholder="IN-HPR-DL-8821"
                    className="font-mono text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium" htmlFor="signup-email">
                    Email
                  </label>
                  <Input
                    id="signup-email"
                    type="email"
                    value={signUpEmail}
                    onChange={(e) => setSignUpEmail(e.target.value)}
                    placeholder="name@hospital.org"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium" htmlFor="signup-password">
                    Password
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

                <Button type="submit" variant="default" size="md" className="w-full" disabled={isLoading}>
                  {isLoading ? 'Creating account…' : 'Create Account'}
                </Button>
              </form>
            )}

            <p className="pt-1 text-center text-xs text-muted-foreground">
              <Link href="/cookies" className="hover:text-foreground">
                Privacy
              </Link>
              {' · '}
              <Link href="/" className="hover:text-foreground">
                Home
              </Link>
            </p>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
