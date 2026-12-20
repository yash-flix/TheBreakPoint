import { Link } from 'react-router-dom';
import { ArrowUp, ArrowUpRight } from 'lucide-react';
import logo from '../assets/logo.png';
import landscape from '../assets/observatory.webp';
import './Footer.css';

export default function Footer() {
  return (
    <footer className="observatory">
      <div className="bp-wrap">
        <div className="footer-columns">
          <div>
            <Link
              className="footer-name"
              to="/"
              aria-label="TheBreakPoint home"
            >
              <span>
                <img src={logo} alt="" />
              </span>
            </Link>
            <p>AI engineering for enterprise operations.</p>
            <Link className="footer-enquiry" to="/contact">
              Start a conversation <ArrowUpRight size={18} aria-hidden />
            </Link>
          </div>
          <nav aria-label="Studio">
            <h2>Studio</h2>
            <Link to="/services">Services</Link>
            <Link to="/about">About</Link>
            <Link to="/careers">Careers</Link>
          </nav>
          <nav aria-label="Resources">
            <h2>Resources</h2>
            <Link to="/blog">Insights</Link>
            <Link to="/#how-we-work">Our approach</Link>
            <Link to="/privacy">Privacy</Link>
            <Link to="/terms">Terms</Link>
          </nav>
          <nav aria-label="Get in touch">
            <h2>Get in touch</h2>
            <Link to="/contact">Contact</Link>
            <a href="mailto:thebreakpoint.inc@gmail.com">
              thebreakpoint.inc@gmail.com
            </a>
          </nav>
        </div>
        <div className="footer-meta">
          <span>© {new Date().getFullYear()}</span>
          <a href="#page-content">
            Back to top <ArrowUp size={15} aria-hidden />
          </a>
        </div>
      </div>
      <img
        className="observatory-art"
        src={landscape}
        width="2172"
        height="724"
        loading="lazy"
        alt=""
      />
    </footer>
  );
}
