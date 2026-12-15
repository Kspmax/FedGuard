import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { SESSION_COOKIE_NAME, signSessionToken } from '@/lib/apiAuth';

const PORTAL_ACCOUNTS = {
  'doctor@healthfednet.org': {
    password: process.env.DEMO_DOCTOR_PASSWORD || 'DoctorPassword2026!',
    name: 'Dr. Aarav Patel, MD',
    role: 'doctor',
    institution: 'Apollo Hospitals Clinical Cardiology',
    canAccessParameters: false,
    avatar: 'D',
  },
  'org@healthfednet.org': {
    password: process.env.DEMO_ORG_PASSWORD || 'OrgPassword2026!',
    name: 'AIIMS & ICMR Consortium Governance',
    role: 'organization',
    institution: 'All India Institute of Medical Sciences (AIIMS)',
    canAccessParameters: true,
    avatar: 'O',
  },
};

export async function POST(req) {
  const body = await req.json().catch(() => ({}));
  const email = String(body.email || '').trim().toLowerCase();
  const password = String(body.password || '');
  const accessToken = body.accessToken ? String(body.accessToken) : null;

  let userProfile = null;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (url && anon) {
    try {
      const supabase = createClient(url, anon);
      if (accessToken) {
        const { data, error } = await supabase.auth.getUser(accessToken);
        if (!error && data?.user) {
          const meta = data.user.user_metadata || {};
          const role = meta.role || 'doctor';
          userProfile = {
            email: data.user.email,
            name: meta.full_name || data.user.email,
            role,
            institution: meta.institution || 'Clinical Partner',
            canAccessParameters: role === 'organization' || meta.can_access_parameters === true,
            avatar: role === 'organization' ? 'O' : 'D',
            authSource: 'supabase',
          };
        }
      } else if (email && password) {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (!error && data?.user) {
          const meta = data.user.user_metadata || {};
          const role = meta.role || 'doctor';
          userProfile = {
            email: data.user.email,
            name: meta.full_name || data.user.email,
            role,
            institution: meta.institution || 'Clinical Partner',
            canAccessParameters: role === 'organization' || meta.can_access_parameters === true,
            avatar: role === 'organization' ? 'O' : 'D',
            authSource: 'supabase',
          };
        }
      }
    } catch {}
  }

  if (!userProfile && email && password && PORTAL_ACCOUNTS[email]) {
    const account = PORTAL_ACCOUNTS[email];
    if (account.password === password) {
      userProfile = {
        email,
        name: account.name,
        role: account.role,
        institution: account.institution,
        canAccessParameters: account.canAccessParameters,
        avatar: account.avatar,
        authSource: 'portal',
      };
    }
  }

  if (!userProfile) {
    return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
  }

  const token = signSessionToken(userProfile);
  const res = NextResponse.json({ user: userProfile });
  const isProd = process.env.NODE_ENV === 'production';

  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    path: '/',
    maxAge: 60 * 60 * 24,
  });
  res.cookies.set('hfn_role', userProfile.role, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    path: '/',
    maxAge: 60 * 60 * 24,
  });
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE_NAME, '', { path: '/', maxAge: 0 });
  res.cookies.set('hfn_role', '', { path: '/', maxAge: 0 });
  return res;
}
