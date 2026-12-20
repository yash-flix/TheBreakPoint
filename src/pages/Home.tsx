import { ArrowDown, ArrowUpRight, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import ServiceGuide from '../components/ServiceGuide';
import { StoryList } from './Journal';
import EngineeringLoop from '../components/EngineeringLoop';

const faq = [
  {
    question: 'Do we need to replace our CRM or help desk?',
    answer:
      'Usually not. We start with the tools your team already uses and check what their APIs and permissions allow before we scope an integration.',
  },
  {
    question: 'When can a person take over?',
    answer:
      'We agree on that before the pilot. Your team sets which actions require approval and what should happen when the system lacks enough information or permission to act.',
  },
  {
    question: 'How do you test a pilot?',
    answer:
      'We use representative examples and agree in advance what success looks like. We check whether the AI answers correctly, completes the right actions, and hands off the requests it should not handle.',
  },
  {
    question: 'How do we get a quote?',
    answer:
      'Tell us what your team does today, what tools are involved, and what you want to improve. We use that to scope a pilot and explain what affects the cost.',
  },
];

export default function Home() {
  return (
    <main className="studio-home">
      <div className="cube-track">
        <section className="bp-wrap introduction">
          <div>
            <p className="eyeline">Enterprise AI studio</p>
            <h1>
              AI engineering
              <br />
              for enterprise
              <br />
              <em>operations.</em>
            </h1>
            <p className="intro-copy">
              We build AI agents and automation for customer support, document
              review and internal operations, integrated with the tools your
              teams already use.
            </p>
            <div className="intro-links">
              <Link className="bp-button" to="/contact">
                Start a conversation <ArrowUpRight size={18} />
              </Link>
              <Link to="/#services">
                Explore services <ArrowDown size={16} />
              </Link>
            </div>
          </div>
          <EngineeringLoop />
        </section>
      </div>
      <ServiceGuide />
      <section
        className="bp-wrap studio-section"
        id="how-we-work"
        tabIndex={-1}
      >
        <div>
          <p className="eyeline">Our approach</p>
          <h2>How we work</h2>
        </div>
        <div>
          <h3>Start with one workflow.</h3>
          <p>
            We map the steps your team takes today and agree on what to measure.
            We build a pilot in your existing tools, define when a person should
            step in and compare the results with your current process.
          </p>
          {faq.map(({ question, answer }) => (
            <details key={question}>
              <summary>
                {question}
                <Plus size={20} aria-hidden />
              </summary>
              <p className="studio-answer">{answer}</p>
            </details>
          ))}
        </div>
      </section>
      <section className="bp-wrap home-journal">
        <div className="guide-heading">
          <h2>From the studio</h2>
          <Link to="/blog">
            All insights <ArrowUpRight size={18} />
          </Link>
        </div>
        <StoryList compact />
      </section>
    </main>
  );
}
