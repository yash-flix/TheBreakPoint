import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { ArrowRight, ArrowUp, ChevronLeft, X } from 'lucide-react';
import avatar from '../assets/sza-avatar.png';
import './SzaChat.css';
import { faqEntries, faqGroups, matchFaq } from './szaFaq';
import type { FaqEntry } from './szaFaq';

const endpoint = String(import.meta.env.VITE_SZA_CONTACT_ENDPOINT || '').trim();
const shortcuts = faqEntries.filter(([id]) => ['pilot', 'timeline'].includes(id));
const blank = { name: '', email: '', message: '', website: '' };
type Stage = 'guide' | 'faq' | 'answer' | 'form' | 'review' | 'done';
export default function SzaChat({ preview }: { preview: boolean }) {
  const [open, setOpen] = useState(false);
  const [stage, setStage] = useState<Stage>('guide');
  const [answer, setAnswer] = useState<readonly [string, string]>(['', '']);
  const [suggestions, setSuggestions] = useState<readonly FaqEntry[]>([]);
  const [openGroup, setOpenGroup] = useState('');
  const [query, setQuery] = useState('');
  const [details, setDetails] = useState(blank);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const launcher = useRef<HTMLButtonElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (open) heading.current?.focus(); }, [open, stage, answer]);
  function reset() { setStage('guide'); setQuery(''); setDetails(blank); setError(false); setSuggestions([]); setOpenGroup(''); }
  function close() { if (busy) return; setOpen(false); reset(); requestAnimationFrame(() => launcher.current?.focus()); }
  function browse(group = '') { setQuery(''); setOpenGroup(group); setStage('faq'); }
  function respond(title: string, body: string, choices: readonly FaqEntry[] = []) { setQuery(''); setAnswer([title, body]); setSuggestions(choices); setStage('answer'); }
  function ask(e: FormEvent) {
    e.preventDefault();
    const value = query.trim();
    if (!value) return;
    const matches = matchFaq(value);
    if (matches.length === 1) respond(matches[0][1], matches[0][2]);
    else if (matches.length > 1) respond('Which would you like to know about?', 'Pick a question below to see its answer.', matches);
    else respond('I don’t have a prepared answer for that.', 'Browse questions or choose “Contact the team” to ask the studio directly. Your typed question won’t be included in the enquiry.');
  }
  async function submit() {
    if (busy || stage !== 'review') return;
    if (preview) { setDetails(blank); setStage('done'); return; }
    if (!endpoint) return;
    setBusy(true); setError(false);
    try {
      const response = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(details), credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(20000) });
      if (!response.ok || (await response.json())?.ok !== true) throw new Error();
      setDetails(blank); setStage('done');
    } catch { setError(true); } finally { setBusy(false); }
  }
  return <aside className="sza" aria-label="Sza studio guide">
    {open && <section role="dialog" aria-labelledby="sza-title" id="sza-panel" className="sza-panel" onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } }}>
      <header className="sza-head"><img src={avatar} alt="" /><div><strong>Sza</strong></div><button type="button" className="sza-icon" onClick={close} disabled={busy} aria-label="Close Sza"><X size={18} /></button></header>
      <div className="sza-body" key={stage}>
        {(stage === 'answer' || stage === 'faq' || stage === 'form') && <button className="sza-back" onClick={reset}><ChevronLeft size={15} /> All topics</button>}
        <p className="sza-kicker">{stage === 'form' || stage === 'review' ? 'Studio enquiries' : 'TheBreakPoint / Guide'}</p>
        <h2 tabIndex={-1} ref={heading} id="sza-title">{{ guide: 'How can I help?', faq: 'Browse all questions', answer: answer[0], form: 'Contact the team', review: 'Review your enquiry', done: preview ? 'Preview only. No enquiry saved.' : 'Your enquiry was saved.' }[stage]}</h2>
        {stage === 'guide' && <p>Explore what we build, how pilots work, and when a person takes over.</p>}
        {stage === 'answer' && <p>{answer[1]}</p>}
        {(stage === 'guide' || stage === 'answer') && <>
          <div className="sza-options">
            {suggestions.map(([id, title, body]) => <button key={id} onClick={() => respond(title, body)}>{title}<ArrowRight /></button>)}
            {stage === 'guide' && <><button onClick={() => browse(faqGroups[0][0])}>Explore AI services <ArrowRight /></button>{shortcuts.map(([id, title, body]) => <button key={id} onClick={() => respond(title, body)}>{title}<ArrowRight /></button>)}</>}
            <button onClick={() => browse()}>Browse all {faqEntries.length} questions <ArrowRight /></button>
          </div>
          <form className="sza-ask" onSubmit={ask}><label className="sza-sr" htmlFor="sza-question">Ask about a studio topic</label><input id="sza-question" placeholder="Ask about a studio topic…" value={query} maxLength={200} autoComplete="off" onChange={e => setQuery(e.target.value)} /><button disabled={!query.trim()} aria-label="Find a prepared answer"><ArrowUp size={17}/></button></form>
          <small>Prepared answers only. Your question stays here. Leave out sensitive information.</small></>}
        {stage === 'faq' && <div className="sza-groups" aria-label="FAQ categories">
          <p>Choose a category to see its questions.</p>
          {faqGroups.map(([group, entries], i) => <div key={group}>
            <h3><button className="sza-group-button" aria-expanded={openGroup === group} aria-controls={`sza-faq-group-${i}`} onClick={() => setOpenGroup(openGroup === group ? '' : group)}>{group} <span aria-hidden="true">{openGroup === group ? '−' : '+'}</span></button></h3>
            <div id={`sza-faq-group-${i}`} hidden={openGroup !== group}>{openGroup === group && <div className="sza-options">{entries.map(([id, title, body]) => <button key={id} onClick={() => respond(title, body)}>{title}<ArrowRight /></button>)}</div>}</div>
          </div>)}
        </div>}
        {stage === 'form' && (!preview && !endpoint ? <p>Enquiry saving isn’t available here right now. No details can be saved from this form.</p> :
          <form className="sza-form" onSubmit={e => { e.preventDefault(); setDetails({ name: details.name.trim(), email: details.email.trim(), message: details.message.trim(), website: details.website }); setError(false); setStage('review'); }}>
            <p>Only the details you enter here are saved for the studio team to review. Leave out passwords, customer data and other sensitive information.</p>
            <label>Name<input autoComplete="name" required maxLength={100} pattern=".*\S.*" value={details.name} onChange={e => setDetails({ ...details, name: e.target.value })} /></label>
            <label>Work email<input type="email" autoComplete="email" required maxLength={254} value={details.email} onChange={e => setDetails({ ...details, email: e.target.value })} /></label>
            <label>Short enquiry<textarea required rows={3} maxLength={1500} value={details.message} onChange={e => setDetails({ ...details, message: e.target.value })} /></label>
            <label hidden>Website<input tabIndex={-1} autoComplete="off" value={details.website} onChange={e => setDetails({ ...details, website: e.target.value })} /></label>
            <button className="sza-primary" disabled={!details.name.trim() || !details.message.trim()}>Review enquiry <ArrowRight size={15}/></button></form>)}
        {stage === 'review' && <><p>{preview ? 'This is a private preview. No details will be saved.' : 'Only the details below will be saved for the studio team to review in its admin panel. Your FAQ activity isn’t included.'}</p><dl className="sza-review">{(['name','email','message'] as const).map((k,i) => <div key={k}><dt>{['Name','Work email','Enquiry'][i]}</dt><dd>{details[k]}</dd></div>)}</dl>
          {error && <p role="alert">We couldn’t confirm that your enquiry was saved. Your details are still here.</p>}
          <button className="sza-primary" onClick={submit} disabled={busy}>{busy ? 'Saving…' : preview ? 'Confirm preview' : 'Save enquiry'} <ArrowRight size={15}/></button><button className="sza-secondary" onClick={() => setStage('form')} disabled={busy}>Edit details</button></>}
        {stage === 'done' && <><p>{preview ? 'Your preview details were cleared without saving.' : 'The team can reply to the work email you provided.'}</p><button className="sza-primary" onClick={reset}>Start over <ArrowRight size={15}/></button></>}
      </div>
      {['guide','faq','answer'].includes(stage) && <footer className="sza-foot"><button onClick={() => {setQuery(''); setStage('form');}}>Contact the team <ArrowRight size={15}/></button></footer>}
    </section>}
    {!open && <button ref={launcher} className="sza-launcher" aria-haspopup="dialog" aria-expanded={false} aria-label="Ask Sza, the studio guide" onClick={() => setOpen(true)}><img src={avatar} alt="" width={84} height={84} draggable={false}/><span>Ask Sza</span></button>}
  </aside>;
}
