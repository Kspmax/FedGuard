import { NextResponse } from 'next/server';
import { getFlCoordinator, proxyFastApi } from '@/lib/flEngine';

export const dynamic = 'force-dynamic';

export async function POST(_req, context) {
  const { id } = await context.params;
  const remote = await proxyFastApi(`/nodes/${encodeURIComponent(id)}/quarantine`, 'POST');
  if (remote?.id) return NextResponse.json(remote);

  const updated = getFlCoordinator().toggleQuarantine(id);
  if (!updated) {
    return NextResponse.json({ error: 'Hospital node not found' }, { status: 404 });
  }
  return NextResponse.json(updated);
}
