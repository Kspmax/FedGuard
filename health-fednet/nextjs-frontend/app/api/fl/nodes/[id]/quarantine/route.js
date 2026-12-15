import { NextResponse } from 'next/server';
import { getHydratedFlCoordinator, proxyFastApi } from '@/lib/flEngine';
import { requireOrgAuth } from '@/lib/apiAuth';

export const dynamic = 'force-dynamic';

export async function POST(req, context) {
  const auth = await requireOrgAuth(req);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const remote = await proxyFastApi(`/nodes/${encodeURIComponent(id)}/quarantine`, 'POST');
  if (remote?.id) return NextResponse.json(remote);

  const coord = await getHydratedFlCoordinator();
  const updated = coord.toggleQuarantine(id);
  if (!updated) {
    return NextResponse.json({ error: 'Hospital node not found' }, { status: 404 });
  }
  await coord.persistState();
  return NextResponse.json(updated);
}
