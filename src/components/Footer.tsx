import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';

export default function Footer() {
  return <footer className="bp-footer">
    <div className="bp-wrap">
      <div className="bp-footer-top"><div><p className="bp-kicker">Start here</p><h2>Have a workflow in mind?</h2></div><Link to="/contact" className="bp-button">Discuss a workflow <ArrowUpRight size={17} aria-hidden="true" /></Link></div>
      <div className="bp-footer-bottom"><Link to="/" className="bp-brand">TheBreakPoint</Link><nav aria-label="Footer navigation"><Link to="/careers">Careers</Link><Link to="/privacy">Privacy</Link><Link to="/terms">Terms</Link></nav><a href="mailto:thebreakpoint.inc@gmail.com">thebreakpoint.inc@gmail.com</a></div>
    </div>
  </footer>;
}
