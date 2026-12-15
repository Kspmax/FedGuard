import { cn } from '@/lib/utils';
import { Card, CardContent } from '@/components/ui/Card';

const ACCENT_BARS = {
  up: 'bg-emerald-500',
  down: 'bg-sky-500',
  warn: 'bg-amber-500',
  danger: 'bg-red-500',
  flat: 'bg-foreground',
};

const DELTA_TEXT = {
  up: 'text-emerald-600 dark:text-emerald-400',
  down: 'text-sky-600 dark:text-sky-400',
  warn: 'text-amber-600 dark:text-amber-400',
  danger: 'text-red-600 dark:text-red-400',
  flat: 'text-muted-foreground',
};

/**
 * Creative Tim UI KPI Stat Card pattern (py-0 content + semantic left indicator bar).
 */
export function StatTile({
  id,
  label,
  value,
  valueId,
  subValue,
  delta,
  deltaTone = 'up',
  icon,
  className,
}) {
  return (
    <Card id={id} className={cn('relative overflow-hidden py-4', className)}>
      <CardContent className="px-5 py-0">
        <div className="flex items-center justify-between gap-2">
          <span className="text-muted-foreground text-xs font-medium uppercase tracking-wider">
            {label}
          </span>
          {icon && (
            <div className="flex h-8 w-8 items-center justify-center rounded-md border bg-muted text-foreground">
              {icon}
            </div>
          )}
        </div>

        <div className="mt-2.5 flex min-w-0 items-baseline gap-1.5">
          <span
            id={valueId}
            title={typeof value === 'string' || typeof value === 'number' ? String(value) : undefined}
            className="min-w-0 truncate font-mono text-2xl font-bold tracking-tight tabular-nums text-foreground"
          >
            {value}
          </span>
          {subValue && (
            <span className="shrink-0 font-mono text-xs tabular-nums text-muted-foreground">{subValue}</span>
          )}
        </div>

        {delta && (
          <p className={cn('mt-1 text-xs font-medium', DELTA_TEXT[deltaTone] || DELTA_TEXT.flat)}>
            {delta}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
