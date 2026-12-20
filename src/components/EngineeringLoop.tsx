import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';

const stages = [
  ['Define', 'Map the workflow and its exceptions.'],
  ['Build', 'Connect the agent to existing tools.'],
  ['Evaluate', 'Test outcomes and refine the workflow.'],
  ['Deliver', 'A working system, ready for your team.'],
];

export default function EngineeringLoop() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [step, setStep] = useState(0);
  const [fallback, setFallback] = useState(false);
  const navigate = useRef<(index: number) => void>(() => {});
  const scene = useRef<ReturnType<
    typeof import('./loopScene').createLoop
  > | null>(null);
  const current = useRef(0);
  useEffect(() => {
    current.current = step;
    scene.current?.stage(step);
  }, [step]);

  useEffect(() => {
    const element = canvas.current!;
    const hero = element.closest<HTMLElement>('.introduction')!;
    const track = hero.parentElement!;
    const header = document.querySelector('.bp-header')!;
    let start = 0,
      range = 0;
    function update() {
      if (!range) return;
      const fraction = (window.scrollY - start) / range;
      setStep(Math.max(0, Math.min(3, Math.floor(fraction * 3.65 + 0.5))));
    }
    function measure() {
      const top = Math.min(
        header.clientHeight + 1,
        window.innerHeight - hero.offsetHeight,
      );
      hero.style.top = top + 'px';
      start = track.getBoundingClientRect().top + window.scrollY - top;
      range = track.offsetHeight - hero.offsetHeight;
      update();
    }
    navigate.current = (index) => {
      if (!range) setStep(index);
      else
        window.scrollTo({
          top: index === 0 && start < 5 ? 0 : start + (range * index) / 3.65,
          behavior: 'smooth',
        });
    };
    const observer = new ResizeObserver(measure);
    observer.observe(track);
    observer.observe(hero);
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', measure);
    measure();
    let disposed = false;
    import('./loopScene')
      .then(({ createLoop }) => {
        if (disposed) return;
        const context = element.getContext('webgl2', {
          alpha: true,
          antialias: true,
        });
        scene.current = createLoop(element, context);
        scene.current.stage(current.current);
      })
      .catch(() => {
        if (!disposed) setFallback(true);
      });
    return () => {
      disposed = true;
      observer.disconnect();
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', measure);
      scene.current?.dispose();
      scene.current = null;
    };
  }, []);
  return (
    <figure
      className="engineering-loop"
      data-stage={step}
      aria-label="Our engineering cycle"
    >
      <canvas
        ref={canvas}
        width="1280"
        height="1200"
        tabIndex={fallback ? -1 : 0}
        aria-label="3D cube. Drag or use arrow keys to rotate. Home resets the view."
      />
      {fallback && (
        <div className="cube-fallback" aria-hidden>
          {Array.from({ length: 9 }, (_, i) => (
            <i
              key={i}
              style={{
                background: [4, 7, 8, 9][step] > i ? 'var(--ivory)' : '#1949ae',
              }}
            />
          ))}
        </div>
      )}
      <figcaption>
        <div aria-live="polite" aria-atomic="true">
          <span key={step}>
            <small>0{step + 1} / 04</small> {stages[step][0]}
          </span>
          <p>{stages[step][1]}</p>
        </div>
        <button
          aria-label="Previous stage"
          disabled={step === 0}
          onClick={() => navigate.current(step - 1)}
        >
          <ArrowLeft size={17} />
        </button>
        <button
          aria-label="Next stage"
          disabled={step === 3}
          onClick={() => navigate.current(step + 1)}
        >
          <ArrowRight size={17} />
        </button>
      </figcaption>
    </figure>
  );
}
