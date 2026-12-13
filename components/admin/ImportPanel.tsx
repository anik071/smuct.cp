'use client';

import Papa from 'papaparse';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';

type Msg = { kind: 'ok' | 'bad'; text: string } | null;

function Status({ msg }: { msg: Msg }) {
  if (!msg) return null;
  return <p role={msg.kind === 'bad' ? 'alert' : 'status'} className={`text-sm ${msg.kind === 'bad' ? 'text-bad' : 'text-ok'}`}>{msg.text}</p>;
}

export function ImportPanel() {
  const router = useRouter();
  const [source, setSource] = useState<'codeforces' | 'vjudge'>('vjudge');
  const [contestId, setContestId] = useState('');
  const [title, setTitle] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<Msg>(null);

  const [csvTitle, setCsvTitle] = useState('');
  const [csvDate, setCsvDate] = useState('');
  const [csvUrl, setCsvUrl] = useState('');
  const [csvRows, setCsvRows] = useState<Record<string, string>[]>([]);
  const [csvMsg, setCsvMsg] = useState<Msg>(null);
  const [csvBusy, setCsvBusy] = useState(false);

  async function importRemote(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const supabase = createClient();
    const { data, error } = await supabase.functions.invoke('cp-api', { body: { action: 'import', source, contestId: contestId.trim(), title: title.trim() || undefined } });
    setBusy(false);
    if (error) {
      let text = error.message;
      try {
        const j = await (error as { context?: Response }).context?.json();
        if (j?.error) text = j.error;
      } catch {
        /* keep message */
      }
      return setMsg({ kind: 'bad', text });
    }
    setMsg({ kind: 'ok', text: `Imported "${data.title}" with ${data.rows} rows.` });
    setContestId('');
    setTitle('');
    router.refresh();
  }

  function onCsv(file: File) {
    setCsvMsg(null);
    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (h) => h.trim().toLowerCase(),
      complete: (res) => {
        const rows = res.data.filter((r) => r.handle && r.rank);
        if (!rows.length) return setCsvMsg({ kind: 'bad', text: 'No rows found. The file needs columns: handle, rank, solved, penalty.' });
        setCsvRows(rows);
        setCsvMsg({ kind: 'ok', text: `${rows.length} rows ready to import.` });
      },
      error: (err) => setCsvMsg({ kind: 'bad', text: err.message }),
    });
  }

  async function importCsv(e: React.FormEvent) {
    e.preventDefault();
    if (!csvTitle.trim()) return setCsvMsg({ kind: 'bad', text: 'Give the contest a title.' });
    if (!csvRows.length) return setCsvMsg({ kind: 'bad', text: 'Choose a CSV file first.' });
    setCsvBusy(true);
    const supabase = createClient();
    const rows = csvRows.map((r) => ({ handle: r.handle.trim(), rank: Number(r.rank), solved: Number(r.solved || 0), penalty: Number(r.penalty || 0) }));
    const { error } = await supabase.rpc('admin_import_results', {
      p_contest: { title: csvTitle.trim(), platform: 'other', held_on: csvDate || null, url: csvUrl.trim() || null },
      p_rows: rows,
    });
    setCsvBusy(false);
    if (error) return setCsvMsg({ kind: 'bad', text: error.message });
    setCsvMsg({ kind: 'ok', text: `Imported ${rows.length} rows into "${csvTitle.trim()}".` });
    setCsvRows([]);
    setCsvTitle('');
    router.refresh();
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <form onSubmit={importRemote} className="card grid content-start gap-4 p-6">
        <h3 className="text-lg">Import from VJudge or Codeforces</h3>
        <p className="text-sm text-muted">Public VJudge contests import directly. Codeforces group and gym contests need the CF_API_KEY and CF_API_SECRET secrets of a group manager.</p>
        <div className="field">
          <label htmlFor="imp-src">Source</label>
          <select id="imp-src" className="input" value={source} onChange={(e) => setSource(e.target.value as 'codeforces' | 'vjudge')}>
            <option value="vjudge">VJudge</option>
            <option value="codeforces">Codeforces</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="imp-id">Contest id</label>
          <input id="imp-id" className="input font-mono" inputMode="numeric" value={contestId} onChange={(e) => setContestId(e.target.value)} placeholder={source === 'vjudge' ? 'e.g. 712345 from vjudge.net/contest/712345' : 'e.g. 2041 or a gym id'} required />
        </div>
        <div className="field">
          <label htmlFor="imp-title">Title <span className="font-normal text-muted">(optional, defaults to the contest name)</span></label>
          <input id="imp-title" className="input" value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div><button className="btn btn-primary" disabled={busy}>{busy ? 'Importing…' : 'Import standings'}</button></div>
        <Status msg={msg} />
      </form>

      <form onSubmit={importCsv} className="card grid content-start gap-4 p-6">
        <h3 className="text-lg">Upload standings as CSV</h3>
        <p className="text-sm text-muted">Columns: <code className="font-mono">handle, rank, solved, penalty</code>. Handles are matched to verified judge handles or site usernames.</p>
        <div className="field">
          <label htmlFor="csv-title">Contest title</label>
          <input id="csv-title" className="input" value={csvTitle} onChange={(e) => setCsvTitle(e.target.value)} required />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="field">
            <label htmlFor="csv-date">Date</label>
            <input id="csv-date" type="date" className="input" value={csvDate} onChange={(e) => setCsvDate(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="csv-url">Link <span className="font-normal text-muted">(optional)</span></label>
            <input id="csv-url" className="input" value={csvUrl} onChange={(e) => setCsvUrl(e.target.value)} />
          </div>
        </div>
        <div className="field">
          <label htmlFor="csv-file">CSV file</label>
          <input id="csv-file" type="file" accept=".csv,text/csv" className="input" onChange={(e) => e.target.files?.[0] && onCsv(e.target.files[0])} />
        </div>
        <div><button className="btn btn-primary" disabled={csvBusy}>{csvBusy ? 'Importing…' : 'Import CSV'}</button></div>
        <Status msg={csvMsg} />
      </form>
    </div>
  );
}

export function MediaUpload({ userId }: { userId: string }) {
  const [url, setUrl] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <div className="card grid gap-3 p-5">
      <label htmlFor="media-file" className="label">Upload an image for an event cover</label>
      <input
        id="media-file"
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="input"
        disabled={busy}
        onChange={async (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          setErr('');
          if (file.size > 5 * 1024 * 1024) return setErr('Images must be under 5 MB.');
          setBusy(true);
          const supabase = createClient();
          const path = `${userId}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.]/g, '-')}`;
          const { error } = await supabase.storage.from('media').upload(path, file);
          setBusy(false);
          if (error) return setErr(error.message);
          setUrl(supabase.storage.from('media').getPublicUrl(path).data.publicUrl);
        }}
      />
      {busy && <p className="hint">Uploading…</p>}
      {err && <p className="field-error" role="alert">{err}</p>}
      {url && (
        <div className="field">
          <label htmlFor="media-url">Image address (paste into Cover image)</label>
          <input id="media-url" className="input font-mono text-xs" readOnly value={url} onFocus={(e) => e.target.select()} />
        </div>
      )}
    </div>
  );
}
