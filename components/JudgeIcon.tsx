import { judgeMeta } from '@/lib/judges';

/** Official icon from Simple Icons where one exists; otherwise a plain monogram chip. */
export function JudgeIcon({ judge, size = 20, className = '' }: { judge: string; size?: number; className?: string }) {
  const meta = judgeMeta(judge);
  if (meta?.path) {
    return (
      <svg viewBox="0 0 24 24" width={size} height={size} className={className} aria-hidden="true">
        <path fill={meta.hex} d={meta.path} />
      </svg>
    );
  }
  const label = meta?.monogram ?? (judge === 'local' ? 'LC' : judge.slice(0, 2).toUpperCase());
  return (
    <span
      aria-hidden="true"
      className={`inline-grid place-items-center rounded-[5px] font-mono font-bold text-white ${className}`}
      style={{ width: size, height: size, fontSize: size * 0.42, background: judge === 'local' ? 'var(--primary)' : meta?.hex ?? '#555' }}
    >
      {judge === 'local' ? 'SM' : label}
    </span>
  );
}
