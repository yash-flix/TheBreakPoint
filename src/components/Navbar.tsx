import { useEffect, useRef, useState } from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import logo from '../assets/logo.png';

const links = [
  ['/', 'Home'],
  ['/services', 'Services'],
  ['/about', 'About'],
  ['/blog', 'Blog'],
  ['/contact', 'Contact'],
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLButtonElement>(null);
  const { key } = useLocation();
  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && open) {
        setOpen(false);
        menu.current?.focus();
      }
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [open]);
  return (
    <header className="bp-header">
      <div className="bp-wrap bp-header-inner">
        <Link to="/" className="bp-brand" onClick={() => setOpen(false)}>
          <span className="brand-symbol">
            <img src={logo} alt="" width="32" height="32" />
          </span>
          TheBreakPoint
        </Link>
        <button
          type="button"
          className="bp-menu-button"
          ref={menu}
          aria-expanded={open}
          aria-controls="bp-primary-nav"
          aria-label={open ? 'Close menu' : 'Open menu'}
          onClick={() => setOpen(!open)}
        >
          {open ? (
            <X size={20} aria-hidden="true" />
          ) : (
            <Menu size={20} aria-hidden="true" />
          )}
        </button>
        <nav
          key={key}
          id="bp-primary-nav"
          aria-label="Main navigation"
          data-open={open}
        >
          {links.map(([path, text]) => (
            <NavLink
              key={path}
              to={path}
              end={path === '/'}
              onClick={() => setOpen(false)}
            >
              {text}
            </NavLink>
          ))}
        </nav>
        <Link className="bp-button bp-desktop-cta" to="/contact">
          Start a project <ArrowUpRight size={16} aria-hidden="true" />
        </Link>
      </div>
    </header>
  );
}
