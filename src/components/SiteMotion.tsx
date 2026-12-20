import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import './SiteMotion.css';

const clusters = [
  '.guide-heading', '.guide-body', '#how-we-work > div',
  '.stories article', '.bp-method > ol > li', '.bp-prose > section',
  '.enquiry form', '.footer-columns', '.observatory-art',
];

export function SiteMotion() {
  const { pathname } = useLocation();
  const article = /^\/blog\/[^/]+\/?$/.test(pathname);
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const content = document.querySelector('.bp-site.studio');
    if (!content || query.matches || !('IntersectionObserver' in window)) return;
    const nodes = Array.from(content.querySelectorAll<HTMLElement>(clusters.join(',')));
    const revealed = new Set<HTMLElement>();
    const observer = new IntersectionObserver((records) => {
      const entering = records.filter((record) => record.isIntersecting);
      entering.forEach(({ target }, i) => {
        const element = target as HTMLElement;
        observer.unobserve(element);
        if (query.matches || element.matches(':focus-within')) return;
        revealed.add(element);
        element.style.setProperty('--bp-reveal-delay', `${Math.min(i, 3) * 44}ms`);
        element.classList.add('bp-scroll-reveal');
      });
    }, { rootMargin: '0px 0px 24px 0px', threshold: 0 });
    const frame = window.requestAnimationFrame(() => {
      for (const node of nodes) {
        if (node.getBoundingClientRect().top >= window.innerHeight) observer.observe(node);
      }
    });
    return () => {
      window.cancelAnimationFrame(frame);
      observer.disconnect();
      for (const node of revealed) {
        node.classList.remove('bp-scroll-reveal');
        elementCleanup(node);
      }
    };
  }, [pathname]);
  return article ? <span className="bp-reading-progress" aria-hidden="true" /> : null;
}

function elementCleanup(node: HTMLElement) {
  node.style.removeProperty('--bp-reveal-delay');
}
