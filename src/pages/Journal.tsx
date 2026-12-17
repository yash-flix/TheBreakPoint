import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { NotFound } from './StudioPages';

const posts = [
  { slug: 'before-you-build-whatsapp', topic: 'Messaging', title: 'Before you build a custom WhatsApp agent', summary: 'Test what the platform already covers before you commit to custom integrations.', path: 'M22 24h55v34H49L35 69V58H22zM39 35h23M39 46h18M65 67h16v10H65z', source: ['Meta Business Agent announcement', 'https://about.fb.com/news/2026/06/meta-business-agent/'], sections: [
    ['Check what’s already available', 'Meta describes native tools for answering business questions, qualifying enquiries, booking appointments, and letting a person step in. Test those capabilities on the workflow you actually operate, using the languages, questions, and exceptions your team sees. Check availability and supported integrations for your own setup.'],
    ['Define the gap', 'Consider custom work when an action must follow rules the standard setup cannot satisfy. Write down which system is authoritative for account data and availability, which fields the agent may read or change, and who handles exceptions. Give customers a clear route to a person from the start.'],
    ['Compare one workflow before committing', 'Pick one inbound queue. Test your current process and the native option on the same cases. Track time to a useful response, whether the agent took the right action, and what information arrives at handoff. Custom work is worth considering when the test exposes a specific, repeated gap.'],
  ] },
  { slug: 'first-ai-sales-call', topic: 'Voice', title: 'The first AI sales call I’d automate', summary: 'Start with a callback the buyer asked for, with a clear route to a salesperson.', path: 'M16 50h11l6-13 12 33 10-45 10 35 7-10h12M22 76h56', source: ['ElevenLabs on AI lead qualification', 'https://elevenlabs.io/blog/ai-lead-qualification'], sections: [
    ['Start with a requested callback', 'Have the agent confirm what the person asked about, ask only what a salesperson needs to route the opportunity, and record the next step. ElevenLabs’ lead-qualification guide describes that discovery-and-routing pattern.'],
    ['Keep the agent out of negotiations', 'Define which questions it may answer from approved information. Transfer pricing exceptions, sensitive requests, and ambiguous answers. Tell the salesperson what the buyer asked for and what’s already confirmed. Check consent, disclosure, and recording rules before making or recording calls.'],
    ['Count the conversations that move forward', 'Track qualified callers reaching a rep, attended meetings, and whether reps have to repeat questions. Review failed transfers as well as completed calls. Compare human and automated qualification against the same baseline before expanding.'],
  ] },
  { slug: 'cut-after-call-work', topic: 'Contact centers', title: 'Cut the work after the call', summary: 'Test draft notes before changing the live conversation.', path: 'M29 20h37l9 9v51H29zM66 20v11h9M39 42h24M39 52h24M39 64l5 4 10-10', source: ['Google Cloud case study on Definity', 'https://cloud.google.com/customers/definity'], sections: [
    ['Begin with wrap-up', 'Start by drafting a summary, an outcome code, and the next step for a rep to review. Google Cloud’s Definity case study describes using generative AI to reduce manual note-taking. Measure time spent on the notes separately from time spent on the call.'],
    ['Make the important details reviewable', 'Show the transcript excerpt next to a promise, deadline, or change of status. Leave a field blank if the source is unclear. Let reps fix drafts in place and use those corrections to find repeated omissions before allowing automatic updates to records.'],
    ['Measure time spent correcting the draft', 'Compare review and editing time with the old wrap-up process. Check missing commitments, incorrect codes, and whether the next rep can use the record. Sample difficult calls separately, especially transfers, overlapping speakers, and customers who change their minds.'],
  ] },
  { slug: 'requested-is-not-confirmed', topic: 'Booking', title: 'A requested appointment isn’t a confirmed booking', summary: 'Keep requests, holds, and confirmed appointments distinct in the system and in the message.', path: 'M22 29h56v49H22zM22 40h56M36 22v14M64 22v14M34 59h13M54 58l6 6 10-12', source: ['Maruti Suzuki ARENA booking terms', 'https://www.marutisuzuki.com/arena/terms-of-use'], sections: [
    ['Make each state visible', 'A preferred slot is a request. A temporary hold can expire. A confirmed appointment belongs in the scheduling system with a reference and the right location. Use distinct language so a customer doesn’t travel for a slot that staff still need to approve. Read the actual booking rules before automating, as the Maruti Suzuki ARENA terms illustrate.'],
    ['Watch for inconsistent availability', 'Use the scheduling system as the source of truth. If it times out or returns an uncertain result, say the request is pending and send it to staff. Prevent repeated replies or retries from creating a second booking.'],
    ['Check the full journey', 'Test two people requesting the same slot, a late confirmation, and a customer changing locations. Compare confirmed appointments and attendance with the old process, and look for cases in which customers received contradictory messages.'],
  ] },
  { slug: 'ai-pilot-rollout-readiness', topic: 'Evaluation', title: 'Is your AI pilot ready to roll out?', summary: 'Decide what failure you can tolerate, how you’ll detect it, and who can stop the rollout.', path: 'M23 23v54h55M30 65l12-14 11 6 18-24M63 33h8v9M32 42h5M32 33h5', source: ['McKinsey’s 2026 State of AI survey', 'https://www.mckinsey.com/capabilities/quantumblack/our-insights/the-state-of-ai'], sections: [
    ['Use a baseline your team recognizes', 'Compare the pilot with how the same queue is handled now. Industry adoption can provide context, but your own review time, exception handling, and cost per completed task are more useful when deciding whether to expand.'],
    ['Require evidence on the difficult cases', 'Save repeatable tests for incomplete inputs, unavailable tools, permission limits, ambiguous requests, and cases that need a person. Check what the system said and what it actually did. Agree on failures that should block rollout so a good average can’t hide a serious problem.'],
    ['Plan the next decision', 'Expand one team or queue at a time. Name who can pause the rollout and what they should watch. Keep a manual fallback and rerun the same tests after major changes to tools, prompts, models, or data.'],
  ] },
];

