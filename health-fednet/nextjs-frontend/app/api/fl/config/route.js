import { NextResponse } from 'next/server';
import { getHydratedFlCoordinator, proxyFastApi } from '@/lib/flEngine';
import { requireOrgAuth } from '@/lib/apiAuth';

export const dynamic = 'force-dynamic';

export async function GET() {
  const remote = await proxyFastApi('/config', 'GET');
  if (remote?.strategy) return NextResponse.json(remote);
  const coord = await getHydratedFlCoordinator();
  return NextResponse.json(coord.config);
}

export async function POST(req) {
  const auth = await requireOrgAuth(req);
  if (!auth.ok) return auth.response;

  const body = await req.json();
  const remote = await proxyFastApi('/config', 'POST', body);
  if (remote?.strategy) return NextResponse.json(remote);

  const coord = await getHydratedFlCoordinator();
  const updated = coord.updateConfig(body);
  await coord.persistState();
  return NextResponse.json(updated);
}
