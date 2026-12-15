import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export const SESSION_COOKIE_NAME = 'hfn_session';

function getSigningSecret() {
  const base =
    process.env.SESSION_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    'healthfednet-dev-secret-change-in-prod';
  return crypto.createHash('sha256').update(`hfn-hmac:${base}`).digest('hex');
}

export function signSessionToken(payload) {
  const exp = Date.now() + 24 * 60 * 60 * 1000;
  const data = Buffer.from(JSON.stringify({ ...payload, exp })).toString('base64url');
  const sig = crypto.createHmac('sha256', getSigningSecret()).update(data).digest('hex');
  return `${data}.${sig}`;
}

export function verifySessionToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [data, sig] = token.split('.');
  if (!data || !sig) return null;
  const expected = crypto.createHmac('sha256', getSigningSecret()).update(data).digest('hex');
  try {
    const a = Buffer.from(sig, 'hex');
    const b = Buffer.from(expected, 'hex');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const parsed = JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
    if (!parsed?.exp || Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function getVerifiedUser(request) {
  const authHeader = request.headers.get('authorization') || '';
  if (authHeader.startsWith('Bearer ')) {
    const jwt = authHeader.slice(7).trim();
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (url && anon && jwt) {
      try {
        const client = createClient(url, anon);
        const { data, error } = await client.auth.getUser(jwt);
        if (!error && data?.user) {
          const meta = data.user.user_metadata || {};
          return {
            email: data.user.email,
            name: meta.full_name || data.user.email,
            role: meta.role || 'doctor',
            institution: meta.institution || 'Clinical Partner',
            canAccessParameters: meta.role === 'organization' || meta.can_access_parameters === true,
          };
        }
      } catch {}
    }
  }

  const cookieToken = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(cookieToken);
}

export async function requireOrgAuth(request) {
  const user = await getVerifiedUser(request);
  if (!user) {
    return {
      ok: false,
      response: NextResponse.json({ error: 'Authentication required. Please sign in.' }, { status: 401 }),
    };
  }
  const isOrg = user.role === 'organization' || user.role === 'admin' || user.canAccessParameters === true;
  if (!isOrg) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'Forbidden: Organization governance permissions required.' },
        { status: 403 }
      ),
    };
  }
  return { ok: true, user };
}
