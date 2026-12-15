'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { cn } from '@/lib/utils';

/**
 * Animated horizontal segmented button bar with spring-gliding active pill (Framer Motion layoutId).
 */
export function SegmentedTabs({
  items = [],
  value,
  onChange,
  layoutId,
  size = 'xs',
  fullWidth = false,
  className,
  ariaLabel,
}) {
  const prefersReducedMotion = useReducedMotion();
  const sizeClasses =
    size === 'sm'
      ? 'px-3 py-1.5 text-xs'
      : size === 'md'
      ? 'px-3.5 py-2 text-xs'
      : 'px-2.5 py-1 text-[11px]';

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        'relative inline-flex flex-wrap items-center gap-1 rounded-lg border bg-muted/45 p-1',
        fullWidth && 'grid w-full',
        className
      )}
      style={fullWidth ? { gridTemplateColumns: `repeat(${Math.max(1, items.length)}, minmax(0, 1fr))` } : undefined}
    >
      {items.map((item) => {
        const active = value === item.value;
        return (
          <button
            key={item.value}
            id={item.id}
            type="button"
            role="tab"
            title={item.title}
            aria-selected={active}
            onClick={() => onChange(item.value, item)}
            className={cn(
              'relative inline-flex items-center justify-center gap-1.5 rounded-md font-medium transition-colors duration-200 cursor-pointer select-none',
              sizeClasses,
              active
                ? 'text-primary-foreground'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={
                  prefersReducedMotion
                    ? { duration: 0.01 }
                    : { type: 'spring', stiffness: 460, damping: 34, mass: 0.78 }
                }
                className="absolute inset-0 rounded-md bg-primary shadow-sm ring-1 ring-sky-400/35"
                aria-hidden="true"
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5 whitespace-nowrap">
              {item.icon}
              <span>{item.label}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
