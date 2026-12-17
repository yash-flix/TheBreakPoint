import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, FileText, GitBranch, Mail, MessagesSquare, ScanText, ShieldCheck, TicketCheck, AudioLines, Headphones, Workflow } from 'lucide-react';

const email = 'thebreakpoint.inc@gmail.com';
const mail = `mailto:${email}`;
const services = [
  { id: 'whatsapp', icon: MessagesSquare, group: 'Customer operations', title: 'Enterprise WhatsApp agents', copy: 'Qualify inbound enquiries, collect booking details, or guide partner onboarding. Hand the thread to a person with the information already gathered.', check: 'Track qualified enquiries and whether staff receive enough context to take over.' },
  { id: 'sales-voice', icon: AudioLines, group: 'Sales', title: 'AI sales calling agents', copy: 'Answer inbound sales calls or make requested callbacks. Capture the caller’s needs, record the outcome in your CRM, and pass uncertain cases to a person.', check: 'Track whether qualified callers reach the right team. Keep cold calls outside the pilot.' },
  { id: 'contact-center', icon: Headphones, group: 'Customer operations', title: 'Contact-center copilots and QA', copy: 'Give support staff relevant guidance and a draft call summary. Flag conversations for review, with the source transcript available to the reviewer.', check: 'Compare after-call work and check whether summaries omit promises or next steps.' },
  { id: 'omnichannel', icon: Workflow, group: 'Customer operations', title: 'Multichannel customer service', copy: 'Help customers check an order, reschedule, or open a case across phone, chat, and WhatsApp. Preserve context when the conversation changes channels.', check: 'Test whether customers finish the task and whether exceptions reach the right queue.' },
  { id: 'it-service', icon: TicketCheck, group: 'Shared services', title: 'IT and shared-services automation', copy: 'Collect missing details, classify new tickets, and route them in your existing system. Draft responses for review when a request needs judgment or approval.', check: 'Compare first-pass routing and count tickets sent back for more information.' },
  { id: 'document-intake', icon: ScanText, group: 'Document operations', title: 'Document intake and review', copy: 'Extract fields from PDFs and email attachments, compare them against existing records, and flag discrepancies for a reviewer.', check: 'Measure field-level accuracy, including scans and unusual layouts, before expanding automation.' },
  { id: 'knowledge', icon: FileText, group: 'Internal knowledge', title: 'Enterprise knowledge assistants', copy: 'Answer questions from approved policies and manuals, cite sources, and respect document permissions. Say when the available sources do not support an answer.', check: 'Check citations, refused answers, and whether users are kept out of documents they cannot access.' },
  { id: 'evaluation', icon: ShieldCheck, group: 'Quality assurance', title: 'AI evaluation and production readiness', copy: 'Test an existing assistant on realistic and difficult cases. Establish a baseline for wrong answers, failed actions, cost, and latency before a larger rollout.', check: 'Save a repeatable set of tests and define when to expand, pause, or stop the rollout.' },
];

function Main({ tag, title, intro, children }: { tag: string; title: string; intro?: string; children?: ReactNode }) {
  return <main className="bp-wrap bp-page"><div className="bp-page-head"><p className="bp-kicker">{tag}</p><h1>{title}</h1>{intro && <p className="bp-lede">{intro}</p>}</div>{children}</main>;
}
const arrow = <ArrowUpRight size={16} aria-hidden="true" />;

