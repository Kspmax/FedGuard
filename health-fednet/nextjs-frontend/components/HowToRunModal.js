'use client';

import { useState, useEffect, useLayoutEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  HelpCircle,
  ChevronLeft,
  ChevronRight,
  X,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { Button, buttonVariants } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

const DEFAULT_STEPS = [
  {
    id: 'training',
    targetId: 'training-card',
    badge: 'Run Step 1 · Controls',
    title: 'Start, Pause, Stop, or Reset Rounds',
    description:
      'Use FL Controls inside Training Control to step federated learning (+1 Round or +5 Rounds), pause aggregation, stop the run, or reset back to Round 0.',
    highlights: ['+1 / +5 Rounds', 'Pause / Resume', 'Stop & Reset R0'],
  },
  {
    id: 'nodes',
    targetId: 'nodes-card',
    badge: 'Run Step 2 · Hospitals',
    title: 'Monitor Hospital Node Fleet',
    description:
      'Participating hospital gateways train locally on-premise without sending patient data. Click any hospital row to inspect metrics or quarantine compromised weights.',
    highlights: ['On-Premise Gateways', 'Zero Raw Egress', 'Byzantine Quarantine'],
  },
  {
    id: 'privacy',
    targetId: 'privacy-card',
    badge: 'After the Run · Verify & Act',
    title: 'Check Privacy, Run Screening & Export',
    description:
      'Verify ε privacy budget consumption, switch Training Control to Live CAD Screener to test patient biomarkers, inspect ROC/Fairness on Analytics, and export your report.',
    highlights: ['Live CAD Screener', 'ROC & Fairness', 'Export JSON / .pt'],
  },
];

const VIEWPORT_MARGIN = 14;
const SPOT_PAD = 6;
const CARD_GAP = 14;

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

export function GuidedTour({ open, onClose, steps = DEFAULT_STEPS, initialStep = 0 }) {
  const prefersReducedMotion = useReducedMotion();
  const [mounted, setMounted] = useState(false);
  const [stepIndex, setStepIndex] = useState(initialStep);
  const [targetRect, setTargetRect] = useState(null);
  const [isStepGliding, setIsStepGliding] = useState(false);
  const [cardSize, setCardSize] = useState({ width: 390, height: 235 });
  const cardRef = useRef(null);
  const scrollAnimRef = useRef(null);

  const safeSteps = Array.isArray(steps) && steps.length > 0 ? steps : DEFAULT_STEPS;
  const activeStep = safeSteps[Math.min(stepIndex, safeSteps.length - 1)] || safeSteps[0];

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (open) {
      setStepIndex(Math.max(0, Math.min(initialStep, safeSteps.length - 1)));
    }
  }, [open, initialStep, safeSteps.length]);

  const measureElement = useCallback((id) => {
    if (!id) return null;
    const el = document.getElementById(id);
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return {
      top: r.top,
      left: r.left,
      width: r.width,
      height: r.height,
      right: r.right,
      bottom: r.bottom,
    };
  }, []);

  // Deterministic smooth scroll + predictive target projection so Framer Motion glides 60fps in lockstep
  useEffect(() => {
    if (!open || !activeStep) return;

    if (scrollAnimRef.current) {
      window.cancelAnimationFrame(scrollAnimRef.current);
      scrollAnimRef.current = null;
    }

    if (typeof activeStep.onEnter === 'function') {
      try {
        activeStep.onEnter();
      } catch {
        // Ignore step hook failure so tour remains responsive
      }
    }

    let glideDoneTimer = null;

    const runStepTransition = () => {
      const el = activeStep.targetId ? document.getElementById(activeStep.targetId) : null;
      if (!el) {
        setTargetRect(null);
        return;
      }

      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const estimatedCardH = Math.max(cardRef.current?.offsetHeight || cardSize.height || 235, 220);
      const desiredAbove = Math.min(estimatedCardH + 34, Math.floor(vh * 0.48));
      const absTop = window.scrollY + r.top;
      const maxScrollY = Math.max(0, document.documentElement.scrollHeight - vh);
      const destScrollY = Math.max(0, Math.min(maxScrollY, absTop - desiredAbove));
      const startY = window.scrollY;
      const deltaY = destScrollY - startY;

      // Immediately project destination rect so the Framer Motion spring glides smoothly without fighting scroll frames
      setIsStepGliding(true);
      setTargetRect({
        top: absTop - destScrollY,
        left: r.left,
        width: r.width,
        height: r.height,
        right: r.right,
        bottom: absTop - destScrollY + r.height,
      });

      if (prefersReducedMotion || Math.abs(deltaY) < 4) {
        window.scrollTo(0, destScrollY);
        glideDoneTimer = window.setTimeout(() => {
          setIsStepGliding(false);
          setTargetRect(measureElement(activeStep.targetId));
        }, 260);
        return;
      }

      const duration = 360;
      const t0 = performance.now();
      const stepScroll = (now) => {
        const progress = Math.min(1, (now - t0) / duration);
        window.scrollTo(0, startY + deltaY * easeOutCubic(progress));
        if (progress < 1) {
          scrollAnimRef.current = window.requestAnimationFrame(stepScroll);
        } else {
          scrollAnimRef.current = null;
          setIsStepGliding(false);
          setTargetRect(measureElement(activeStep.targetId));
        }
      };
      scrollAnimRef.current = window.requestAnimationFrame(stepScroll);
    };

    const kickTimer = window.setTimeout(runStepTransition, 25);

    return () => {
      window.clearTimeout(kickTimer);
      if (glideDoneTimer) window.clearTimeout(glideDoneTimer);
      if (scrollAnimRef.current) {
        window.cancelAnimationFrame(scrollAnimRef.current);
        scrollAnimRef.current = null;
      }
    };
  }, [open, stepIndex, activeStep, measureElement, prefersReducedMotion, cardSize.height]);

  // Keep spotlight pinned accurately after transition settles (manual scroll, resize, dynamic layout)
  useEffect(() => {
    if (!open) return;

    const handleSettledSync = () => {
      if (isStepGliding) return;
      setTargetRect(measureElement(activeStep?.targetId));
    };

    window.addEventListener('scroll', handleSettledSync, true);
    window.addEventListener('resize', handleSettledSync);

    const el = activeStep?.targetId ? document.getElementById(activeStep.targetId) : null;
    let resizeObs = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObs = new ResizeObserver(handleSettledSync);
      if (el) resizeObs.observe(el);
      if (cardRef.current) resizeObs.observe(cardRef.current);
    }

    return () => {
      window.removeEventListener('scroll', handleSettledSync, true);
      window.removeEventListener('resize', handleSettledSync);
      if (resizeObs) resizeObs.disconnect();
    };
  }, [open, activeStep, isStepGliding, measureElement]);

  useLayoutEffect(() => {
    if (!open || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      setCardSize((prev) =>
        Math.abs(prev.width - rect.width) > 2 || Math.abs(prev.height - rect.height) > 2
          ? { width: rect.width, height: rect.height }
          : prev
      );
    }
  }, [open, stepIndex, activeStep]);

  const handleNext = useCallback(() => {
    if (stepIndex >= safeSteps.length - 1) {
      onClose();
    } else {
      setStepIndex((i) => Math.min(safeSteps.length - 1, i + 1));
    }
  }, [stepIndex, safeSteps.length, onClose]);

  const handlePrev = useCallback(() => {
    setStepIndex((i) => Math.max(0, i - 1));
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrev();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose, handleNext, handlePrev]);

  if (!mounted || !open) return null;

  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800;

  const spot = targetRect
    ? {
        top: Math.max(4, targetRect.top - SPOT_PAD),
        left: Math.max(4, targetRect.left - SPOT_PAD),
        right: Math.min(vw - 4, targetRect.right + SPOT_PAD),
        bottom: Math.min(vh - 4, targetRect.bottom + SPOT_PAD),
      }
    : null;

  const spotW = spot ? Math.max(0, spot.right - spot.left) : 0;
  const spotH = spot ? Math.max(0, spot.bottom - spot.top) : 0;

  const cardW = Math.min(392, vw - VIEWPORT_MARGIN * 2);
  const cardH = cardSize.height || 235;

  let placement = 'center';
  let cardTop = Math.max(VIEWPORT_MARGIN, (vh - cardH) / 2);
  let cardLeft = Math.max(VIEWPORT_MARGIN, (vw - cardW) / 2);
  let arrowOffset = cardW / 2;

  if (spot) {
    const spaceAbove = spot.top - VIEWPORT_MARGIN;
    const spaceBelow = vh - spot.bottom - VIEWPORT_MARGIN;
    const spaceLeft = spot.left - VIEWPORT_MARGIN;
    const spaceRight = vw - spot.right - VIEWPORT_MARGIN;
    const targetCenterX = spot.left + spotW / 2;
    const targetCenterY = spot.top + spotH / 2;

    if (spaceAbove >= cardH + CARD_GAP) {
      placement = 'above';
      cardTop = spot.top - CARD_GAP - cardH;
      cardLeft = Math.max(VIEWPORT_MARGIN, Math.min(vw - cardW - VIEWPORT_MARGIN, targetCenterX - cardW / 2));
      arrowOffset = Math.max(22, Math.min(cardW - 22, targetCenterX - cardLeft));
    } else if (spaceBelow >= cardH + CARD_GAP) {
      placement = 'below';
      cardTop = spot.bottom + CARD_GAP;
      cardLeft = Math.max(VIEWPORT_MARGIN, Math.min(vw - cardW - VIEWPORT_MARGIN, targetCenterX - cardW / 2));
      arrowOffset = Math.max(22, Math.min(cardW - 22, targetCenterX - cardLeft));
    } else if (spaceLeft >= cardW + CARD_GAP) {
      placement = 'left';
      cardLeft = spot.left - CARD_GAP - cardW;
      cardTop = Math.max(VIEWPORT_MARGIN, Math.min(vh - cardH - VIEWPORT_MARGIN, targetCenterY - cardH / 2));
      arrowOffset = Math.max(22, Math.min(cardH - 22, targetCenterY - cardTop));
    } else if (spaceRight >= cardW + CARD_GAP) {
      placement = 'right';
      cardLeft = spot.right + CARD_GAP;
      cardTop = Math.max(VIEWPORT_MARGIN, Math.min(vh - cardH - VIEWPORT_MARGIN, targetCenterY - cardH / 2));
      arrowOffset = Math.max(22, Math.min(cardH - 22, targetCenterY - cardTop));
    } else {
      placement = spaceAbove >= spaceBelow ? 'above' : 'below';
      cardTop =
        placement === 'above'
          ? Math.max(VIEWPORT_MARGIN, spot.top - CARD_GAP - cardH)
          : Math.min(vh - cardH - VIEWPORT_MARGIN, spot.bottom + CARD_GAP);
      cardLeft = Math.max(VIEWPORT_MARGIN, Math.min(vw - cardW - VIEWPORT_MARGIN, targetCenterX - cardW / 2));
      arrowOffset = Math.max(22, Math.min(cardW - 22, targetCenterX - cardLeft));
    }

    // Final unconditional viewport clamp so the card never clips off any screen edge
    cardTop = Math.max(VIEWPORT_MARGIN, Math.min(vh - cardH - VIEWPORT_MARGIN, cardTop));
    cardLeft = Math.max(VIEWPORT_MARGIN, Math.min(vw - cardW - VIEWPORT_MARGIN, cardLeft));
  }

  const glideTransition = prefersReducedMotion
    ? { duration: 0.01 }
    : isStepGliding
    ? { type: 'spring', stiffness: 320, damping: 32, mass: 0.72 }
    : { duration: 0.08, ease: 'linear' };

  const isPostRun = Boolean(activeStep.postRun);
  const isLast = stepIndex === safeSteps.length - 1;

  return createPortal(
    <div
      className="fixed inset-0 z-[90]"
      role="dialog"
      aria-modal="true"
      aria-label={`Guided walkthrough: ${activeStep.title}`}
    >
      {/* Single SVG Spotlight Overlay — 1 continuous rounded cutout with silky 60fps spring glide */}
      {spot ? (
        <>
          <svg
            onClick={onClose}
            className="fixed inset-0 h-full w-full cursor-pointer"
            width="100%"
            height="100%"
            aria-hidden="true"
          >
            <defs>
              <mask id="fedguard-tour-spotlight-mask">
                <rect width="100%" height="100%" fill="white" />
                <motion.rect
                  rx="12"
                  ry="12"
                  fill="black"
                  initial={false}
                  animate={{ x: spot.left, y: spot.top, width: spotW, height: spotH }}
                  transition={glideTransition}
                />
              </mask>
            </defs>
            <rect
              width="100%"
              height="100%"
              fill="rgba(4, 7, 14, 0.68)"
              mask="url(#fedguard-tour-spotlight-mask)"
            />
          </svg>

          {/* GPU-animated illuminated focus frame (Dark-Blue in Light / High-Contrast Gold in Dark) */}
          <motion.div
            initial={false}
            animate={{ x: spot.left, y: spot.top, width: spotW, height: spotH }}
            transition={glideTransition}
            className="pointer-events-none fixed top-0 left-0 rounded-xl border-2 border-[#0c356a] shadow-[0_0_0_4px_rgba(12,53,106,0.22)] dark:border-amber-400 dark:shadow-[0_0_0_4px_rgba(251,191,36,0.25)]"
          />
        </>
      ) : (
        <div onClick={onClose} className="fixed inset-0 bg-[#04070e]/70 backdrop-blur-[1.5px]" />
      )}

      {/* GPU-positioned Step Card with smooth step content transition */}
      <motion.div
        ref={cardRef}
        initial={false}
        animate={{ x: cardLeft, y: cardTop }}
        transition={glideTransition}
        className="fixed top-0 left-0 z-[95] rounded-xl border border-border bg-card text-card-foreground shadow-2xl"
        style={{ width: cardW }}
      >
        {/* Directional Pointer Arrow */}
        {spot && placement === 'above' && (
          <div
            className="pointer-events-none absolute -bottom-[7px] h-3.5 w-3.5 -translate-x-1/2 rotate-45 border-r border-b border-border bg-card"
            style={{ left: arrowOffset }}
          />
        )}
        {spot && placement === 'below' && (
          <div
            className="pointer-events-none absolute -top-[7px] h-3.5 w-3.5 -translate-x-1/2 rotate-45 border-t border-l border-border bg-card"
            style={{ left: arrowOffset }}
          />
        )}
        {spot && placement === 'left' && (
          <div
            className="pointer-events-none absolute -right-[7px] h-3.5 w-3.5 -translate-y-1/2 rotate-45 border-t border-r border-border bg-card"
            style={{ top: arrowOffset }}
          />
        )}
        {spot && placement === 'right' && (
          <div
            className="pointer-events-none absolute -left-[7px] h-3.5 w-3.5 -translate-y-1/2 rotate-45 border-b border-l border-border bg-card"
            style={{ top: arrowOffset }}
          />
        )}

        <div className="space-y-3 p-4">
          <div className="flex items-start justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant={isPostRun ? 'success' : 'info'}>
                {isPostRun && <Sparkles className="mr-1 inline h-3 w-3" />}
                {activeStep.badge || `Step ${stepIndex + 1} of ${safeSteps.length}`}
              </Badge>
              <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                {stepIndex + 1}/{safeSteps.length}
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close guide"
              className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={activeStep.id || stepIndex}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, y: -4 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
              className="space-y-2.5"
            >
              <div className="space-y-1.5">
                <h3 className="text-sm font-semibold leading-snug text-foreground">
                  {activeStep.title}
                </h3>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {activeStep.description}
                </p>
              </div>

              {Array.isArray(activeStep.highlights) && activeStep.highlights.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {activeStep.highlights.map((item) => (
                    <span
                      key={item}
                      className="rounded-md border bg-muted/40 px-2 py-0.5 font-mono text-[11px] text-foreground"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              )}

              {activeStep.tip && (
                <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-2 text-[11px] leading-snug text-amber-800 dark:text-amber-300">
                  {activeStep.tip}
                </div>
              )}

              {activeStep.action && (
                <div>
                  {activeStep.action.href ? (
                    <Link
                      href={activeStep.action.href}
                      onClick={onClose}
                      className={buttonVariants({ variant: 'secondary', size: 'sm', className: 'w-full justify-between' })}
                    >
                      <span>{activeStep.action.label}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  ) : (
                    <Button
                      variant="secondary"
                      size="sm"
                      className="w-full justify-between"
                      onClick={() => {
                        activeStep.action.onClick?.();
                        if (activeStep.action.closeOnClick !== false) onClose();
                      }}
                    >
                      <span>{activeStep.action.label}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          <div className="flex items-center justify-between border-t pt-2.5">
            <div className="flex items-center gap-1">
              {safeSteps.map((s, idx) => (
                <button
                  key={s.id || idx}
                  type="button"
                  onClick={() => setStepIndex(idx)}
                  aria-label={`Go to step ${idx + 1}`}
                  className={`h-1.5 rounded-full transition-all duration-200 cursor-pointer ${
                    idx === stepIndex
                      ? 'w-4 bg-[#0c356a] dark:bg-amber-400'
                      : 'w-1.5 bg-muted-foreground/30 hover:bg-muted-foreground/60'
                  }`}
                />
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              {stepIndex > 0 ? (
                <Button variant="ghost" size="xs" onClick={handlePrev}>
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Back
                </Button>
              ) : (
                <Button variant="ghost" size="xs" onClick={onClose}>
                  Skip
                </Button>
              )}

              <Button variant="default" size="xs" onClick={handleNext}>
                {isLast ? 'Finish' : 'Next'}
                {!isLast && <ChevronRight className="h-3.5 w-3.5" />}
              </Button>
            </div>
          </div>
        </div>
      </motion.div>
    </div>,
    document.body
  );
}

export function HowToRunButton({
  size = 'sm',
  variant = 'outline',
  steps = DEFAULT_STEPS,
  autoStartOnQuery = true,
  label = 'How to Run',
}) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!autoStartOnQuery || typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('tour') === '1') {
      const timer = window.setTimeout(() => {
        setOpen(true);
        params.delete('tour');
        const nextQuery = params.toString();
        const nextUrl = `${window.location.pathname}${nextQuery ? `?${nextQuery}` : ''}${window.location.hash}`;
        window.history.replaceState(null, '', nextUrl);
      }, 200);
      return () => window.clearTimeout(timer);
    }
  }, [autoStartOnQuery]);

  return (
    <>
      <Button variant={variant} size={size} onClick={() => setOpen(true)}>
        <HelpCircle className="h-3.5 w-3.5" />
        {label}
      </Button>

      <GuidedTour open={open} onClose={() => setOpen(false)} steps={steps} />
    </>
  );
}
