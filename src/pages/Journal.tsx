import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { NotFound } from './StudioPages';

const posts = [
  {
    slug: 'before-you-build-whatsapp',
    topic: 'Messaging',
    title: 'Before you build a custom WhatsApp agent',
    summary:
      'Test what the platform already covers before you commit to custom integrations.',
    art: 'pigeon',
    source: [
      'Meta Business Agent announcement',
      'https://about.fb.com/news/2026/06/meta-business-agent/',
    ],
    sections: [
      [
        'Check what’s already available',
        'Meta describes native tools for answering business questions, qualifying enquiries, booking appointments, and letting a person step in. Test those capabilities on the workflow you actually operate, using the languages, questions, and exceptions your team sees. Check availability and supported integrations for your own setup.',
      ],
      [
        'Define the gap',
        'Consider custom work when an action must follow rules the standard setup cannot satisfy. Write down which system is authoritative for account data and availability, which fields the agent may read or change, and who handles exceptions. Give customers a clear route to a person from the start.',
      ],
      [
        'Compare one workflow before committing',
        'Pick one inbound queue. Test your current process and the native option on the same cases. Track time to a useful response, whether the agent took the right action, and what information arrives at handoff. Custom work is worth considering when the test exposes a specific, repeated gap.',
      ],
    ],
  },
  {
    slug: 'first-ai-sales-call',
    topic: 'Voice',
    title: 'The first AI sales call I’d automate',
    summary:
      'Start with a callback the buyer asked for, with a clear route to a salesperson.',
    art: 'phone',
    source: [
      'ElevenLabs on AI lead qualification',
      'https://elevenlabs.io/blog/ai-lead-qualification',
    ],
    sections: [
      [
        'Start with a requested callback',
        'Have the agent confirm what the person asked about, ask only what a salesperson needs to route the opportunity, and record the next step. ElevenLabs’ lead-qualification guide describes that discovery-and-routing pattern.',
      ],
      [
        'Keep the agent out of negotiations',
        'Define which questions it may answer from approved information. Transfer pricing exceptions, sensitive requests, and ambiguous answers. Tell the salesperson what the buyer asked for and what’s already confirmed. Check consent, disclosure, and recording rules before making or recording calls.',
      ],
      [
        'Count the conversations that move forward',
        'Track qualified callers reaching a rep, attended meetings, and whether reps have to repeat questions. Review failed transfers as well as completed calls. Compare human and automated qualification against the same baseline before expanding.',
      ],
    ],
  },
  {
    slug: 'cut-after-call-work',
    topic: 'Contact centers',
    title: 'Cut the work after the call',
    summary: 'Test draft notes before changing the live conversation.',
    art: 'notes',
    source: [
      'Google Cloud case study on Definity',
      'https://cloud.google.com/customers/definity',
    ],
    sections: [
      [
        'Begin with wrap-up',
        'Start by drafting a summary, an outcome code, and the next step for a rep to review. Google Cloud’s Definity case study describes using generative AI to reduce manual note-taking. Measure time spent on the notes separately from time spent on the call.',
      ],
      [
        'Make the important details reviewable',
        'Show the transcript excerpt next to a promise, deadline, or change of status. Leave a field blank if the source is unclear. Let reps fix drafts in place and use those corrections to find repeated omissions before allowing automatic updates to records.',
      ],
      [
        'Measure time spent correcting the draft',
        'Compare review and editing time with the old wrap-up process. Check missing commitments, incorrect codes, and whether the next rep can use the record. Sample difficult calls separately, especially transfers, overlapping speakers, and customers who change their minds.',
      ],
    ],
  },
  {
    slug: 'requested-is-not-confirmed',
    topic: 'Booking',
    title: 'A requested appointment isn’t a confirmed booking',
    summary:
      'Keep requests, holds, and confirmed appointments distinct in the system and in the message.',
    art: 'clock',
    source: [
      'Maruti Suzuki ARENA booking terms',
      'https://www.marutisuzuki.com/arena/terms-of-use',
    ],
    sections: [
      [
        'Make each state visible',
        'A preferred slot is a request. A temporary hold can expire. A confirmed appointment belongs in the scheduling system with a reference and the right location. Use distinct language so a customer doesn’t travel for a slot that staff still need to approve. Read the actual booking rules before automating, as the Maruti Suzuki ARENA terms illustrate.',
      ],
      [
        'Watch for inconsistent availability',
        'Use the scheduling system as the source of truth. If it times out or returns an uncertain result, say the request is pending and send it to staff. Prevent repeated replies or retries from creating a second booking.',
      ],
      [
        'Check the full journey',
        'Test two people requesting the same slot, a late confirmation, and a customer changing locations. Compare confirmed appointments and attendance with the old process, and look for cases in which customers received contradictory messages.',
      ],
    ],
  },
  {
    slug: 'ai-pilot-rollout-readiness',
    topic: 'Evaluation',
    title: 'Is your AI pilot ready to roll out?',
    summary:
      'Decide what failure you can tolerate, how you’ll detect it, and who can stop the rollout.',
    art: 'balloon',
    source: [
      'McKinsey’s 2026 State of AI survey',
      'https://www.mckinsey.com/capabilities/quantumblack/our-insights/the-state-of-ai',
    ],
    sections: [
      [
        'Use a baseline your team recognizes',
        'Compare the pilot with how the same queue is handled now. Industry adoption can provide context, but your own review time, exception handling, and cost per completed task are more useful when deciding whether to expand.',
      ],
      [
        'Require evidence on the difficult cases',
        'Save repeatable tests for incomplete inputs, unavailable tools, permission limits, ambiguous requests, and cases that need a person. Check what the system said and what it actually did. Agree on failures that should block rollout so a good average can’t hide a serious problem.',
      ],
      [
        'Plan the next decision',
        'Expand one team or queue at a time. Name who can pause the rollout and what they should watch. Keep a manual fallback and rerun the same tests after major changes to tools, prompts, models, or data.',
      ],
    ],
  },
];