function Art({ path }: { path: string }) {
  return <div className="bp-journal-art" aria-hidden="true"><svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M13 20v-7h7m60 0h7v7m0 60v7h-7m-60 0h-7v-7" opacity=".38" /><path d={path} /></svg></div>;
}
export function Blog() {
  return <main className="bp-wrap bp-page"><div className="bp-page-head"><p className="bp-kicker">Blog / Field notes</p><h1>Practical notes on enterprise AI.</h1><p className="bp-lede">What to automate, where people should stay in control, and how to tell whether a pilot is working.</p></div><div className="bp-journal-grid">{posts.map((p) => <article key={p.slug} className="bp-journal-card"><Art path={p.path} /><div><p className="bp-kicker">{p.topic}</p><h2><Link to={`/blog/${p.slug}`}>{p.title}</Link></h2><p>{p.summary}</p></div></article>)}</div></main>;
}
export function Article() {
  const { slug } = useParams();
  const post = posts.find((p) => p.slug === slug);
  useEffect(() => { document.title = `${post?.title || 'Page not found'} | TheBreakPoint`; }, [post]);
  if (!post) return <NotFound />;
  return <main className="bp-wrap bp-page"><Link to="/blog" className="bp-text-link bp-back">← All articles</Link><article><header className="bp-page-head"><p className="bp-kicker">Field notes / {post.topic}</p><h1>{post.title}</h1><p className="bp-lede">{post.summary}</p></header><div className="bp-prose">{post.sections.map(([heading, copy]) => <section key={heading}><h2>{heading}</h2><p>{copy}</p></section>)}<p className="bp-article-source">Further reading: <a href={post.source[1]}>{post.source[0]} <ArrowUpRight size={14} className="inline" aria-hidden="true" /></a></p></div></article></main>;
}
