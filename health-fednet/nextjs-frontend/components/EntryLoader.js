'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';

/**
 * Refined clinical entry loading overlay for initial website entry.
 * Renders once on hard mount in RootLayout and fades out cleanly once initialized.
 */
export default function EntryLoader() {
  const prefersReducedMotion = useReducedMotion();
  const [visible, setVisible] = useState(true);
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const phaseTimer = window.setTimeout(() => setPhase(1), 480);
    const hideDelay = prefersReducedMotion ? 180 : 1180;
    const hideTimer = window.setTimeout(() => setVisible(false), hideDelay);

    const onKeyDown = (e) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        setVisible(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.clearTimeout(phaseTimer);
      window.clearTimeout(hideTimer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [prefersReducedMotion]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="fedguard-entry-loader"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: prefersReducedMotion ? 0.12 : 0.36, ease: [0.22, 1, 0.36, 1] }}
          onClick={() => setVisible(false)}
          className="fixed inset-0 z-[120] flex flex-col items-center justify-center bg-[linear-gradient(180deg,#ffffff_0%,#faf6ef_48%,#f3ece0_100%)] dark:bg-none dark:bg-[#09090b] text-foreground select-none cursor-pointer"
          role="status"
          aria-live="polite"
          aria-label="Loading FedGuard"
        >
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.94, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
            className="flex w-full max-w-xs flex-col items-center gap-5 px-6 text-center"
          >
            {/* Animated Shield + Cardiac ECG Waveform Emblem */}
            <div className="relative flex h-16 w-16 items-center justify-center">
              {!prefersReducedMotion && (
                <motion.span
                  initial={{ scale: 0.85, opacity: 0.5 }}
                  animate={{ scale: [0.92, 1.24, 1.35], opacity: [0.45, 0.15, 0] }}
                  transition={{ duration: 1.2, repeat: Infinity, ease: 'easeOut' }}
                  className="absolute inset-0 rounded-2xl border border-emerald-500/45"
                  aria-hidden="true"
                />
              )}
              <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl border border-border bg-primary text-primary-foreground shadow-md">
                <svg className="h-8 w-8" viewBox="0 0 32 32" fill="none" aria-hidden="true">
                  <path
                    d="M16 4.5L25.5 8.5V15.4C25.5 21.5 21.4 26.2 16 28C10.6 26.2 6.5 21.5 6.5 15.4V8.5L16 4.5Z"
                    fill="currentColor"
                    fillOpacity="0.1"
                    stroke="currentColor"
                    strokeOpacity="0.45"
                    strokeWidth="1.5"
                    strokeLinejoin="round"
                  />
                  <motion.path
                    d="M8.2 16.5H12L14 11.2L16.5 21.5L18.8 14.3L20.4 16.5H23.8"
                    stroke="#10B981"
                    strokeWidth="2.1"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={prefersReducedMotion ? { pathLength: 1 } : { pathLength: 0, opacity: 0.4 }}
                    animate={{ pathLength: 1, opacity: 1 }}
                    transition={{ duration: prefersReducedMotion ? 0.01 : 0.78, ease: 'easeInOut' }}
                  />
                  <circle cx="16" cy="4.5" r="1.6" fill="#10B981" />
                </svg>
              </div>
            </div>

            {/* Wordmark & Subtitle */}
            <div className="space-y-1">
              <div className="text-lg font-bold tracking-tight">FedGuard</div>
              <p className="text-xs text-muted-foreground">
                Privacy-Preserving Federated Cardiac AI
              </p>
            </div>

            {/* Smooth Progress Hairline & Status */}
            <div className="w-48 space-y-2">
              <div className="h-[3px] w-full overflow-hidden rounded-full bg-muted">
                <motion.div
                  initial={prefersReducedMotion ? { scaleX: 1 } : { scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: prefersReducedMotion ? 0.05 : 1.05, ease: [0.22, 1, 0.36, 1] }}
                  style={{ transformOrigin: 'left' }}
                  className="h-full w-full rounded-full bg-primary"
                />
              </div>
              <div className="font-mono text-[11px] text-muted-foreground">
                {phase === 0 ? 'Initializing federated engine…' : 'Ready'}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