export function StoryList({ compact = false }: { compact?: boolean }) {
  return (
    <div className={compact ? 'stories short' : 'stories'}>
      {posts.slice(0, compact ? 3 : posts.length).map((post, i) => (
        <article key={post.slug}>
          <Link to={'/blog/' + post.slug}>
            <div aria-hidden className={'print ' + post.art} />
            <div>
              <p className="eyeline">
                {!compact && !i && 'Featured · '}
                {post.topic}
              </p>
              <h2>{post.title}</h2>
              {!compact && <p>{post.summary}</p>}
              <span>
                Read article <ArrowUpRight size={18} />
              </span>
            </div>
          </Link>
        </article>
      ))}
    </div>
  );
}

export function Blog() {
  return (
    <main className="journal bp-wrap">
      <header>
        <p className="eyeline">TheBreakPoint blog</p>
        <h1>
          Field <em>notes.</em>
        </h1>
        <p>
          Practical guides to building, testing and running AI systems in your
          business.
        </p>
      </header>
      <StoryList />
    </main>
  );
}
export function Article() {
  const { slug } = useParams();
  const post = posts.find((p) => p.slug === slug);
  useEffect(() => {
    document.title = `${post?.title || 'Page not found'} | TheBreakPoint`;
  }, [post]);
  if (!post) return <NotFound />;
  return (
    <main className="reading bp-wrap">
      <Link to="/blog" className="bp-text-link bp-back">
        ← All articles
      </Link>
      <article>
        <header>
          <div>
            <p className="eyeline">{post.topic}</p>
            <h1>{post.title}</h1>
            <p>{post.summary}</p>
          </div>
          <div className={'print ' + post.art} aria-hidden />
        </header>
        <div className="bp-prose">
          {post.sections.map(([heading, copy]) => (
            <section key={heading}>
              <h2>{heading}</h2>
              <p>{copy}</p>
            </section>
          ))}
          <p className="bp-article-source">
            Further reading{' '}
            <a href={post.source[1]}>
              {post.source[0]}{' '}
              <ArrowUpRight size={14} className="inline" aria-hidden="true" />
            </a>
          </p>
        </div>
      </article>
    </main>
  );
}
