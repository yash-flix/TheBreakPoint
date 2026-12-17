import { ArrowDown, ArrowRight, ArrowUpRight, Check, ChevronDown } from 'lucide-react';
import { Link } from 'react-router-dom';
import './Home.css';
import BookingHandoff from '../components/BookingHandoff';

const highlights = [
    {
        id: 'whatsapp',
        title: 'Enterprise WhatsApp agents',
        text: 'Answer enquiries, qualify leads, and book appointments on WhatsApp. Hand the conversation to your team with the context they need.',
    },
    {
        id: 'sales-voice',
        title: 'Inbound calls and callbacks',
        text: 'Handle inbound sales calls and requested callbacks, capture useful details, and keep your CRM up to date.',
    },
    {
        id: 'contact-center',
        title: 'Contact-center copilot',
        text: 'Give agents summaries and suggested replies, and help quality teams review conversations consistently.',
    },
];

const approach = [
    {
        title: 'Find a useful first step',
        text: 'We map how the work gets done today, identify the systems it touches, and agree on what a better result should look like.',
    },
    {
        title: 'Build a focused pilot',
        text: 'Start with one queue, team, or process. Define what AI can do on its own and what should go to a person.',
    },
    {
        title: 'Test before expanding',
        text: 'Compare the pilot with the current process. Look at answer quality, failed actions, and the quality of handoffs before deciding what to scale.',
    },
];

const faq = [
    {
        question: 'Do we need to replace our CRM or help desk?',
        answer: 'Usually not. We start with the tools your team already uses and check what their APIs and permissions allow before we scope an integration.',
    },
    {
        question: 'When can a person take over?',
        answer: 'We agree on that before the pilot. Your team sets which actions require approval and what should happen when the system lacks enough information or permission to act.',
    },
    {
        question: 'How do you test a pilot?',
        answer: 'We use representative examples and agree in advance what success looks like. We check whether the AI answers correctly, completes the right actions, and hands off the requests it should not handle.',
    },
    {
        question: 'How do we get a quote?',
        answer: 'Tell us what your team does today, what tools are involved, and what you want to improve. We use that to scope a pilot and explain what affects the cost.',
    },
];

export default function Home() {
    return (
        <main className="bp-home" id="main-content">
            <section className="bp-home__hero bp-home__wrap" aria-labelledby="bp-home-title">
                <div className="bp-home__intro">
                    <p className="bp-home__eyebrow"><span /> Enterprise AI studio</p>
                    <h1 id="bp-home-title">AI that fits the way <span>your team works.</span></h1>
                    <p className="bp-home__lede">We build AI services that answer customer enquiries, help teams qualify leads, and take repetitive steps out of day-to-day operations. They’re designed around the systems your team already uses.</p>
                    <div className="bp-home__actions">
                        <Link className="bp-home__button" to="/contact">Discuss a workflow <ArrowUpRight size={17} aria-hidden="true" /></Link>
                        <Link className="bp-home__link" to="/#how-we-work">How we work <ArrowDown size={15} aria-hidden="true" /></Link>
                    </div>
                </div>
                <BookingHandoff />
            </section>

            <section className="bp-home__wrap bp-home__section" aria-labelledby="bp-highlights-title">
                <header className="bp-home__section-header">
                    <div>
                        <p className="bp-home__eyebrow"><span /> Capabilities</p>
                        <h2 id="bp-highlights-title">Where we can help.</h2>
                    </div>
                    <Link className="bp-home__link" to="/services">See all eight services <ArrowUpRight size={16} aria-hidden="true" /></Link>
                </header>
                <ul className="bp-home__highlights" role="list">
                    {highlights.map(({ id, title, text }) => (
                        <li key={id}>
                            <Link to={'/services#' + id} className="bp-home__capability">
                                <h3>{title}</h3>
                                <p>{text}</p>
                                <span className="bp-home__capability-arrow" aria-hidden="true"><ArrowUpRight size={18} strokeWidth={1.7} /></span>
                            </Link>
                        </li>
                    ))}
                </ul>
            </section>

            <section className="bp-home__wrap bp-home__section bp-home__split" id="how-we-work" tabIndex={-1} aria-labelledby="bp-approach-title">
                <header>
                    <p className="bp-home__eyebrow"><span /> How we work</p>
                    <h2 id="bp-approach-title">Start with one problem worth solving.</h2>
                    <p className="bp-home__section-lede">You don’t need company-wide AI to know whether it’s useful. Pick a real task and test it with the people who do the work.</p>
                </header>
                <ol className="bp-home__steps">
                    {approach.map(({ title, text }, index) => (
                        <li key={title}>
                            <span className="bp-home__index" aria-hidden="true">0{index + 1}</span>
                            <div>
                                <h3>{title}</h3>
                                <p>{text}</p>
                            </div>
                        </li>
                    ))}
                </ol>
            </section>

            <section className="bp-home__wrap bp-home__section bp-home__split bp-home__faq" aria-labelledby="bp-faq-title">
                <header>
                    <p className="bp-home__eyebrow"><span /> FAQ</p>
                    <h2 id="bp-faq-title">Good questions.</h2>
                </header>
                <div>
                    {faq.map(({ question, answer }) => (
                        <details key={question}>
                            <summary>{question}<ChevronDown size={18} aria-hidden="true" /></summary>
                            <p>{answer}</p>
                        </details>
                    ))}
                </div>
            </section>

            <section className="bp-home__wrap bp-home__section bp-home__contact" aria-labelledby="bp-contact-title">
                <div>
                    <p className="bp-home__eyebrow"><span /> Contact</p>
                    <h2 id="bp-contact-title">Tell us what your team is doing by hand today.</h2>
                    <p className="bp-home__section-lede"><Check size={17} aria-hidden="true" /> No technical brief needed. Just tell us where your team gets stuck.</p>
                </div>
                <Link className="bp-home__button" to="/contact">Start a conversation <ArrowRight size={17} aria-hidden="true" /></Link>
            </section>
        </main>
    );
}
