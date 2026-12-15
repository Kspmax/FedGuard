'use client';

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ReferenceDot,
} from 'recharts';

function ClinicalTooltip({ active, payload, label, unit = '', prefix = '' }) {
  if (!active || !payload || !payload.length) return null;
  return (
    <div className="rounded-lg border border-[#0c356a]/30 dark:border-amber-400/35 bg-card/95 px-3 py-2 text-xs shadow-xl backdrop-blur-md tabular-nums">
      <div className="mb-1 font-mono text-[11px] font-semibold text-foreground">
        {prefix}
        {label}
      </div>
      <div className="space-y-0.5">
        {payload.map((entry) => (
          <div key={entry.dataKey} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: entry.color || entry.stroke }} />
              {entry.name}
            </span>
            <span className="font-mono font-semibold text-foreground">
              {typeof entry.value === 'number' ? entry.value : entry.value}
              {unit}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Responsive gradient AreaChart that fits container height and paces Y-axis cleanly to the data range.
 */
export function MetricAreaChart({
  data = [],
  dataKey = 'value',
  label = 'Value',
  unit = '',
  strokeColor = '#38bdf8',
  gradientEndColor = '#0284c7',
  gradientId = 'clinical-metric-grad',
  yDomain,
  showAxes = true,
  compact = false,
  onActiveIndexChange,
}) {
  const safeData = data.length ? data : [{ round: 'R0', [dataKey]: 0 }];
  const vals = safeData.map((d) => Number(d[dataKey] ?? 0));
  const minVal = Math.min(...vals);
  const maxVal = Math.max(...vals);
  const computedDomain =
    yDomain ||
    (unit === '%'
      ? [Math.max(0, Math.floor((minVal - 6) / 5) * 5), Math.min(100, Math.ceil((maxVal + 4) / 5) * 5)]
      : [Math.max(0, +(minVal * 0.85).toFixed(2)), +(maxVal * 1.12 || 1).toFixed(2)]);

  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart
        data={safeData}
        margin={compact ? { top: 6, right: 6, bottom: 2, left: 6 } : { top: 10, right: 12, bottom: 4, left: -12 }}
        onMouseMove={(state) => {
          if (onActiveIndexChange && typeof state?.activeTooltipIndex === 'number') {
            onActiveIndexChange(state.activeTooltipIndex);
          }
        }}
        onMouseLeave={() => onActiveIndexChange?.(null)}
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" style={{ stopColor: gradientEndColor }} stopOpacity={1} />
            <stop offset="100%" style={{ stopColor: strokeColor }} stopOpacity={1} />
          </linearGradient>
          <linearGradient id={`${gradientId}-fill`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" style={{ stopColor: strokeColor }} stopOpacity={0.32} />
            <stop offset="75%" style={{ stopColor: gradientEndColor }} stopOpacity={0.08} />
            <stop offset="100%" style={{ stopColor: gradientEndColor }} stopOpacity={0} />
          </linearGradient>
        </defs>

        {!compact && <CartesianGrid strokeDasharray="3 3" stroke="currentColor" strokeOpacity={0.08} vertical={false} />}

        {showAxes && !compact && (
          <XAxis
            dataKey="round"
            tick={{ fontSize: 10, fill: 'currentColor', opacity: 0.65 }}
            axisLine={false}
            tickLine={false}
            dy={4}
          />
        )}

        {showAxes && !compact && (
          <YAxis
            domain={computedDomain}
            tick={{ fontSize: 10, fill: 'currentColor', opacity: 0.65 }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v) => `${v}${unit}`}
          />
        )}

        <Tooltip
          content={<ClinicalTooltip unit={unit} />}
          cursor={{ stroke: strokeColor, strokeOpacity: 0.35, strokeDasharray: '3 3' }}
        />

        <Area
          type="monotone"
          dataKey={dataKey}
          name={label}
          stroke={`url(#${gradientId})`}
          strokeWidth={compact ? 2.4 : 2.8}
          fill={`url(#${gradientId}-fill)`}
          activeDot={{ r: 5, fill: strokeColor, stroke: '#ffffff', strokeWidth: 2 }}
          dot={compact ? false : { r: 3.5, fill: '#08101e', stroke: strokeColor, strokeWidth: 2 }}
          isAnimationActive={true}
          animationDuration={450}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

/**
 * Multi-series convergence LineChart comparing Global Federated training vs single-hospital baselines.
 */
export function ConvergenceMultiChart({ data = [], selectedBaseline = 'all', onHoverRound }) {
  const safeData = data.length ? data : [{ round: 'R0', global: 0 }];
  const allVals = [];
  safeData.forEach((d) => {
    ['global', 'aiims', 'apollo', 'narayana', 'medanta'].forEach((k) => {
      if (typeof d[k] === 'number') allVals.push(d[k]);
    });
  });
  const minVal = allVals.length ? Math.min(...allVals) : 0;
  const domainLow = Math.max(0, Math.floor((minVal - 6) / 5) * 5);

  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart
        data={safeData}
        margin={{ top: 10, right: 12, bottom: 4, left: -12 }}
        onMouseMove={(s) => {
          if (onHoverRound && typeof s?.activeTooltipIndex === 'number') {
            onHoverRound(s.activeTooltipIndex);
          }
        }}
        onMouseLeave={() => onHoverRound?.(null)}
      >
        <CartesianGrid strokeDasharray="3 3" stroke="currentColor" strokeOpacity={0.09} vertical={false} />
        <XAxis
          dataKey="round"
          tick={{ fontSize: 10, fill: 'currentColor', opacity: 0.65 }}
          axisLine={false}
          tickLine={false}
          dy={4}
        />
        <YAxis
          domain={[domainLow, 100]}
          tick={{ fontSize: 10, fill: 'currentColor', opacity: 0.65 }}
          axisLine={false}
          tickLine={false}
          tickFormatter={(v) => `${v}%`}
        />
        <Tooltip
          content={<ClinicalTooltip unit="%" />}
          cursor={{ stroke: 'var(--chart-3)', strokeOpacity: 0.4, strokeDasharray: '3 3' }}
        />

        {(selectedBaseline === 'all' || selectedBaseline === 'aiims-delhi') && (
          <Line type="monotone" dataKey="aiims" name="AIIMS Local" stroke="#ef4444" strokeWidth={1.8} strokeDasharray="4 3" dot={false} />
        )}
        {(selectedBaseline === 'all' || selectedBaseline === 'apollo-chennai') && (
          <Line type="monotone" dataKey="apollo" name="Apollo Local" stroke="#0ea5e9" strokeWidth={1.8} strokeDasharray="4 3" dot={false} />
        )}
        {(selectedBaseline === 'all' || selectedBaseline === 'narayana-blr') && (
          <Line type="monotone" dataKey="narayana" name="Narayana Local" stroke="#f59e0b" strokeWidth={1.8} strokeDasharray="4 3" dot={false} />
        )}
        {(selectedBaseline === 'all' || selectedBaseline === 'medanta-gurugram') && (
          <Line type="monotone" dataKey="medanta" name="Medanta Local" stroke="#8b5cf6" strokeWidth={1.8} strokeDasharray="4 3" dot={false} />
        )}

        <Line
          type="monotone"
          dataKey="global"
          name="FedGuard Global"
          stroke="#10b981"
          strokeWidth={3}
          dot={{ r: 3.5, fill: '#10b981', stroke: '#ffffff', strokeWidth: 1.5 }}
          activeDot={{ r: 6, fill: '#38bdf8', stroke: '#ffffff', strokeWidth: 2 }}
          animationDuration={450}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

/**
 * Interactive ROC curve AreaChart with diagonal baseline and live operating threshold dot.
 */
export function RocCurveChart({ rocCurve = [[0, 0], [1, 1]], operatingFpr = 0, operatingTpr = 0 }) {
  const data = (rocCurve.length ? rocCurve : [[0, 0], [1, 1]]).map(([fpr, tpr]) => ({
    fpr: +Number(fpr).toFixed(3),
    tpr: +Number(tpr).toFixed(3),
  }));

  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 10, right: 14, bottom: 8, left: -14 }}>
        <defs>
          <linearGradient id="roc-curve-stroke" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#10b981" />
            <stop offset="100%" style={{ stopColor: 'var(--chart-3)' }} />
          </linearGradient>
          <linearGradient id="roc-curve-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" style={{ stopColor: 'var(--chart-3)' }} stopOpacity={0.28} />
            <stop offset="100%" stopColor="#10b981" stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="currentColor" strokeOpacity={0.09} />
        <XAxis
          dataKey="fpr"
          type="number"
          domain={[0, 1]}
          tickCount={5}
          tick={{ fontSize: 10, fill: 'currentColor', opacity: 0.65 }}
          axisLine={false}
          tickLine={false}
          dy={4}
        />
        <YAxis
          domain={[0, 1]}
          tickCount={5}
          tick={{ fontSize: 10, fill: 'currentColor', opacity: 0.65 }}
          axisLine={false}
          tickLine={false}
        />
        <Tooltip content={<ClinicalTooltip prefix="FPR: " />} />
        <ReferenceLine
          segment={[
            { x: 0, y: 0 },
            { x: 1, y: 1 },
          ]}
          stroke="currentColor"
          strokeOpacity={0.28}
          strokeDasharray="4 4"
        />
        <ReferenceLine x={+operatingFpr.toFixed(3)} stroke="var(--chart-3)" strokeOpacity={0.4} strokeDasharray="3 3" />
        <ReferenceLine y={+operatingTpr.toFixed(3)} stroke="var(--chart-3)" strokeOpacity={0.4} strokeDasharray="3 3" />
        <Area
          type="monotone"
          dataKey="tpr"
          name="Sensitivity (TPR)"
          stroke="url(#roc-curve-stroke)"
          strokeWidth={2.8}
          fill="url(#roc-curve-fill)"
          dot={false}
          activeDot={{ r: 5, fill: 'var(--chart-3)', stroke: '#ffffff', strokeWidth: 2 }}
          animationDuration={400}
        />
        <ReferenceDot
          x={+operatingFpr.toFixed(3)}
          y={+operatingTpr.toFixed(3)}
          r={6}
          fill="#ffffff"
          stroke="var(--chart-3)"
          strokeWidth={2.5}
          ifOverflow="extendDomain"
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
