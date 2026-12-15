import { NextResponse } from 'next/server';
import { getHydratedFlCoordinator, proxyFastApi } from '@/lib/flEngine';
import { requireOrgAuth } from '@/lib/apiAuth';

export const dynamic = 'force-dynamic';

export async function POST(req) {
  const auth = await requireOrgAuth(req);
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => ({}));
  const action = body.action || 'next-round';
  const count = Math.min(10, Math.max(1, Number(body.count) || 1));

  if (action === 'next-round') {
    const remote = await proxyFastApi('/training/next-round', 'POST');
    if (remote?.nodes) return NextResponse.json({ ...remote, engine: 'python-fastapi-uci-fl' });
    const coord = await getHydratedFlCoordinator();
    coord.isPaused = false;
    coord.isStopped = false;
    const state = coord.executeRound();
    await coord.persistState();
    return NextResponse.json(state);
  }

  if (action === 'run-batch') {
    const coord = await getHydratedFlCoordinator();
    coord.isPaused = false;
    coord.isStopped = false;
    let state = coord.getState();
    for (let i = 0; i < count; i++) {
      state = coord.executeRound();
      if (state.status === 'budget_exhausted' || state.status === 'stopped') break;
    }
    await coord.persistState();
    return NextResponse.json(state);
  }

  if (action === 'pause') {
    const remote = await proxyFastApi('/training/pause', 'POST');
    if (remote?.nodes) return NextResponse.json(remote);
    const coord = await getHydratedFlCoordinator();
    coord.isPaused = true;
    coord.appendAudit('WARN', `Training paused at Round ${coord.round}`);
    await coord.persistState();
    return NextResponse.json(coord.getState());
  }

  if (action === 'resume') {
    const remote = await proxyFastApi('/training/resume', 'POST');
    if (remote?.nodes) return NextResponse.json(remote);
    const coord = await getHydratedFlCoordinator();
    coord.isPaused = false;
    coord.appendAudit('INFO', `Training resumed from Round ${coord.round}`);
    await coord.persistState();
    return NextResponse.json(coord.getState());
  }

  if (action === 'stop') {
    const remote = await proxyFastApi('/training/stop', 'POST');
    if (remote?.nodes) return NextResponse.json(remote);
    const coord = await getHydratedFlCoordinator();
    coord.isStopped = true;
    coord.isPaused = false;
    coord.appendAudit('WARN', `Training stopped at Round ${coord.round}`);
    await coord.persistState();
    return NextResponse.json(coord.getState());
  }

  if (action === 'reset') {
    const remote = await proxyFastApi('/training/reset', 'POST');
    if (remote?.nodes) return NextResponse.json(remote);
    const coord = await getHydratedFlCoordinator();
    const state = coord.reset();
    await coord.persistState();
    return NextResponse.json(state);
  }

  return NextResponse.json({ error: `Unknown training action: ${action}` }, { status: 400 });
}
