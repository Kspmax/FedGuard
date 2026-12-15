'use client';

import { useState, useEffect, useLayoutEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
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
    targetFallback: 'Training Control panel on /dashboard',
  },
  {
    id: 'nodes',
    targetId: 'nodes-card',
    badge: 'Run Step 2 · Hospitals',
    title: 'Monitor Hospital Node Fleet',
    description:
      'All 4 Indian cardiac centers train locally on-premise without sending patient data. Click any hospital row to inspect metrics or quarantine compromised weights.',
    highlights: ['AIIMS Delhi', 'Apollo Chennai', 'Narayana BLR', 'Medanta Gurugram'],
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

const VIEWPORT_MARGIN = 12;
const SPOT_PAD = 6;
const CARD_GAP = 14;

export function GuidedTour({ open, onClose, steps = DEFAULT_STEPS, initialStep = 0 }) {
  const [mounted, setMounted] = useState(false);
  const [stepIndex, setStepIndex] = useState(initialStep);
  const [targetRect, setTargetRect] = useState(null);
  const [cardSize, setCardSize] = useState({ width: 380, height: 220 });
  const cardRef = useRef(null);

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

  const measureTarget = useCallback(() => {
    if (!open || !activeStep?.targetId) {
      setTargetRect(null);
      return;
    }
    const el = document.getElementById(activeStep.targetId);
    if (!el) {
      setTargetRect(null);
      return;
    }
    const r = el.getBoundingClientRect();
    setTargetRect({
      top: r.top,
      left: r.left,
      width: r.width,
      height: r.height,
      right: r.right,
      bottom: r.bottom,
    });
  }, [open, activeStep]);

  // Run optional step hook and scroll target container into a position with space ABOVE for the step card.
  useEffect(() => {
    if (!open || !activeStep) return;

    if (typeof activeStep.onEnter === 'function') {
      try {
        activeStep.onEnter();
      } catch {
        // Ignore hook errors so tour stays responsive
      }
    }

    const scrollAndTrack = () => {
      const el = activeStep.targetId ? document.getElementById(activeStep.targetId) : null;
      if (el) {
        const r = el.getBoundingClientRect();
        const estimatedCardH = cardRef.current?.offsetHeight || 220;
        const desiredClearanceAbove = Math.min(
          Math.max(estimatedCardH + 34, 230),
          Math.floor(window.innerHeight * 0.42)
        );
        const absoluteTop = window.scrollY + r.top;
        const targetScrollY = Math.max(0, absoluteTop - desiredClearanceAbove);
        window.scrollTo({ top: targetScrollY, behavior: 'smooth' });
      }
      measureTarget();
    };

    const initTimer = window.setTimeout(scrollAndTrack, 40);

    // Smooth-scroll tracking loop for ~650ms so spotlight & step card stay locked while scrolling
    let rafId = null;
    const start = performance.now();
    const tick = (now) => {
      measureTarget();
      if (now - start < 650) {
        rafId = window.requestAnimationFrame(tick);
      }
    };
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.clearTimeout(initTimer);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [open, stepIndex, activeStep, measureTarget]);

  // Live updates on scroll, resize, or DOM/card height changes
  useEffect(() => {
    if (!open) return;

    const handleUpdate = () => measureTarget();
    window.addEventListener('scroll', handleUpdate, true);
    window.addEventListener('resize', handleUpdate);

    const el = activeStep?.targetId ? document.getElementById(activeStep.targetId) : null;
    let resizeObs = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObs = new ResizeObserver(handleUpdate);
      if (el) resizeObs.observe(el);
      if (cardRef.current) resizeObs.observe(cardRef.current);
    }

    return () => {
      window.removeEventListener('scroll', handleUpdate, true);
      window.removeEventListener('resize', handleUpdate);
      if (resizeObs) resizeObs.disconnect();
    };
  }, [open, activeStep, measureTarget]);

  useLayoutEffect(() => {
    if (!open || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      setCardSize((prev) =>
        Math.abs(prev.width - rect.width) > 1 || Math.abs(prev.height - rect.height) > 1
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

  // Spotlight coordinates (padded slightly around target container)
  const spot = targetRect
    ? {
        top: Math.max(0, targetRect.top - SPOT_PAD),
        left: Math.max(0, targetRect.left - SPOT_PAD),
        right: Math.min(vw, targetRect.right + SPOT_PAD),
        bottom: Math.min(vh, targetRect.bottom + SPOT_PAD),
      }
    : null;

  const spotW = spot ? Math.max(0, spot.right - spot.left) : 0;
  const spotH = spot ? Math.max(0, spot.bottom - spot.top) : 0;

  // Preferred placement: ABOVE the highlighted container; fall back BELOW only when top space is insufficient
  const cardW = Math.min(392, vw - VIEWPORT_MARGIN * 2);
  const cardH = cardSize.height || 220;

  let placement = 'center';
  let cardTop = Math.max(VIEWPORT_MARGIN, (vh - cardH) / 2);
  let cardLeft = Math.max(VIEWPORT_MARGIN, (vw - cardW) / 2);
  let arrowLeft = cardW / 2;

  if (spot) {
    const spaceAbove = spot.top - VIEWPORT_MARGIN;
    const spaceBelow = vh - spot.bottom - VIEWPORT_MARGIN;

    if (spaceAbove >= cardH + CARD_GAP) {
      placement = 'above';
      cardTop = spot.top - CARD_GAP - cardH;
    } else if (spaceBelow >= cardH + CARD_GAP) {
      placement = 'below';
      cardTop = spot.bottom + CARD_GAP;
    } else if (spaceAbove >= spaceBelow) {
      placement = 'above';
      cardTop = Math.max(VIEWPORT_MARGIN, spot.top - CARD_GAP - cardH);
    } else {
      placement = 'below';
      cardTop = Math.min(vh - cardH - VIEWPORT_MARGIN, spot.bottom + CARD_GAP);
    }

    const targetCenterX = spot.left + spotW / 2;
    cardLeft = Math.max(
      VIEWPORT_MARGIN,
      Math.min(vw - cardW - VIEWPORT_MARGIN, targetCenterX - cardW / 2)
    );
    arrowLeft = Math.max(20, Math.min(cardW - 20, targetCenterX - cardLeft));
  }

  const isPostRun = Boolean(activeStep.postRun);
  const isLast = stepIndex === safeSteps.length - 1;

  return createPortal(
    <div
      className="fixed inset-0 z-[90]"
      role="dialog"
      aria-modal="true"
      aria-label={`Guided walkthrough: ${activeStep.title}`}
    >
      {/* 4-panel backdrop scrim leaving the spotlighted container sharp and unobscured */}
      {spot ? (
        <>
          <div
            onClick={onClose}
            className="fixed bg-zinc-950/60 backdrop-blur-[1px] transition-all duration-200"
            style={{ top: 0, left: 0, right: 0, height: spot.top }}
          />
          <div
            onClick={onClose}
            className="fixed bg-zinc-950/60 backdrop-blur-[1px] transition-all duration-200"
            style={{ top: spot.bottom, left: 0, right: 0, bottom: 0 }}
          />
          <div
            onClick={onClose}
            className="fixed bg-zinc-950/60 backdrop-blur-[1px] transition-all duration-200"
            style={{ top: spot.top, left: 0, width: spot.left, height: spotH }}
          />
          <div
            onClick={onClose}
            className="fixed bg-zinc-950/60 backdrop-blur-[1px] transition-all duration-200"
            style={{ top: spot.top, left: spot.right, right: 0, height: spotH }}
          />
          {/* Illuminated focus ring */}
          <div
            className="pointer-events-none fixed rounded-xl border-2 border-emerald-500 shadow-[0_0_0_4px_rgba(16,185,129,0.20)] transition-all duration-200"
            style={{
              top: spot.top,
              left: spot.left,
              width: spotW,
              height: spotH,
            }}
          />
        </>
      ) : (
        <div
          onClick={onClose}
          className="fixed inset-0 bg-zinc-950/60 backdrop-blur-[1.5px]"
        />
      )}

      {/* Floating Step Card anchored above (or below on top-edge elements) the spotlighted container */}
      <div
        ref={cardRef}
        className="fixed z-[95] rounded-xl border border-border bg-card text-card-foreground shadow-2xl transition-all duration-200"
        style={{
          top: cardTop,
          left: cardLeft,
          width: cardW,
        }}
      >
        {/* Pointer arrow pointing toward the highlighted container */}
        {spot && placement === 'above' && (
          <div
            className="pointer-events-none absolute -bottom-[7px] h-3.5 w-3.5 -translate-x-1/2 rotate-45 border-r border-b border-border bg-card"
            style={{ left: arrowLeft }}
          />
        )}
        {spot && placement === 'below' && (
          <div
            className="pointer-events-none absolute -top-[7px] h-3.5 w-3.5 -translate-x-1/2 rotate-45 border-t border-l border-border bg-card"
            style={{ left: arrowLeft }}
          />
        )}

        <div className="space-y-3 p-4">
          {/* Header */}
          <div className="flex items-start justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant={isPostRun ? 'success' : 'info'}>
                {isPostRun && <Sparkles className="mr-1 inline h-3 w-3" />}
                {activeStep.badge || `Step ${stepIndex + 1} of ${safeSteps.length}`}
              </Badge>
              <span className="font-mono text-[11px] text-muted-foreground">
                {stepIndex + 1}/{safeSteps.length}
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close guide"
              className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Body */}
          <div className="space-y-1.5">
            <h3 className="text-sm font-semibold leading-snug text-foreground">
              {activeStep.title}
            </h3>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {activeStep.description}
            </p>
          </div>

          {/* Optional highlights/actions summary */}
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

          {/* Optional role / clinical tip */}
          {activeStep.tip && (
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-2 text-[11px] leading-snug text-amber-800 dark:text-amber-300">
              {activeStep.tip}
            </div>
          )}

          {/* Optional step CTA */}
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

          {/* Navigation Controls */}
          <div className="flex items-center justify-between border-t pt-2.5">
            <div className="flex items-center gap-1">
              {safeSteps.map((s, idx) => (
                <button
                  key={s.id || idx}
                  type="button"
                  onClick={() => setStepIndex(idx)}
                  aria-label={`Go to step ${idx + 1}`}
                  className={`h-1.5 rounded-full transition-all ${
                    idx === stepIndex
                      ? 'w-4 bg-emerald-500'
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
      </div>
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

  // Support cross-page tour continuation via ?tour=1 without needing React Suspense around useSearchParams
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
