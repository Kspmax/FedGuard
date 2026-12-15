'use client';

import { useState, useEffect, useCallback, useRef } from 'react';

/**
 * Shared visibility-aware real-time polling hook.
 * Measures exact round-trip latency, suspends intervals when the tab is hidden,
 * and triggers an immediate catch-up sync upon foreground return.
 */
export function useLiveSync(fetcher, { intervalMs = 5000, enabled = true } = {}) {
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState(null);
  const [latencyMs, setLatencyMs] = useState(null);
  const [syncError, setSyncError] = useState(null);

  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  const inFlightRef = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const syncNow = useCallback(async () => {
    if (inFlightRef.current || typeof fetcherRef.current !== 'function') return;
    inFlightRef.current = true;
    if (mountedRef.current) setIsSyncing(true);

    const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    try {
      await fetcherRef.current();
      const elapsed = Math.max(1, Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0));
      if (mountedRef.current) {
        setLatencyMs(elapsed);
        setLastSyncedAt(new Date().toTimeString().slice(0, 8));
        setSyncError(null);
      }
    } catch (err) {
      if (mountedRef.current) {
        setSyncError(err?.message || 'Sync interrupted');
      }
    } finally {
      inFlightRef.current = false;
      if (mountedRef.current) setIsSyncing(false);
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;

    syncNow();
    if (!intervalMs || intervalMs <= 0) return;

    const timer = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      syncNow();
    }, intervalMs);

    const handleVisibility = () => {
      if (typeof document !== 'undefined' && !document.hidden) {
        syncNow();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [enabled, intervalMs, syncNow]);

  return {
    isSyncing,
    lastSyncedAt,
    latencyMs,
    syncError,
    syncNow,
  };
}
