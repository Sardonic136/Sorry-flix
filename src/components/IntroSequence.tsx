import { useEffect, useRef, useState } from 'react';

interface IntroSequenceProps {
  onComplete: () => void;
}

export function IntroSequence({ onComplete }: IntroSequenceProps) {
  const [exiting, setExiting] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const doneRef = useRef(false);

  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    setExiting(true);
    window.setTimeout(() => {
      onComplete();
    }, 520);
  };

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const durationMs = prefersReduced ? 1200 : 3900;
    const timer = window.setTimeout(finish, durationMs);

    if (prefersReduced) {
      return () => window.clearTimeout(timer);
    }

    const canvas = canvasRef.current;
    if (!canvas) return () => window.clearTimeout(timer);
    const ctx = canvas.getContext('2d');
    if (!ctx) return () => window.clearTimeout(timer);

    let rafId = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const resize = () => {
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const motes = Array.from({ length: 42 }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      r: 0.8 + Math.random() * 1.9,
      vx: (Math.random() - 0.5) * 0.28,
      vy: -0.15 - Math.random() * 0.35,
      a: 0.15 + Math.random() * 0.45,
      gold: Math.random() > 0.35,
    }));

    const render = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx.clearRect(0, 0, w, h);

      for (const m of motes) {
        m.x += m.vx;
        m.y += m.vy;
        if (m.y < -10) {
          m.y = h + 10;
          m.x = Math.random() * w;
        }
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fillStyle = m.gold
          ? `rgba(212, 181, 132, ${m.a})`
          : `rgba(143, 38, 62, ${m.a * 0.9})`;
        ctx.fill();
      }
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <div
      role="region"
      aria-label="SORRYFLIX Introduction"
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#09090b] transition-opacity duration-500 overflow-hidden ${
        exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Subtle radial burgundy cinema halo */}
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at 50% 48%, rgba(110, 27, 47, 0.28) 0%, rgba(9, 9, 11, 0) 62%)',
        }}
      />

      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="absolute inset-0 w-full h-full pointer-events-none"
      />

      <div className="relative z-10 text-center px-6">
        <div className="relative inline-block overflow-hidden py-2">
          <h1
            className="font-display text-5xl sm:text-7xl md:text-8xl font-semibold tracking-[0.22em] text-[#f5efe6] animate-intro-fade-up pl-[0.22em]"
            style={{
              textShadow: '0 8px 40px rgba(110, 27, 47, 0.45)',
            }}
          >
            SORRYFLIX
          </h1>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-transparent via-[#e6cfa7]/35 to-transparent animate-light-sweep"
          />
        </div>

        <div
          className="mt-4 h-px w-24 mx-auto bg-gradient-to-r from-transparent via-[#d4b584]/60 to-transparent animate-intro-fade-up"
          style={{ animationDelay: '350ms', opacity: 0 }}
        />

        <p
          className="mt-4 text-sm sm:text-base tracking-[0.22em] text-[#d4b584] animate-intro-fade-up"
          style={{ animationDelay: '550ms', opacity: 0 }}
        >
          — made by baggo
        </p>
      </div>

      <button
        type="button"
        onClick={finish}
        className="absolute bottom-8 right-8 z-20 px-5 py-2.5 text-xs font-medium tracking-wide text-[#c8bfb2] hover:text-[#f5efe6] border border-[#f5efe6]/20 hover:border-[#d4b584]/60 rounded-sm bg-[#141316]/70 transition-colors cursor-pointer whitespace-nowrap"
      >
        Skip Intro
      </button>
    </div>
  );
}