export function Services() {
  return <Main tag="Services" title="Choose the work you want to improve." intro="Start with a task your team knows well. We can help you design a focused pilot, connect it to the tools you already use, and decide what to measure before expanding.">
    <div className="bp-service-grid">{services.map(({ id, icon: Icon, group, title, copy, check }) => <section className="bp-service-card" id={id} key={id} tabIndex={-1}>
      <div className="bp-card-top"><Icon size={22} strokeWidth={1.45} aria-hidden="true" /><span className="bp-kicker">{group}</span></div><h2>{title}</h2><p>{copy}</p><p className="bp-service-check"><strong>What to measure</strong>{check}</p>
    </section>)}</div>
    <div className="bp-inline-cta"><h2>Not sure where to start? Tell us about one workflow.</h2><Link className="bp-button" to="/contact">Get in touch {arrow}</Link></div>
  </Main>;
}
export function Work() {
  return <Main tag="Work / Public project" title="Selected engineering work." intro="Explore a public codebase and the decisions behind the way it handles documents and questions.">
    <section className="bp-feature"><div><p className="bp-kicker">Document retrieval</p><h2>DocMind</h2><p>A multi-document assistant that searches uploaded PDFs and answers questions with sources. Its retrieval pipeline rewrites questions, searches the index, and reranks the results before the model drafts an answer.</p><a className="bp-button bp-button-outline" href="https://github.com/yash-flix/DocMind">View the repository {arrow}</a></div><div className="bp-flow"><GitBranch size={24} strokeWidth={1.4} aria-hidden="true" /><ol aria-label="DocMind pipeline"><li>Index PDFs</li><li>Retrieve and rerank</li><li>Answer with sources</li></ol></div></section>
  </Main>;
}
export function About() {
  const approach = [['Define a useful pilot', 'Pick one workflow, write down how it works today, and agree on the decisions the system can make and the ones people keep.'], ['Build inside the workflow', 'Connect the systems and data people already use. Design the fallback and the handoff alongside the main flow.'], ['Evaluate before expanding', 'Review routine and difficult cases. Track failures, response time, and cost so the next decision rests on evidence.']];
  return <Main tag="About" title="An applied AI studio for work that has to hold up in practice." intro="TheBreakPoint designs, builds, and evaluates AI systems for enterprise workflows, from customer conversations to internal knowledge and operations.">
    <section className="bp-method"><h2>How we work</h2><ol>{approach.map(([title, p], i) => <li key={title}><span className="bp-kicker">0{i + 1}</span><div><h3>{title}</h3><p>{p}</p></div></li>)}</ol></section>
  </Main>;
}
export function Contact() {
  return <Main tag="Contact" title="Tell us about one workflow." intro="A short email about the process is enough to start. You don’t need to have an AI solution picked out.">
    <div className="bp-contact-grid"><section className="bp-panel"><h2>What to include</h2><ol className="bp-contact-list"><li>What is your team doing manually today?</li><li>Which tools are involved?</li><li>What would a better result look like?</li></ol><p>Please don’t include confidential information, passwords, or customer records. <Link className="bp-text-link" to="/privacy">Read the privacy notice</Link>.</p></section><section className="bp-panel"><p className="bp-kicker">Direct email</p><h2>Start a conversation</h2><a className="bp-text-link bp-email" href={mail}>{email}</a><a className="bp-button" href={`${mail}?subject=Workflow%20enquiry`}><Mail size={17} aria-hidden="true" /> Open email app</a></section></div>
  </Main>;
}
export function Careers() {
  return <Main tag="Careers" title="Careers at TheBreakPoint." intro="We’re interested in people who like understanding how work gets done and testing what they ship."><div className="bp-prose"><h2>No open roles listed.</h2><p>When a role opens, we’ll list it here.</p></div></Main>;
}
export function Privacy() {
  return <Main tag="Policy / Draft for review" title="Privacy notice." intro="This draft needs review and approval before publication."><div className="bp-prose"><h2>Contacting us</h2><p>The contact link opens your email app. If you send a message, it includes your email address and any information you choose to share. Keep your initial message to a high-level description and leave out credentials, confidential documents, and personal information about others.</p><h2>Questions</h2><p>For privacy enquiries, email <a href={mail}>{email}</a>.</p></div></Main>;
}
export function Terms() {
  return <Main tag="Policy / Draft for review" title="Website terms." intro="This draft needs review and approval before publication."><div className="bp-prose"><h2>About this website</h2><p>Service descriptions and articles provide general information. Any engagement requires a separate agreement about its scope and terms.</p><h2>External links</h2><p>Some pages link to independent websites. Check their terms and privacy information before using them.</p><h2>Questions</h2><p>Email <a href={mail}>{email}</a> with questions about this website.</p></div></Main>;
}
export function NotFound() {
  return <Main tag="404 / Page not found" title="This page isn’t here." intro="The address may have changed. Head back home, or browse our services."><div className="bp-actions"><Link to="/" className="bp-button">Back to home {arrow}</Link><Link to="/services" className="bp-button bp-button-outline">Browse services</Link></div></Main>;
}
