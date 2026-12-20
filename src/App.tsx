import { useEffect, useRef } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigationType } from 'react-router-dom';
import Navbar from './components/Navbar';
import SzaChat from './components/SzaChat';
import Footer from './components/Footer';
import Home from './pages/Home';
import Admin from './pages/Admin';
import { About, Careers, Contact, NotFound, Privacy, Terms } from './pages/StudioPages';
import { Article, Blog } from './pages/Journal';
import './App.css';
import './pages/Home.css';
import './PagePolish.css';
import { Services } from './components/ServiceGuide';
import '@fontsource-variable/instrument-sans';
import '@fontsource-variable/newsreader';
import '@fontsource-variable/newsreader/wght-italic.css';
import '@fontsource/maple-mono/latin-400.css';
import './Studio.css';
import { SiteMotion } from './components/SiteMotion';

const titles: Record<string, string> = { '/services': 'Services', '/about': 'About', '/contact': 'Contact', '/blog': 'Blog', '/careers': 'Careers', '/privacy': 'Privacy', '/terms': 'Terms', '/admin': 'Admin' };
const privatePreview = import.meta.env.DEV || import.meta.env.VITE_PRIVATE_PREVIEW === 'true';

function Site() {
  const { pathname, hash, key } = useLocation();
  const navigationType = useNavigationType();
  const lastPathname = useRef<string | null>(null);
  useEffect(() => {
    const samePage = lastPathname.current === pathname;
    lastPathname.current = pathname;
    if (!pathname.startsWith('/blog/')) {
      const title = titles[pathname];
      document.title = pathname === '/' ? 'TheBreakPoint | Applied AI Studio' : `${title || 'Page not found'} | TheBreakPoint`;
    }
    if (hash) {
      const target = Array.from(document.querySelectorAll<HTMLElement>('[id], [data-service]')).find((node) => `#${encodeURIComponent(node.dataset.service ?? node.id)}` === hash);
      if (target) {
        const smooth = samePage && navigationType === 'PUSH' && target.id !== 'page-content' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const panel = target.closest('.guide-body');
        const anchor = panel && window.matchMedia('(min-width: 801px)').matches ? panel : target;
        anchor.scrollIntoView({ behavior: smooth ? 'smooth' : 'instant' });
        target.focus({ preventScroll: true });
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
    document.getElementById('page-content')?.focus({ preventScroll: true });
  }, [pathname, hash, key, navigationType]);
  return <div className={pathname === "/admin" ? "bp-site" : "bp-site studio"}>
    <SiteMotion />
    <a className="bp-skip" href="#page-content">Skip to content</a>
    <Navbar />
    <div id="page-content" className="bp-content" tabIndex={-1}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/work/*" element={<Navigate to="/services" replace />} />
        <Route path="/services" element={<Services />} />
        <Route path="/products/*" element={<Navigate to="/services" replace />} />
        <Route path="/about" element={<About />} />
        <Route path="/contact" element={<Contact preview={privatePreview} />} />
        <Route path="/blog" element={<Blog />} />
        <Route path="/blog/:slug" element={<Article />} />
        <Route path="/careers" element={<Careers />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/terms" element={<Terms />} />
        <Route path="/admin" element={privatePreview ? <NotFound /> : <Admin />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </div>
    <Footer />
    {!/^\/admin(?:\/|$)/i.test(pathname) && <SzaChat key={pathname} preview={privatePreview} />}
  </div>;
}
export default function App() { return <BrowserRouter><Site /></BrowserRouter>; }
