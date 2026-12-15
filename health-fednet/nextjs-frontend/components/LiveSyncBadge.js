'use client';

import { RefreshCw } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * Compact real-time telemetry synchronization indicator with latency & manual Sync trigger.
 */
export function LiveSyncBadge({
  isSyncing = false,
  lastSyncedAt = null,
  latencyMs = null,
  syncError = null,
  autoEnabled = true,
  onSyncNow,
  onToggleAuto,
  className,
}) {
  const dotClass = syncError
    ? 'bg-red-500'
    : isSyncing
    ? 'bg-amber-500 animate-ping'
    : autoEnabled
    ? 'bg-emerald-500 animate-pulse'
    : 'bg-zinc-400';

  return (
    <div
      className={cn(
        'inline-flex flex-wrap items-center gap-1.5 rounded-lg border bg-background/80 px-2.5 py-1 text-[11px] font-medium text-muted-foreground',
        className
      )}
    >
      <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full', dotClass)} />
      <span className="font-semibold text-foreground">
        {syncError ? 'Sync Delayed' : autoEnabled ? 'Live Sync' : 'Manual Sync'}
      </span>
      <span className="font-mono tabular-nums">
        {lastSyncedAt ? `· ${lastSyncedAt}` : '· Connecting'}
        {latencyMs !== null ? ` (${latencyMs}ms)` : ''}
      </span>

      {onToggleAuto && (
        <button
          type="button"
          onClick={onToggleAuto}
          className="ml-0.5 rounded border px-1.5 py-0.5 text-[10px] font-semibold text-foreground hover:bg-muted cursor-pointer"
          title={autoEnabled ? 'Pause background auto-sync' : 'Enable live auto-sync'}
        >
          {autoEnabled ? 'Auto' : 'Off'}
        </button>
      )}

      {onSyncNow && (
        <button
          type="button"
          onClick={onSyncNow}
          disabled={isSyncing}
          aria-label="Sync live telemetry now"
          className="rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-50 cursor-pointer"
          title="Sync now"
        >
          <RefreshCw className={cn('h-3 w-3', isSyncing && 'animate-spin')} />
        </button>
      )}
    </div>
  );
}
