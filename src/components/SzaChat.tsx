import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import {
  ArrowRight,
  ArrowUp,
  ChevronLeft,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import avatar from '../assets/sza-avatar.png';
import './SzaChat.css';
import { emailError, isEmail } from './validation';
import { matchFaq, matchIntent } from './szaFaq';
import { playChime } from './szaSound';

const endpoint = String(import.meta.env.VITE_SZA_CONTACT_ENDPOINT || '').trim();
// With no chat endpoint, Sza answers from the prepared FAQ in the browser.
const chatEndpoint = String(
  import.meta.env.VITE_SZA_CHAT_ENDPOINT ??
    (import.meta.env.PROD ? 'https://sza-rag.onrender.com/chat' : ''),
).trim();
const unavailable =
  'I can’t answer right now. Please try again in a moment, or email thebreakpoint.inc@gmail.com.';
const blank = { name: '', email: '', message: '', website: '' };
type Stage = 'chat' | 'form' | 'review' | 'done';
type Turn = { question: string; reply: string | null };
type Chat = { id: string; turns: Turn[] };

const chatKey = 'sza-chat';
// Sza remounts on every page change, so the conversation lives in the tab's storage.
function loadChat(): Chat {
  try {
    const saved = JSON.parse(sessionStorage.getItem(chatKey) || '');
    if (saved?.id && Array.isArray(saved.turns)) return saved;
  } catch {
    /* Start a new conversation. */
  }
  return { id: crypto.randomUUID(), turns: [] };
}

async function askSza(id: string, message: string) {
  try {
    const response = await fetch(chatEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ session_id: id, message }),
      credentials: 'omit',
      signal: AbortSignal.timeout(90000),
    });
    if (response.status === 429)
      return 'That’s a lot of messages at once. Please wait a minute and try again.';
    if (!response.ok) return unavailable;
    return String((await response.json()).answer || unavailable);
  } catch {
    return unavailable;
  }
}

