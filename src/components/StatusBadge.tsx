import { AlertCircle, CheckCircle2, Clock, Wrench, XCircle } from 'lucide-react';

export type BadgeTone = 'success' | 'warning' | 'error' | 'neutral';

interface StatusBadgeProps {
  tone: BadgeTone;
  label: string;
  icon?: 'check' | 'clock' | 'alert' | 'repair' | 'error';
  className?: string;
}

const TONE_CLASSES: Record<BadgeTone, string> = {
  success: 'bg-success-container text-on-success-container',
  warning: 'bg-warning-container text-on-warning-container',
  error: 'bg-light-error-container text-light-on-error-container',
  neutral: 'bg-light-surface-container-high text-light-on-surface-variant',
};

export function StatusBadge({ tone, label, icon, className = '' }: StatusBadgeProps) {
  const IconComp =
    icon === 'check'
      ? CheckCircle2
      : icon === 'clock'
      ? Clock
      : icon === 'repair'
      ? Wrench
      : icon === 'error'
      ? XCircle
      : icon === 'alert'
      ? AlertCircle
      : tone === 'success'
      ? CheckCircle2
      : tone === 'warning'
      ? Clock
      : tone === 'error'
      ? AlertCircle
      : null;

  return (
    <span
      role="status"
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-sm font-label text-label-sm tabular-nums whitespace-nowrap shrink-0 ${TONE_CLASSES[tone]} ${className}`}
    >
      {IconComp ? <IconComp className="w-3.5 h-3.5 shrink-0" aria-hidden="true" /> : null}
      <span>{label}</span>
    </span>
  );
}
