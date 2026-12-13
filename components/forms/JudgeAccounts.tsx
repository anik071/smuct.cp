'use client';

import { useRouter } from 'next/navigation';
import { ExternalLink, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { JUDGES, cfClass, type JudgeMeta } from '@/lib/judges';
import { fmtTime, relativeTo } from '@/lib/format';
import type { JudgeAccount } from '@/lib/types';
import { JudgeIcon } from '@/components/JudgeIcon';
import { HandleBadge } from '@/components/ui';

type Msg = { kind: 'ok' | 'bad' | 'info'; text: string } | null;

async function callApi(body: Record<string, unknown>) {
  const supabase = createClient();
  const { data, error } = await supabase.functions.invoke('cp-api', { body });
  if (error) {
    let text = 'The server did not answer. Try again in a minute.';
    try {
      const j = await (error as { context?: Response }).context?.json();
      if (j?.error) text = j.error;
    } catch {
      /* keep the generic message */
    }
    throw new Error(text);
  }
  return data as { status?: string; message?: string; challenge?: { id: string; name: string; url: string }; expiresAt?: string; synced?: number };
}

function Card({ meta, account, userId, onChange }: { meta: JudgeMeta; account?: JudgeAccount; userId: string; onChange: () => void }) {
  const [handle, setHandle] = useState(account?.handle ?? '');
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<Msg>(null);
  const challenge = account?.challenge ? (JSON.parse(account.challenge) as { id: string; name: string; url: string }) : null;
  const expires = account?.challenge_issued_at ? new Date(new Date(account.challenge_issued_at).getTime() + 30 * 60e3) : null;
  const changed = handle.trim() !== (account?.handle ?? '');

  async function run(label: string, fn: () => Promise<void>) {
    setBusy(label);
    setMsg(null);
    try {
      await fn();
    } catch (e) {
      setMsg({ kind: 'bad', text: (e as Error).message });
    } finally {
      setBusy(null);
    }
  }

  const save = () =>
    run('save', async () => {
      const h = handle.trim();
      if (!/^[A-Za-z0-9_.\-]{2,40}$/.test(h)) throw new Error('Handles use letters, digits, dots, dashes or underscores.');
      const supabase = createClient();
      const { error } = account
        ? await supabase.from('judge_accounts').update({ handle: h }).eq('id', account.id)
        : await supabase.from('judge_accounts').insert({ profile_id: userId, judge: meta.id, handle: h });
      if (error) throw new Error(error.message);
      setMsg({ kind: 'ok', text: 'Handle saved. Verify it so it counts on the leaderboard.' });
      onChange();
    });

  const remove = () =>
    run('remove', async () => {
      if (!account) return;
      const supabase = createClient();
      const { error } = await supabase.from('judge_accounts').delete().eq('id', account.id);
      if (error) throw new Error(error.message);
      setHandle('');
      onChange();
    });

  const start = () =>
    run('start', async () => {
      await callApi({ action: 'verify-start', judge: meta.id });
      onChange();
    });

  const check = () =>
    run('check', async () => {
      const r = await callApi({ action: 'verify-check', judge: meta.id });
      if (r.status === 'verified') setMsg({ kind: 'ok', text: 'Verified. Your ratings are syncing now.' });
      else if (r.message) setMsg({ kind: r.status === 'manual_review' ? 'info' : 'bad', text: r.message });
      onChange();
    });

  return (
    <li className="card p-5">
      <div className="flex items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 text-lg font-semibold">
          <JudgeIcon judge={meta.id} size={22} />
          {meta.name}
        </h3>
        {account && <HandleBadge status={account.status} />}
      </div>

      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <label htmlFor={`h-${meta.id}`} className="sr-only">{meta.name} handle</label>
        <input
          id={`h-${meta.id}`}
          className="input font-mono"
          placeholder={`Your ${meta.name} handle`}
          value={handle}
          onChange={(e) => setHandle(e.target.value)}
          autoComplete="off"
          spellCheck={false}
        />
        {(changed || !account) && (
          <button type="button" className="btn btn-secondary" onClick={save} disabled={!!busy || !handle.trim()}>
            {busy === 'save' ? 'Saving…' : account ? 'Change handle' : 'Save handle'}
          </button>
        )}
      </div>
      {account && changed && <p className="hint mt-2">Changing the handle removes its verification and ratings.</p>}

      {account && !changed && (account.status === 'unverified' || account.status === 'failed') && (
        <div className="mt-4">
          {account.note && <p className="mb-3 text-sm text-bad">{account.note}</p>}
          <button type="button" className="btn btn-primary btn-sm" onClick={start} disabled={!!busy}>
            {busy === 'start' ? 'Starting…' : 'Start verification'}
          </button>
        </div>
      )}

      {account && !changed && account.status === 'pending' && challenge && (
        <div className="mt-4 rounded-lg border border-line bg-surface-2 p-4 text-sm">
          <p>
            From <span className="font-mono font-semibold">{account.handle}</span>, submit code that does <strong>not compile</strong> to{' '}
            <a href={challenge.url} target="_blank" rel="noreferrer" className="link inline-flex items-center gap-1">
              {challenge.name} <ExternalLink size={13} aria-hidden />
            </a>
            {expires && <> before <span className="num font-semibold">{fmtTime(expires)}</span> <span suppressHydrationWarning>({relativeTo(expires)})</span></>}.
          </p>
          <p className="mt-2 text-muted">Any language works, for example a file containing only <code className="font-mono">compile error</code>.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" className="btn btn-primary btn-sm" onClick={check} disabled={!!busy}>
              {busy === 'check' ? 'Checking…' : 'I submitted it, check now'}
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={start} disabled={!!busy}>
              Give me another problem
            </button>
          </div>
        </div>
      )}

      {account && !changed && account.status === 'manual_review' && (
        <p className="mt-4 text-sm text-muted">{account.note ?? 'An admin will check your submission and verify the account.'}</p>
      )}

      {account && !changed && account.status === 'verified' && (
        <dl className="mt-4 grid grid-cols-3 gap-2 text-sm">
          {meta.hasRating && (
            <div>
              <dt className="text-muted">Rating</dt>
              <dd className={`num text-lg font-bold ${meta.id === 'codeforces' ? cfClass(account.rating) : ''}`}>{account.rating ?? '—'}</dd>
            </div>
          )}
          <div>
            <dt className="text-muted">Solved</dt>
            <dd className="num text-lg font-bold">{account.solved_total ?? '—'}</dd>
          </div>
          <div>
            <dt className="text-muted">Last 30 days</dt>
            <dd className="num text-lg font-bold">{account.solved_30d ?? '—'}</dd>
          </div>
          <div className="col-span-3 text-xs text-muted" suppressHydrationWarning>
            {account.sync_error ? `Last sync failed: ${account.sync_error}` : account.last_synced_at ? `Synced ${relativeTo(account.last_synced_at)}` : 'First sync is on its way.'}
          </div>
        </dl>
      )}

      {msg && (
        <p role={msg.kind === 'bad' ? 'alert' : 'status'} className={`mt-3 text-sm ${msg.kind === 'bad' ? 'text-bad' : msg.kind === 'ok' ? 'text-ok' : 'text-primary'}`}>
          {msg.text}
        </p>
      )}

      {account && (
        <button type="button" className="mt-4 text-sm text-muted underline-offset-4 hover:text-bad hover:underline min-h-8" onClick={remove} disabled={!!busy}>
          Remove {meta.name} account
        </button>
      )}
    </li>
  );
}

export function JudgeAccounts({ userId, accounts }: { userId: string; accounts: JudgeAccount[] }) {
  const router = useRouter();
  const [syncMsg, setSyncMsg] = useState('');
  const [syncing, setSyncing] = useState(false);
  const verified = accounts.some((a) => a.status === 'verified');

  return (
    <div>
      <ul className="grid gap-4 md:grid-cols-2">
        {JUDGES.map((j) => (
          <Card key={`${j.id}-${accounts.find((a) => a.judge === j.id)?.handle ?? ''}`} meta={j} account={accounts.find((a) => a.judge === j.id)} userId={userId} onChange={() => router.refresh()} />
        ))}
      </ul>
      {verified && (
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={syncing}
            onClick={async () => {
              setSyncing(true);
              setSyncMsg('');
              try {
                const r = await callApi({ action: 'sync-mine' });
                setSyncMsg(r.synced ? `Updated ${r.synced} account${r.synced > 1 ? 's' : ''}.` : 'Everything was synced in the last 10 minutes.');
                router.refresh();
              } catch (e) {
                setSyncMsg((e as Error).message);
              } finally {
                setSyncing(false);
              }
            }}
          >
            <RefreshCw size={14} aria-hidden className={syncing ? 'animate-spin' : ''} /> {syncing ? 'Refreshing…' : 'Refresh my ratings'}
          </button>
          <span className="text-sm text-muted" role="status">{syncMsg}</span>
        </div>
      )}
    </div>
  );
}
