import { cn } from '@kinetix/ui';
import type { CSSProperties, ReactNode } from 'react';
import { clamp } from './spring';

export function ProgressBar({
  value,
  label,
  indeterminate = false,
  className,
}: {
  value?: number;
  label: string;
  indeterminate?: boolean;
  className?: string;
}) {
  const percent = clamp((value ?? 0) / 100, 0, 1) * 100;
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      {...(indeterminate ? {} : { 'aria-valuenow': Math.round(percent) })}
      data-indeterminate={indeterminate ? 'true' : 'false'}
      className={cn('k-progress', className)}
    >
      <span style={{ width: `${percent}%` }} />
    </div>
  );
}

export function ProgressRing({
  value,
  size = 84,
  thickness = 7,
  label,
  children,
}: {
  value: number;
  size?: number;
  thickness?: number;
  label: string;
  children?: ReactNode;
}) {
  const percent = clamp(value / 100, 0, 1);
  const radius = (size - thickness) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - percent);
  return (
    <div className="relative inline-grid place-items-center" style={{ width: size, height: size }}>
      <svg
        viewBox={`0 0 ${size} ${size}`}
        width={size}
        height={size}
        role="img"
        aria-label={`${label} : ${Math.round(percent * 100)} %`}
        className="-rotate-90"
      >
        <circle
          className="k-ring-track"
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={thickness}
        />
        <circle
          className="k-ring-value"
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={thickness}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <span className="absolute inset-0 grid place-items-center text-sm tnum">
        {children ?? `${Math.round(percent * 100)} %`}
      </span>
    </div>
  );
}

export function Skeleton({
  width,
  height = 12,
  className,
  style,
}: {
  width?: number | string;
  height?: number | string;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn('k-skeleton block', className)}
      style={{ width: width ?? '100%', height, ...style }}
    />
  );
}

export function LoaderDots({ label }: { label: string }) {
  return (
    <span className="k-loader-dots" role="status" aria-label={label}>
      <i />
      <i />
      <i />
    </span>
  );
}

export function LoaderBars({ label }: { label: string }) {
  return (
    <span className="k-loader-bars" role="status" aria-label={label}>
      <i />
      <i />
      <i />
      <i />
    </span>
  );
}

export function LoaderOrbit({ label }: { label: string }) {
  return <span className="k-loader-orbit" role="status" aria-label={label} />;
}
