import { useEffect, useState } from 'react';

type Enquiry = {
  _id: string;
  name: string;
  email: string;
  company?: string;
  message: string;
  createdAt: string;
};
type Inbox = { status: 'loading' } | { status: 'error' } | { status: 'ready'; rows: Enquiry[]; nextCursor: string };
type Props = { apiUrl: string; token: string; onSessionExpired: () => void };

export default function SzaAdminInbox({ apiUrl, token, onSessionExpired }: Props) {
  const [inbox, setInbox] = useState<Inbox>({ status: 'loading' });
  const [page, setPage] = useState({ cursor: '', previous: [] as string[] });
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    if (!apiUrl || !token) return;
    const stop = new AbortController();
    const query = page.cursor ? `?cursor=${encodeURIComponent(page.cursor)}` : '';
    fetch(`${apiUrl}/admin/sza-enquiries${query}`, {
      headers: { 'x-auth-token': token },
      cache: 'no-store',
      credentials: 'omit',
      redirect: 'error',
      referrerPolicy: 'no-referrer',
      signal: AbortSignal.any([stop.signal, AbortSignal.timeout(15000)]),
    }).then(async response => {
      if (stop.signal.aborted) return;
      if (response.status === 401 || response.status === 403) {
        setInbox({ status: 'error' });
        onSessionExpired();
        return;
      }
      if (!response.ok) throw Error('Unable to load enquiries');
      const payload = await response.json();
      if (payload.ok !== true || !Array.isArray(payload.enquiries)) throw Error('Unexpected response');
      if (!stop.signal.aborted) setInbox({ status: 'ready', rows: payload.enquiries, nextCursor: typeof payload.nextCursor === 'string' ? payload.nextCursor : '' });
    }).catch(() => {
      if (!stop.signal.aborted) setInbox({ status: 'error' });
    });
    return () => stop.abort();
  }, [apiUrl, token, page.cursor, revision, onSessionExpired]);

  if (!token) return null;
  return <section aria-labelledby="admin-sza-heading" className="surface bg-ink-900/70 p-5 sm:p-7">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 id="admin-sza-heading" className="text-xl font-medium text-mist-50">Sza enquiries</h2>
      {!!apiUrl && <button type="button" className="px-4 py-2 rounded-full border hairline text-sm" disabled={inbox.status === 'loading'} onClick={() => { setInbox({ status: 'loading' }); setRevision(revision + 1); }}>Refresh</button>}
    </div>
    <p className="text-sm text-mist-300 mt-2">Reviewed visitor enquiries only. FAQ questions and chat activity are not included.</p>
    {!apiUrl ? <p role="status" className="mt-6">The admin API is not configured here.</p> :
      inbox.status === 'loading' ? <p role="status" className="mt-6">Loading enquiries…</p> :
      inbox.status === 'error' ? <p role="alert" className="mt-6 text-red-300">Couldn't load Sza enquiries. Try refreshing.</p> :
      !inbox.rows.length ? <p role="status" className="mt-6">No Sza enquiries yet.</p> :
      <ul className="mt-6 grid gap-3" aria-label="Saved Sza enquiries">
        {inbox.rows.map(row => <li key={row._id} className="rounded-xl border hairline bg-ink-950/55 p-4 break-words">
          <div className="flex flex-wrap gap-x-4 gap-y-1 items-baseline justify-between"><h3 className="font-medium">{row.name}</h3><time className="text-sm text-mist-300" dateTime={row.createdAt}>{new Date(row.createdAt).toLocaleString()}</time></div>
          <p className="mt-1 text-sm text-mist-300">{row.email}{row.company ? ` · ${row.company}` : ''}</p>
          <p className="mt-3 whitespace-pre-wrap text-sm">{row.message}</p>
        </li>)}
      </ul>}
    {!!apiUrl && inbox.status === 'ready' && (page.previous.length > 0 || inbox.nextCursor) && <div role="group" aria-label="Enquiry pages" className="mt-5 flex items-center flex-wrap gap-3 text-sm">
      <button type="button" className="rounded-full border hairline px-4 py-2" disabled={!page.previous.length} onClick={() => {
        if (!page.previous.length) return;
        setInbox({ status: 'loading' });
        setPage({ cursor: page.previous.at(-1) || '', previous: page.previous.slice(0, -1) });
      }}>Newer enquiries</button>
      <span aria-live="polite">Page {page.previous.length + 1}</span>
      <button type="button" className="rounded-full border hairline px-4 py-2" disabled={!inbox.nextCursor} onClick={() => {
        if (!inbox.nextCursor) return;
        setInbox({ status: 'loading' });
        setPage({ cursor: inbox.nextCursor, previous: [...page.previous, page.cursor] });
      }}>Older enquiries</button>
    </div>}
  </section>;
}
