import { useState, useSyncExternalStore } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, ChevronDown } from 'lucide-react';
import { services } from '../content/services';

const phoneLayout = window.matchMedia('(max-width: 800px)');

function subscribeLayout(update: () => void) {
  phoneLayout.addEventListener('change', update);
  return () => phoneLayout.removeEventListener('change', update);
}

export default function ServiceGuide({ full = false }: { full?: boolean }) {
  const { hash } = useLocation();
  const mobile = useSyncExternalStore(
    subscribeLayout,
    () => phoneLayout.matches,
  );
  const [selected, setSelected] = useState(-1);
  const selection = full
    ? services.findIndex((item) => '#' + item.id === hash)
    : selected;
  const current = mobile ? selection : Math.max(0, selection);
  return (
    <section className="guide bp-wrap" id="services" tabIndex={-1}>
      <div className="guide-heading">
        <h2>{full ? 'Explore our services' : 'AI services'}</h2>
        <Link to={full ? '/contact' : '/services'}>
          {full ? 'Discuss a project' : 'All services'}{' '}
          <ArrowUpRight size={18} />
        </Link>
      </div>
      <div className="guide-body">
        {services.map(
          ({ id, title, group, copy, steps, icon: Icon, check }, index) => {
            const active = index === current;
            const label = (
              <>
                <span>0{index + 1}</span>
                {title}
                {mobile ? (
                  <ChevronDown size={19} aria-hidden />
                ) : (
                  <ArrowRight size={19} aria-hidden />
                )}
              </>
            );
            return (
              <div key={id} className="guide-item">
                {full ? (
                  <Link
                    data-service={id}
                    to={
                      mobile && active
                        ? '/services#services'
                        : '/services#' + id
                    }
                    aria-expanded={mobile ? active : undefined}
                    className="guide-option"
                    aria-current={active ? 'location' : undefined}
                  >
                    {label}
                  </Link>
                ) : (
                  <button
                    type="button"
                    className="guide-option"
                    aria-pressed={mobile ? undefined : active}
                    aria-expanded={mobile ? active : undefined}
                    onClick={(event) => {
                      setSelected(mobile && active ? -1 : index);
                      const target = event.currentTarget;
                      if (mobile && !active)
                        requestAnimationFrame(() =>
                          target.scrollIntoView({
                            block: 'start',
                            behavior: 'instant',
                          }),
                        );
                    }}
                  >
                    {label}
                  </button>
                )}
                {active && (
                  <div className="guide-detail" aria-live="polite">
                    <div className="guide-label">
                      <Icon size={24} strokeWidth={1.5} aria-hidden />
                      {group}
                    </div>
                    <h3>{title}</h3>
                    <p>{copy}</p>
                    <ol aria-label="Example workflow">
                      {steps.map((step) => (
                        <li key={step}>{step}</li>
                      ))}
                    </ol>
                    {full && (
                      <p className="guide-check">
                        <strong>What to measure</strong>
                        {check}
                      </p>
                    )}
                    <Link to={full ? '/contact' : '/services#' + id}>
                      {full ? 'Talk to our team' : 'Explore this service'}{' '}
                      <ArrowUpRight size={18} />
                    </Link>
                  </div>
                )}
              </div>
            );
          },
        )}
      </div>
    </section>
  );
}

export function Services() {
  return (
    <main className="service-page">
      <header className="service-cover">
        <div className="bp-wrap">
          <p className="eyeline">Our expertise</p>
          <h1>
            Enterprise AI
            <br />
            <em>services.</em>
          </h1>
          <p>
            We build AI agents for customer conversations, document review and
            internal support. We test them against the work your team does
            today.
          </p>
        </div>
      </header>
      <ServiceGuide full />
    </main>
  );
}
