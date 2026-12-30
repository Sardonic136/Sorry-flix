import { useEffect, useRef } from 'react';

interface Petal {
  x: number;
  y: number;
  size: number;
  speedY: number;
  speedX: number;
  angle: number;
  spin: number;
  depth: number;
  swayPhase: number;
  color: string;
  alpha: number;
  isBurst?: boolean;
  life?: number;
  maxLife?: number;
}

interface PetalCanvasProps {
  mode?: 'ambient' | 'falling' | 'off';
  burstTrigger?: number;
  density?: number;
  className?: string;
}

const PETAL_COLORS = [
  'rgba(143, 38, 62, ',
  'rgba(110, 27, 47, ',
  'rgba(212, 181, 132, ',
  'rgba(230, 207, 167, ',
  'rgba(182, 92, 108, ',
];

export function PetalCanvas({
  mode = 'ambient',
  burstTrigger = 0,
  density = 18,
  className = '',
}: PetalCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const petalsRef = useRef<Petal[]>([]);
  const lastBurstRef = useRef<number>(burstTrigger);

  useEffect(() => {
    if (mode === 'off') return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = canvas.clientWidth || window.innerWidth;
    let height = canvas.clientHeight || window.innerHeight;

    const resize = () => {
      width = canvas.clientWidth || window.innerWidth;
      height = canvas.clientHeight || window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const createPetal = (randomY: boolean): Petal => {
      const depth = 0.4 + Math.random() * 0.85;
      const color = PETAL_COLORS[Math.floor(Math.random() * PETAL_COLORS.length)];
      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : -20 - Math.random() * 60,
        size: (mode === 'falling' ? 6 : 4) + depth * 6,
        speedY: (mode === 'falling' ? 0.55 : 0.25) + depth * (mode === 'falling' ? 0.85 : 0.35),
        speedX: (Math.random() - 0.5) * 0.45,
        angle: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.025,
        depth,
        swayPhase: Math.random() * Math.PI * 2,
        color,
        alpha: 0.22 + depth * 0.34,
      };
    };

    petalsRef.current = Array.from({ length: density }, () => createPetal(true));

    let time = 0;
    const draw = () => {
      time += 0.016;
      ctx.clearRect(0, 0, width, height);

      const list = petalsRef.current;
      for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i];
        p.swayPhase += 0.018 * p.depth;
        p.angle += p.spin;

        if (p.isBurst) {
          p.x += p.speedX;
          p.y += p.speedY;
          p.speedY += 0.045;
          p.speedX *= 0.985;
          p.life = (p.life ?? 0) + 1;
          const progress = p.life / (p.maxLife ?? 90);
          if (progress >= 1) {
            list.splice(i, 1);
            continue;
          }
          p.alpha = (1 - progress) * 0.78;
        } else {
          p.x += p.speedX + Math.sin(p.swayPhase) * 0.48 * p.depth;
          p.y += p.speedY;
          if (p.y > height + 30) {
            p.y = -24;
            p.x = Math.random() * width;
          }
          if (p.x < -30) p.x = width + 24;
          if (p.x > width + 30) p.x = -24;
        }

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        ctx.fillStyle = `${p.color}${p.alpha.toFixed(3)})`;
        ctx.beginPath();
        // Delicate tapered petal silhouette
        ctx.moveTo(0, -p.size);
        ctx.bezierCurveTo(
          p.size * 0.75,
          -p.size * 0.5,
          p.size * 0.65,
          p.size * 0.65,
          0,
          p.size * 0.85
        );
        ctx.bezierCurveTo(
          -p.size * 0.65,
          p.size * 0.65,
          -p.size * 0.75,
          -p.size * 0.5,
          0,
          -p.size
        );
        ctx.fill();
        ctx.restore();
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [mode, density]);

  useEffect(() => {
    if (burstTrigger === lastBurstRef.current || mode === 'off') return;
    lastBurstRef.current = burstTrigger;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const width = canvas.clientWidth || window.innerWidth;
    const height = canvas.clientHeight || window.innerHeight;
    const originX = width * (0.35 + Math.random() * 0.3);
    const originY = height * (0.35 + Math.random() * 0.25);

    const burstCount = 26;
    for (let i = 0; i < burstCount; i++) {
      const ang = (Math.PI * 2 * i) / burstCount + (Math.random() - 0.5) * 0.25;
      const spd = 1.6 + Math.random() * 3.4;
      const color = PETAL_COLORS[i % PETAL_COLORS.length];
      petalsRef.current.push({
        x: originX,
        y: originY,
        size: 4 + Math.random() * 6,
        speedX: Math.cos(ang) * spd,
        speedY: Math.sin(ang) * spd - 1.4,
        angle: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.08,
        depth: 0.9,
        swayPhase: Math.random() * 6,
        color,
        alpha: 0.8,
        isBurst: true,
        life: 0,
        maxLife: 80 + Math.floor(Math.random() * 45),
      });
    }
  }, [burstTrigger, mode]);

  if (mode === 'off') return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none ${className}`}
    />
  );
}
