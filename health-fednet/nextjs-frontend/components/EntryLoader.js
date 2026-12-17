'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';

const LOADING_STAGES = [
  'Connecting federated hospital gateways…',
  'Verifying Differential Privacy & SHA-256 chains…',
  'Hydrating global cardiac screening model…',
  'Consortium workspace ready',
];

/**
 * Branded website entry preloader featuring a federated topology graphic,
 * live sweeping cardiac ECG waveform, and staged ~2.75s initialization progress.
 */
export default function EntryLoader() {
  const prefersReducedMotion = useReducedMotion();
  const [visible, setVisible] = useState(true);
  const [stageIdx, setStageIdx] = useState(0);
  const [percent, setPercent] = useState(0);

  useEffect(() => {
    if (prefersReducedMotion) {
      setPercent(100);
      setStageIdx(3);
      const t = window.setTimeout(() => setVisible(false), 320);
      return () => window.clearTimeout(t);
    }

    const totalMs = 2750;
    const t0 = performance.now();
    let rafId = null;

    const tick = (now) => {
      const elapsed = now - t0;
      const ratio = Math.min(1, elapsed / (totalMs - 250));
      // Smooth easeOutQuart progression 0 -> 100
      const eased = 1 - Math.pow(1 - ratio, 3);
      setPercent(Math.round(eased * 100));

      if (ratio < 0.34) setStageIdx(0);
      else if (ratio < 0.68) setStageIdx(1);
      else if (ratio < 0.96) setStageIdx(2);
      else setStageIdx(3);

      if (elapsed < totalMs) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        setPercent(100);
        setStageIdx(3);
        setVisible(false);
      }
    };

    rafId = window.requestAnimationFrame(tick);

    const onKeyDown = (e) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        setVisible(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [prefersReducedMotion]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="fedguard-entry-loader"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.015 }}
          transition={{ duration: prefersReducedMotion ? 0.15 : 0.45, ease: [0.22, 1, 0.36, 1] }}
          onClick={() => setVisible(false)}
          className="fixed inset-0 z-[120] flex flex-col items-center justify-center bg-[linear-gradient(180deg,#ffffff_0%,#faf6ef_48%,#f3ece0_100%)] dark:bg-none dark:bg-[#09090b] text-foreground select-none cursor-pointer px-4"
          role="status"
          aria-live="polite"
          aria-label="Loading FedGuard"
        >
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="flex w-full max-w-sm flex-col items-center gap-6 text-center"
          >
            {/* Federated Hospital Topology & Shield Graphic */}
            <div className="relative flex h-44 w-56 items-center justify-center">
              <svg viewBox="0 0 240 180" className="h-full w-full overflow-visible" fill="none" aria-hidden="true">
                {/* Outer & inner rotating federated rings */}
                <motion.circle
                  cx="120"
                  cy="90"
                  r="72"
                  stroke="currentColor"
                  strokeOpacity="0.12"
                  strokeWidth="1"
                  strokeDasharray="4 6"
                  animate={prefersReducedMotion ? undefined : { rotate: 360 }}
                  transition={{ duration: 24, repeat: Infinity, ease: 'linear' }}
                  style={{ originX: '120px', originY: '90px' }}
                />
                <motion.circle
                  cx="120"
                  cy="90"
                  r="50"
                  stroke="#10B981"
                  strokeOpacity="0.28"
                  strokeWidth="1.2"
                  strokeDasharray="10 6"
                  animate={prefersReducedMotion ? undefined : { rotate: -360 }}
                  transition={{ duration: 16, repeat: Infinity, ease: 'linear' }}
                  style={{ originX: '120px', originY: '90px' }}
                />

                {/* Animated encrypted gradient links from 4 hospital corners to center FedGuard shield */}
                {[
                  'M42 36 L102 78',
                  'M198 36 L138 78',
                  'M42 144 L102 102',
                  'M198 144 L138 102',
                ].map((d, idx) => (
                  <g key={d}>
                    <path d={d} stroke="currentColor" strokeOpacity="0.14" strokeWidth="1.2" />
                    <motion.path
                      d={d}
                      stroke={idx % 2 === 0 ? '#10B981' : '#0EA5E9'}
                      strokeWidth="1.7"
                      strokeLinecap="round"
                      strokeDasharray="8 28"
                      initial={{ strokeDashoffset: 36 }}
                      animate={prefersReducedMotion ? undefined : { strokeDashoffset: [36, 0] }}
                      transition={{ duration: 1.35, repeat: Infinity, ease: 'linear', delay: idx * 0.18 }}
                    />
                  </g>
                ))}

                {/* 4 Peripheral Hospital Node Badges */}
                {[
                  { cx: 42, cy: 36, label: 'N1' },
                  { cx: 198, cy: 36, label: 'N2' },
                  { cx: 42, cy: 144, label: 'N3' },
                  { cx: 198, cy: 144, label: 'N4' },
                ].map((node, i) => (
                  <g key={node.label}>
                    <motion.circle
                      cx={node.cx}
                      cy={node.cy}
                      r="14"
                      fill="var(--card)"
                      stroke="currentColor"
                      strokeOpacity="0.22"
                      strokeWidth="1.2"
                      initial={prefersReducedMotion ? false : { scale: 0.7, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ duration: 0.35, delay: 0.1 + i * 0.08 }}
                    />
                    <circle
                      cx={node.cx}
                      cy={node.cy}
                      r="4"
                      fill={i % 2 === 0 ? '#10B981' : '#0EA5E9'}
                    />
                  </g>
                ))}
              </svg>

              {/* Central FedGuard Shield Emblem */}
              <div className="absolute flex h-16 w-16 items-center justify-center">
                {!prefersReducedMotion && (
                  <motion.span
                    initial={{ scale: 0.9, opacity: 0.45 }}
                    animate={{ scale: [0.95, 1.32, 1.42], opacity: [0.45, 0.12, 0] }}
                    transition={{ duration: 1.6, repeat: Infinity, ease: 'easeOut' }}
                    className="absolute inset-0 rounded-2xl border border-emerald-500/50"
                    aria-hidden="true"
                  />
                )}
                <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl border border-border bg-primary text-primary-foreground shadow-lg">
                  <svg className="h-8 w-8" viewBox="0 0 32 32" fill="none" aria-hidden="true">
                    <path
                      d="M16 4.5L25.5 8.5V15.4C25.5 21.5 21.4 26.2 16 28C10.6 26.2 6.5 21.5 6.5 15.4V8.5L16 4.5Z"
                      fill="currentColor"
                      fillOpacity="0.12"
                      stroke="currentColor"
                      strokeOpacity="0.5"
                      strokeWidth="1.5"
                      strokeLinejoin="round"
                    />
                    <motion.path
                      d="M8.2 16.5H12L14 11.2L16.5 21.5L18.8 14.3L20.4 16.5H23.8"
                      stroke="#10B981"
                      strokeWidth="2.1"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      initial={prefersReducedMotion ? { pathLength: 1 } : { pathLength: 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ duration: 1.1, ease: 'easeInOut' }}
                    />
                    <circle cx="16" cy="4.5" r="1.6" fill="#10B981" />
                  </svg>
                </div>
              </div>
            </div>

            {/* Wordmark & Subtitle */}
            <div className="space-y-1">
              <div className="text-xl font-bold tracking-tight">FedGuard</div>
              <p className="text-xs text-muted-foreground">
                Zero-Egress Federated Cardiac AI Network
              </p>
            </div>

            {/* Live Sweeping Cardiac ECG Monitor Trace */}
            <div className="w-64 rounded-xl border bg-card/90 px-3 py-2 shadow-xs">
              <svg viewBox="0 0 260 40" className="h-8 w-full" fill="none" aria-hidden="true">
                <line x1="0" y1="22" x2="260" y2="22" stroke="currentColor" strokeOpacity="0.08" strokeDasharray="3 3" />
                <motion.path
                  d="M0 22 H44 L52 19 L58 22 H78 L86 22 L92 9 L98 34 L104 14 L110 22 H152 L160 19 L166 22 H188 L194 22 L200 10 L206 33 L212 15 L218 22 H260"
                  stroke="#10B981"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={prefersReducedMotion ? { pathLength: 1 } : { pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: prefersReducedMotion ? 0.05 : 2.1, ease: 'easeInOut' }}
                />
              </svg>
            </div>

            {/* Progress Hairline, Percentage & Staged Status */}
            <div className="w-64 space-y-2">
              <div className="flex items-center justify-between font-mono text-[11px] text-muted-foreground tabular-nums">
                <span className="truncate pr-2 text-left">{LOADING_STAGES[stageIdx]}</span>
                <span className="shrink-0 font-semibold text-foreground">{percent}%</span>
              </div>
              <div className="h-1 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-sky-500 transition-[width] duration-75 ease-out"
                  style={{ width: `${percent}%` }}
                />
              </div>
              <div className="pt-1 text-[10px] text-muted-foreground/75">
                Click anywhere or press Esc to skip
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
