import { NextResponse } from 'next/server';
import { getFlCoordinator, proxyFastApi } from '@/lib/flEngine';

export const dynamic = 'force-dynamic';

export async function POST(req, context) {
  const { id } = await context.params;
  const body = await req.json().catch(() => ({}));
  const revoked = Boolean(body?.revoked);

  const remote = await proxyFastApi(`/consent/${encodeURIComponent(id)}`, 'POST', { revoked });
  if (remote?.id) return NextResponse.json(remote);

  const updated = getFlCoordinator().setConsent(id, revoked);
  if (!updated) {
    return NextResponse.json({ error: 'Hospital node not found' }, { status: 404 });
  }
  return NextResponse.json(updated);
}
