import ProjectEnquiry from '../components/ProjectEnquiry';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';



const email = 'thebreakpoint.inc@gmail.com';
const mail = `mailto:${email}`;


function Main({ tag, title, intro, children }: { tag: string; title: string; intro?: string; children?: ReactNode }) {
  return <main className="bp-wrap bp-page"><div className="bp-page-head"><p className="bp-kicker">{tag}</p><h1>{title}</h1>{intro && <p className="bp-lede">{intro}</p>}</div>{children}</main>;
}
const arrow = <ArrowUpRight size={16} aria-hidden="true" />;

export function About() {
  const approach = [['Define a useful pilot', 'Pick one workflow, write down how it works today, and agree on the decisions the system can make and the ones people keep.'], ['Build inside the workflow', 'Connect the systems and data people already use. Design the fallback and the handoff alongside the main flow.'], ['Evaluate before expanding', 'Review routine and difficult cases. Track failures, response time, and cost so the next decision rests on evidence.']];
  return <Main tag="About" title="An applied AI studio for work that has to hold up in practice." intro="TheBreakPoint designs, builds, and evaluates AI systems for enterprise workflows, from customer conversations to internal knowledge and operations.">
    <section className="bp-method"><h2>How we work</h2><ol>{approach.map(([title, p], i) => <li key={title}><span className="bp-kicker">0{i + 1}</span><div><h3>{title}</h3><p>{p}</p></div></li>)}</ol></section>
  </Main>;
}
export function Contact({ preview }: { preview: boolean }) {
  return <ProjectEnquiry preview={preview} email={email} />;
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
