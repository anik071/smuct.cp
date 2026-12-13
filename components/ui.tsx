import type { HandleStatus } from '@/lib/types';

export function PageHeader({ eyebrow, title, children, actions }: { eyebrow?: string; title: string; children?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="border-b border-line bg-surface">
      <div className="wrap py-10 md:py-14 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <div className="max-w-2xl">
          {eyebrow && <p className="eyebrow mb-3">{eyebrow}</p>}
          <h1 className="text-[2rem] md:text-[2.75rem]">{title}</h1>
          {children && <div className="mt-3 text-muted text-[1.05rem]">{children}</div>}
        </div>
        {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
      </div>
    </div>
  );
}

export function EmptyState({ title, children, action }: { title: string; children?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="card p-8 text-center">
      <p className="font-display text-xl font-semibold">{title}</p>
      {children && <div className="mt-2 text-muted max-w-md mx-auto">{children}</div>}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}

const HANDLE_LABEL: Record<HandleStatus, [string, string]> = {
  verified: ['Verified', 'badge-ok'],
  pending: ['Waiting for your submission', 'badge-primary'],
  manual_review: ['Waiting for an admin', 'badge-warn'],
  failed: ['Not verified', 'badge-bad'],
  unverified: ['Not verified', ''],
};

export function HandleBadge({ status }: { status: HandleStatus }) {
  const [label, cls] = HANDLE_LABEL[status];
  return <span className={`badge ${cls}`}>{label}</span>;
}

export function Notice({ kind = 'info', children }: { kind?: 'ok' | 'bad' | 'info'; children: React.ReactNode }) {
  return (
    <div className={`notice notice-${kind}`} role={kind === 'bad' ? 'alert' : 'status'}>
      {children}
    </div>
  );
}
