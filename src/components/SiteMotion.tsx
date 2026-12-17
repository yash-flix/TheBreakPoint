import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import './SiteMotion.css';

const clusters = [
  '.bp-home__section-header', '.bp-home__highlights > li',
  '.bp-home__split > header', '.bp-home__steps > li',
  '.bp-home__faq details', '.bp-home__contact',
  '.bp-service-card', '.bp-feature', '.bp-method > ol > li',
  '.bp-contact-grid > .bp-panel', '.bp-journal-card',
  '.bp-prose > section',
];

export function SiteMotion() {
  const { pathname } = useLocation();
  const article = /^\/blog\/[^/]+\/?$/.test(pathname);
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const content = document.getElementById('page-content');
    if (!content || query.matches || !('IntersectionObserver' in window)) return;
    const nodes = Array.from(content.querySelectorAll<HTMLElement>(clusters.join(',')));
    const revealed = new Set<HTMLElement>();
    const observer = new IntersectionObserver((records) => {
      const entering = records.filter((record) => record.isIntersecting);
      entering.forEach(({ target }, i) => {
        const element = target as HTMLElement;
        observer.unobserve(element);
        if (query.matches) return;
        revealed.add(element);
        element.style.setProperty('--bp-reveal-delay', `${Math.min(i, 3) * 44}ms`);
        element.classList.add('bp-scroll-reveal');
      });
    }, { rootMargin: '0px 0px 16px 0px', threshold: 0.06 });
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