function replyTo(text: string, previousQuestion = '') {
  if (/^(hi|hello|hey|hiya|yo|namaste|good (morning|afternoon|evening))( there| sza)?[!?.\s]*$/i.test(text.trim()))
    return 'Hi! I’m Sza. Are you exploring a service, planning a project, or checking how our process works?';
  if (/^(how are you|how is it going|what's up|whats up)[!?.\s]*$/i.test(text.trim()))
    return 'Doing well, thanks for asking. What are you working on today?';
  if (/^(bye|goodbye|see you|talk later)[!?.\s]*$/i.test(text.trim()))
    return 'See you soon. Come back whenever you have a question.';
  if (/^(ok|okay|alright|sounds good|got it)[!?.\s]*$/i.test(text.trim()))
    return 'Great. What would you like to look at next?';
  if (/^(help|what can i ask|what can you help with)[!?.\s]*$/i.test(text.trim()))
    return 'Ask me about AI services, integrations, project scope, timelines, pricing, or how we test a pilot.';
  const question =
    text
      .trim()
      .replace(/^(hi|hello|hey)( there| sza)?[,.!\s]+/i, '')
      .trim() || text;
  if (/\b(connect|speak|talk|chat|contact|reach)\b.*\b(team|person|human|someone|sales|you)\b|\b(team|person|human|someone)\b.*\b(connect|speak|talk|contact|reach)\b/i.test(question))
    return 'I can help you reach the team. Use “Contact the team” below to leave an enquiry, or visit the Contact page for WhatsApp and email.';
  if (/\b(how|what)\b.*\b(process|workflow|work)\b.*\b(work|happen)|\b(how do you work|your process|how does it work)\b/i.test(question))
    return 'We start by mapping one workflow and agreeing on what success means. Then we build a focused pilot, connect it to your tools, and review real and difficult cases before expanding.';
  if (/\b(explor|looking at|interested in|show me|tell me about)\b.*\b(service|offer|capabilit)|^(services?|options)[?.!\s]*$/i.test(question))
    return 'We build WhatsApp and voice agents, customer support copilots, document review, internal knowledge assistants, and workflow automation. Which area fits what you have in mind?';
  if (/\b(what (about|else)|tell me more|more details|how so|and that)\b/i.test(question) && /service|process|pilot/i.test(previousQuestion))
    return 'Tell me which workflow or service interests you. I can explain what a pilot involves, how we integrate it, or how we evaluate the result.';
  if (
    /^(hi|hello|hey|hiya|good (morning|evening|afternoon))( there| sza)?[!.?\s]*$/i.test(
      question,
    )
  )
    return 'Hello! What would you like to build or improve?';
  if (
    /^(thanks|thank you|great|perfect|cheers)( sza)?[!.?\s]*$/i.test(question)
  )
    return 'You’re welcome! I’m here if you have another question.';
  const topic = question.replace(
    /^(?:and |also )?(?:what about |how about |tell me (?:more )?about |can you explain |i(?:'d like| want) to know about )?(?:your |the )?/i,
    '',
  );
  const direct = matchFaq(question);
  const matches = direct.length ? direct : matchFaq(topic);
  if (matches.length)
    return matches
      .slice(0, 2)
      .map((entry) => entry[2])
      .join('\n\n');
  const intent = matchIntent(topic);
  if (intent) return intent[2];
  if (
    /^(?:how much|how much is it|how much do you charge|prices|costs|pricing plans)[?!. ]*$/i.test(
      topic,
    )
  )
    return matchFaq('pricing')[0][2];
  if (
    /\b(what do you offer|what services|what can you build|what does your company do|tell me about thebreakpoint)\b/i.test(
      question,
    )
  )
    return matchFaq('services')[0][2];
  if (/\b(who are you|your name)\b/i.test(question))
    return 'I’m Sza, TheBreakPoint’s studio guide. I use prepared answers to help with services, pricing and project planning.';
  return 'I’m not sure about that one. Could you tell me a little more about the task? For a project-specific answer, you can contact the team below.';
}

export default function SzaChat({ preview }: { preview: boolean }) {
  const [open, setOpen] = useState(false);
  const [muted, setMuted] = useState(() => {
    try {
      return localStorage.getItem('sza-muted') === 'true';
    } catch {
      return false;
    }
  });
  const [stage, setStage] = useState<Stage>('chat');
  const [chat] = useState(loadChat);
  const [turns, setTurns] = useState<Turn[]>(chat.turns);
  const thinking = turns.at(-1)?.reply === null;
  const [query, setQuery] = useState('');
  const [details, setDetails] = useState(blank);
  const [badEmail, setBadEmail] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const launcher = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const history = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  // The chat service sleeps when idle, so wake it before the first question.
  useEffect(() => {
    if (open && chatEndpoint)
      fetch(new URL('/health', chatEndpoint)).catch(() => {});
  }, [open]);

  useEffect(() => {
    if (!open) return;
    if (stage === 'chat') input.current?.focus({ preventScroll: true });
    else heading.current?.focus({ preventScroll: true });
  }, [open, stage]);

  useEffect(() => {
    try {
      const answered = turns.filter(({ reply }) => reply !== null);
      sessionStorage.setItem(chatKey, JSON.stringify({ id: chat.id, turns: answered }));
    } catch {
      /* This page only. */
    }
  }, [chat.id, turns]);

  useEffect(() => {
    const log = history.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [turns, open, stage]);

  function back() {
    setStage('chat');
    setDetails(blank);
    setBadEmail(false);
    setError(false);
  }
  function close() {
    if (busy) return;
    setOpen(false);
    back();
    requestAnimationFrame(() =>
      launcher.current?.focus({ preventScroll: true }),
    );
  }
  async function ask(event: FormEvent) {
    event.preventDefault();
    const question = query.trim();
    if (!question || thinking) return;
    setQuery('');
    input.current?.focus({ preventScroll: true });
    if (!chatEndpoint) {
      const reply = replyTo(question, turns.at(-1)?.question ?? '');
      setTurns([...turns, { question, reply }]);
      return;
    }
    setTurns([...turns, { question, reply: null }]);
    const reply = await askSza(chat.id, question);
    setTurns([...turns, { question, reply }]);
  }
  function toggleSound() {
    setMuted(!muted);
    try {
      localStorage.setItem('sza-muted', String(!muted));
    } catch {
      /* Session only. */
    }
    if (muted) playChime();
  }
  async function submit() {
    if (busy || stage !== 'review') return;
    if (preview) {
      setDetails(blank);
      setStage('done');
      return;
    }
    if (!endpoint) return;
    setBusy(true);
    setError(false);
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(details),
        credentials: 'omit',
        redirect: 'error',
        referrerPolicy: 'no-referrer',
        signal: AbortSignal.timeout(20000),
      });
      if (!response.ok || (await response.json())?.ok !== true)
        throw new Error();
      setDetails(blank);
      setStage('done');
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <aside className="sza" aria-label="Sza studio guide">
      {open ? (
        <section
          role="dialog"
          aria-labelledby="sza-title"
          id="sza-panel"
          className="sza-panel"
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.stopPropagation();
              close();
            }
          }}
        >
          <header className="sza-head">
            <img src={avatar} alt="" />
            <div>
              <strong id="sza-title">Sza</strong>
              <span>TheBreakPoint studio guide</span>
            </div>
            <button
              type="button"
              className="sza-icon"
              onClick={toggleSound}
              aria-label={muted ? 'Enable hover sound' : 'Mute hover sound'}
              title={muted ? 'Enable sound' : 'Mute sound'}
            >
              {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
            </button>
            <button
              type="button"
              className="sza-icon"
              onClick={close}
              disabled={busy}
              aria-label="Close Sza"
            >
              <X size={20} />
            </button>
          </header>
          {stage === 'chat' ? (
            <>
              <div
                className="sza-body sza-log"
                ref={history}
                role="log"
                aria-label="Conversation with Sza"
                tabIndex={0}
              >
                <p className="sza-bubble">
                  Hi, I’m Sza! What would you like to know about TheBreakPoint?
                </p>
                <p className="sza-bubble">
                  I can help with AI services, project timelines and pricing.
                </p>
                {turns.map(({ question, reply }, i) => (
                  <div key={i} className="sza-turn">
                    <p className="sza-bubble sza-user">
                      <span className="sza-sr">You: </span>
                      {question}
                    </p>
                    <p className="sza-bubble">
                      <span className="sza-sr">Sza: </span>
                      {reply ?? <span className="sza-thinking">Thinking…</span>}
                    </p>
                  </div>
                ))}
              </div>
              <footer className="sza-foot">
                <form className="sza-ask" onSubmit={ask}>
                  <input
                    id="sza-question"
                    aria-label="Message Sza"
                    placeholder="Message Sza…"
                    value={query}
                    maxLength={500}
                    autoComplete="off"
                    onChange={(e) => setQuery(e.target.value)}
                  />
                  <button disabled={!query.trim() || thinking} aria-label="Send message">
                    <ArrowUp size={20} />
                  </button>
                </form>
                <div>
                  <small>
                    {chatEndpoint
                      ? 'AI answers, saved for a limited time. Don’t share private details.'
                      : 'Prepared answers · Private chat'}
                  </small>
                  {!preview && !endpoint ? (
                    <Link to="/contact">Contact the team</Link>
                  ) : (
                    <button onClick={() => setStage('form')}>
                      Contact the team
                    </button>
                  )}
                </div>
              </footer>
            </>
          ) : (
            <div className="sza-body" key={stage}>
              <button className="sza-back" onClick={back} disabled={busy}>
                <ChevronLeft size={15} />
                Back to chat
              </button>
              <h2 tabIndex={-1} ref={heading}>
                {
                  {
                    form: 'Contact the team',
                    review: 'Review your enquiry',
                    done: preview ? 'Preview complete' : 'Enquiry saved',
                  }[stage]
                }
              </h2>
              {stage === 'form' &&
                (!preview && !endpoint ? (
                  <p>
                    Enquiry saving isn’t available here right now. No details
                    can be saved from this form.
                  </p>
                ) : (
                  <form
                    className="sza-form"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!isEmail(details.email)) {
                        setBadEmail(true);
                        e.currentTarget
                          .querySelector<HTMLInputElement>('[name=email]')
                          ?.focus();
                        return;
                      }
                      setDetails({
                        name: details.name.trim(),
                        email: details.email.trim(),
                        message: details.message.trim(),
                        website: details.website,
                      });
                      setError(false);
                      setStage('review');
                    }}
                  >
                    <p>
                      Only the details you enter here are saved for the studio
                      team to review. Leave out passwords, customer data and
                      other sensitive information.
                    </p>
                    <label>
                      Name
                      <input
                        autoComplete="name"
                        required
                        maxLength={100}
                        pattern=".*\S.*"
                        value={details.name}
                        onChange={(e) =>
                          setDetails({ ...details, name: e.target.value })
                        }
                      />
                    </label>
                    <label>
                      Work email
                      <input
                        name="email"
                        inputMode="email"
                        autoCapitalize="none"
                        spellCheck={false}
                        autoComplete="email"
                        required
                        maxLength={254}
                        aria-invalid={badEmail}
                        aria-describedby={
                          badEmail ? 'sza-email-error' : undefined
                        }
                        value={details.email}
                        onChange={(e) => {
                          setDetails({ ...details, email: e.target.value });
                          if (isEmail(e.target.value)) setBadEmail(false);
                        }}
                        onBlur={(e) =>
                          setBadEmail(
                            !!e.target.value.trim() && !isEmail(e.target.value),
                          )
                        }
                      />
                    </label>
                    {badEmail && (
                      <p
                        id="sza-email-error"
                        className="sza-field-error"
                        role="alert"
                      >
                        {emailError}
                      </p>
                    )}
                    <label>
                      Short enquiry
                      <textarea
                        required
                        rows={3}
                        maxLength={1500}
                        value={details.message}
                        onChange={(e) =>
                          setDetails({ ...details, message: e.target.value })
                        }
                      />
                    </label>
                    <label hidden>
                      Website
                      <input
                        tabIndex={-1}
                        autoComplete="off"
                        value={details.website}
                        onChange={(e) =>
                          setDetails({ ...details, website: e.target.value })
                        }
                      />
                    </label>
                    <button
                      className="sza-primary"
                      disabled={
                        !details.name.trim() ||
                        !details.message.trim() ||
                        !isEmail(details.email)
                      }
                    >
                      Review enquiry <ArrowRight size={15} />
                    </button>
                  </form>
                ))}
              {stage === 'review' && (
                <>
                  <p>
                    {preview
                      ? 'This is a private preview. No details will be saved.'
                      : 'Only the details below will be saved for the studio team to review in its admin panel. Your FAQ activity isn’t included.'}
                  </p>
                  <dl className="sza-review">
                    {(['name', 'email', 'message'] as const).map((k, i) => (
                      <div key={k}>
                        <dt>{['Name', 'Work email', 'Enquiry'][i]}</dt>
                        <dd>{details[k]}</dd>
                      </div>
                    ))}
                  </dl>
                  {error && (
                    <p role="alert">
                      We couldn’t confirm that your enquiry was saved. Your
                      details are still here.
                    </p>
                  )}
                  <button
                    className="sza-primary"
                    onClick={submit}
                    disabled={busy}
                  >
                    {busy
                      ? 'Saving…'
                      : preview
                        ? 'Confirm preview'
                        : 'Save enquiry'}{' '}
                    <ArrowRight size={15} />
                  </button>
                  <button
                    className="sza-secondary"
                    onClick={() => setStage('form')}
                    disabled={busy}
                  >
                    Edit details
                  </button>
                </>
              )}
              {stage === 'done' && (
                <p>
                  {preview
                    ? 'Your preview details were cleared without saving.'
                    : 'The team can reply to your work email.'}
                </p>
              )}
            </div>
          )}
        </section>
      ) : (
        <button
          ref={launcher}
          className="sza-launcher"
          aria-haspopup="dialog"
          aria-expanded={false}
          aria-label="Ask Sza, the studio guide"
          onPointerEnter={(event) => {
            if (!muted && event.pointerType === 'mouse') playChime();
          }}
          onClick={() => {
            if (!muted) playChime();
            setOpen(true);
          }}
        >
          <img src={avatar} alt="" width={84} height={84} draggable={false} />
          <span>Ask Sza</span>
        </button>
      )}
    </aside>
  );
}
