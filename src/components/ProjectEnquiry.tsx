import { useState, type FormEvent } from 'react';
import { ArrowUpRight, Mail } from 'lucide-react';
import { Link } from 'react-router-dom';
import './ProjectEnquiry.css';
import { emailError, isEmail, isPhone, phoneError } from './validation';

const whatsapp = 'https://wa.me/918329761217';
const api =
  import.meta.env.VITE_API_BASE_URL ||
  'https://thebreakpoint-dttn.onrender.com/api';

function isComplete(form: HTMLFormElement) {
  const fields = new FormData(form);
  return [...fields].every(([key, field]) => {
    const value = String(field).trim();
    if (key === 'email') return isEmail(value);
    if (key === 'contact') return isPhone(value);
    return value !== '';
  });
}

export default function ProjectEnquiry({
  preview,
  email,
}: {
  preview: boolean;
  email: string;
}) {
  const [status, setStatus] = useState<'idle' | 'pending' | 'sent' | 'failed'>(
    'idle',
  );
  const [badEmail, setBadEmail] = useState(false);
  const [badPhone, setBadPhone] = useState(false);
  const [ready, setReady] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const value = (key: string) => String(fields.get(key) ?? '').trim();
    const name = value('name');
    const message = value('message');
    const reply = value('email');
    const subject = value('subject');
    if (!isComplete(form)) return;
    if (preview) {
      const text = [
        `Hi TheBreakPoint, I’m ${name}.`,
        subject,
        message,
        `Email: ${reply}`,
      ].join('\n\n');
      window.location.assign(whatsapp + '?text=' + encodeURIComponent(text));
      return;
    }
    setStatus('pending');
    try {
      const response = await fetch(api.replace(/\/$/, '') + '/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email: reply,
          contact: value('contact'),
          subject,
          message,
        }),
        signal: AbortSignal.timeout(30000),
      });
      if (!response.ok || !(await response.json()).success) throw new Error();
      form.reset();
      setReady(false);
      setStatus('sent');
    } catch {
      setStatus('failed');
    }
  }

  return (
    <main className="bp-wrap enquiry">
      <header>
        <p className="eyeline">Contact</p>
        <h1>
          Let’s <em>talk.</em>
        </h1>
        <p>
          Tell us what your team does today and where you’d like AI to help.
        </p>
        <div className="contact-icons">
          <a href={whatsapp} target="_blank" rel="noopener noreferrer"
            aria-label="Chat on WhatsApp" title="Chat on WhatsApp">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M3.8 16.9A9.6 9.6 0 1 1 7.3 20.4L2 22Z"
                stroke="currentColor" strokeWidth="1.65" strokeLinejoin="round" />
              <path fill="currentColor" d="M8.6 6.7c.5 0 .7.1.9.6l1 2.3c.2.5-.4 1-.9 1.6-.2.2-.2.4 0 .7a8.3 8.3 0 0 0 3.8 3c.3.1.5 0 .7-.2l1-1.2c.2-.3.4-.3.8-.1l2.1 1c.4.2.4.4.3.9-.3 1.6-1.8 2.4-3.3 2.1-3.5-.7-7.7-4.1-8.4-7.5-.3-1.4.7-3.2 2-3.2Z" />
            </svg>
          </a>
          <a href={'mailto:' + email} aria-label="Email TheBreakPoint" title="Email TheBreakPoint">
            <Mail size={25} strokeWidth={1.65} aria-hidden />
          </a>
        </div>
      </header>
      <form
        onSubmit={submit}
        onChange={(event) => {
          setReady(isComplete(event.currentTarget));
          if (status !== 'pending') setStatus('idle');
        }}
      >
        <label>
          Your name
          <input
            name="name"
            autoComplete="name"
            required
            pattern=".*\S.*"
            maxLength={80}
          />
        </label>
        <div>
          <label>
            Work email
            <input
              name="email"
              inputMode="email"
              autoCapitalize="none"
              spellCheck={false}
              autoComplete="email"
              required
              maxLength={150}
              aria-invalid={badEmail}
              aria-describedby={badEmail ? 'enquiry-email-error' : undefined}
              onChange={(e) => {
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
            <p id="enquiry-email-error" className="field-error" role="alert">
              {emailError}
            </p>
          )}
        </div>
        {!preview && (
          <div className="wide">
            <label>
              Phone number
              <input
                type="tel"
                name="contact"
                autoComplete="tel"
                required
                maxLength={25}
                aria-invalid={badPhone}
                aria-describedby={badPhone ? 'enquiry-phone-error' : undefined}
                onChange={(e) => {
                  if (isPhone(e.target.value)) setBadPhone(false);
                }}
                onBlur={(e) =>
                  setBadPhone(
                    !!e.target.value.trim() && !isPhone(e.target.value),
                  )
                }
              />
            </label>
            {badPhone && (
              <p id="enquiry-phone-error" className="field-error" role="alert">
                {phoneError}
              </p>
            )}
          </div>
        )}
        <label className="wide">
          Subject
          <input
            name="subject"
            required
            pattern=".*\S.*"
            placeholder="What would you like to discuss?"
            maxLength={120}
          />
        </label>
        <label className="wide">
          Message
          <textarea
            name="message"
            rows={5}
            required
            maxLength={1000}
            onInput={(event) =>
              event.currentTarget.setCustomValidity(
                event.currentTarget.value.trim() ? '' : 'Enter a message.',
              )
            }
            placeholder="Describe your workflow, tools and what you’d like to improve."
          />
        </label>
        <p className="wide">
          Leave out confidential information and customer records.{' '}
          <Link to="/privacy">Privacy notice</Link>
        </p>
        <div className="wide">
          <button type="submit" disabled={!ready || status === 'pending'}>
            {preview
              ? 'Continue to WhatsApp'
              : status === 'pending'
                ? 'Sending…'
                : 'Send enquiry'}{' '}
            <ArrowUpRight size={18} aria-hidden />
          </button>
          {preview && <p>Review your message in WhatsApp before sending.</p>}
          <p role="status">
            {status === 'sent'
              ? 'Thank you. We received your enquiry.'
              : status === 'failed'
                ? 'We couldn’t confirm delivery. Try again or contact us by email or WhatsApp.'
                : ''}
          </p>
        </div>
      </form>
    </main>
  );
}
