import React, { useEffect, useRef } from 'react';

const COLORS = [
  '#f59e0b', // amber
  '#eab308', // yellow
  '#10b981', // emerald
  '#6366f1', // indigo
  '#ec4899', // pink
  '#38bdf8', // sky
];

export default function ConfettiBurst({ triggerKey }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!triggerKey) return undefined;
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const ctx = canvas.getContext('2d');
    let animId = null;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const particles = [];
    const count = 130;

    for (let i = 0; i < count; i += 1) {
      const fromLeft = i % 2 === 0;
      particles.push({
        x: fromLeft ? canvas.width * 0.15 : canvas.width * 0.85,
        y: canvas.height * 0.6,
        vx: (fromLeft ? 1 : -1) * (Math.random() * 9 + 3) + (Math.random() - 0.5) * 4,
        vy: -(Math.random() * 14 + 8),
        size: Math.random() * 8 + 5,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        rotation: Math.random() * 360,
        rotationSpeed: (Math.random() - 0.5) * 12,
        opacity: 1,
        shape: Math.random() > 0.35 ? 'rect' : 'circle',
      });
    }

    const startTime = performance.now();
    const duration = 4500;

    const render = (now) => {
      const elapsed = now - startTime;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      let alive = false;
      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        p.vy += 0.32; // gravity
        p.vx *= 0.99; // air drag
        p.x += p.vx;
        p.y += p.vy;
        p.rotation += p.rotationSpeed;

        if (elapsed > duration - 1200) {
          p.opacity = Math.max(0, (duration - elapsed) / 1200);
        }

        if (p.opacity > 0 && p.y < canvas.height + 40) {
          alive = true;
          ctx.save();
          ctx.globalAlpha = p.opacity;
          ctx.translate(p.x, p.y);
          ctx.rotate((p.rotation * Math.PI) / 180);
          ctx.fillStyle = p.color;

          if (p.shape === 'rect') {
            ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.6);
          } else {
            ctx.beginPath();
            ctx.arc(0, 0, p.size / 2.4, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      }

      if (alive && elapsed < duration) {
        animId = requestAnimationFrame(render);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    };

    animId = requestAnimationFrame(render);

    return () => {
      if (animId) cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, [triggerKey]);

  if (!triggerKey) return null;

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none z-50"
      aria-hidden="true"
    />
  );
}
