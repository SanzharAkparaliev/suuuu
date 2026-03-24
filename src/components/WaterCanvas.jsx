import { useEffect, useRef } from "react";

function hexToRgba(hex, alpha) {
  const clean = hex.replace("#", "");
  const bigint = parseInt(clean, 16);

  if (clean.length !== 6 || Number.isNaN(bigint)) {
    return `rgba(255,255,255,${alpha})`;
  }

  const r = (bigint >> 16) & 255;
  const g = (bigint >> 8) & 255;
  const b = bigint & 255;

  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function WaterCanvas({ colors, mood, pointer, isActive, bursts, isNight }) {
  const canvasRef = useRef(null);
  const animationRef = useRef(0);
  const ripplesRef = useRef([]);
  const particlesRef = useRef([]);
  const burstsRef = useRef([]);
  const lastPointerRef = useRef({ x: 50, y: 50 });
  const pointerRef = useRef(pointer);

  useEffect(() => {
    pointerRef.current = pointer;

    const prev = lastPointerRef.current;
    const moved =
      Math.abs(prev.x - pointer.x) > 2 || Math.abs(prev.y - pointer.y) > 2;

    if (isActive && moved) {
      ripplesRef.current.push({
        x: pointer.x,
        y: pointer.y,
        radius: 16,
        alpha: 0.22,
      });
      lastPointerRef.current = pointer;
    }
  }, [pointer, isActive]);

  useEffect(() => {
    if (bursts) {
      burstsRef.current.push({ ...bursts, life: 1 });
    }
  }, [bursts]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;

      const rect = parent.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;

      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `${rect.height}px`;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      particlesRef.current = Array.from({ length: 22 }, (_, i) => ({
        x: Math.random() * rect.width,
        y: Math.random() * rect.height,
        r: Math.random() * 2 + 0.8,
        dx: (Math.random() - 0.5) * 0.25,
        dy: (Math.random() - 0.5) * 0.25,
        a: 0.15 + Math.random() * 0.22,
        phase: i * 0.3,
      }));
    };

    resize();
    const observer = new ResizeObserver(resize);
    if (canvas.parentElement) observer.observe(canvas.parentElement);

    let t = 0;

    const drawBackground = (w, h, c1, c2, c3) => {
      const bg = ctx.createLinearGradient(0, 0, w, h);
      if (isNight) {
        bg.addColorStop(0, "#040812");
        bg.addColorStop(0.45, "#081325");
        bg.addColorStop(1, "#090f1d");
      } else {
        bg.addColorStop(0, "#10253b");
        bg.addColorStop(0.5, "#183b61");
        bg.addColorStop(1, "#244f7d");
      }
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      ctx.save();
      ctx.globalAlpha = 0.16;

      for (let i = 0; i < 6; i += 1) {
        const x = w * (0.15 + i * 0.13) + Math.sin(t * 0.01 + i) * 18;
        const y = h * 0.52 + Math.cos(t * 0.012 + i * 0.8) * 80;
        const radius = 160 + i * 20;

        const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
        g.addColorStop(0, hexToRgba(i % 2 === 0 ? c2 : c3, 0.18));
        g.addColorStop(1, "rgba(0,0,0,0)");

        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    };

    const drawRibbon = ({
      yBase,
      thickness,
      amplitude,
      speed,
      colorA,
      colorB,
      glow = 26,
      phase = 0,
      alpha = 1,
      speedFactor = 1,
    }) => {
      const w = canvas.clientWidth;

      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.globalAlpha = alpha;

      const gradient = ctx.createLinearGradient(0, 0, w, 0);
      gradient.addColorStop(0, colorA);
      gradient.addColorStop(0.25, colorB);
      gradient.addColorStop(0.5, colorA);
      gradient.addColorStop(0.75, colorB);
      gradient.addColorStop(1, colorA);

      ctx.strokeStyle = gradient;
      ctx.lineWidth = thickness;
      ctx.shadowBlur = glow;
      ctx.shadowColor = colorB;

      ctx.beginPath();

      for (let x = 0; x <= w; x += 8) {
        const y =
          yBase +
          Math.sin(x * 0.008 + t * speed * speedFactor + phase) * amplitude +
          Math.cos(x * 0.003 + t * speed * 0.65 + phase) * amplitude * 0.55;

        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }

      ctx.stroke();
      ctx.restore();
    };

    const drawCoreLight = (w, h) => {
      const currentPointer = pointerRef.current;
      const px = (currentPointer.x / 100) * w;
      const py = (currentPointer.y / 100) * h;

      const radial = ctx.createRadialGradient(px, py, 0, px, py, 180);
      radial.addColorStop(0, "rgba(255,255,255,0.16)");
      radial.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = radial;
      ctx.fillRect(0, 0, w, h);
    };

    const drawRipples = (w, h) => {
      ripplesRef.current = ripplesRef.current.filter((r) => r.alpha > 0.01);

      for (const ripple of ripplesRef.current) {
        const x = (ripple.x / 100) * w;
        const y = (ripple.y / 100) * h;

        ctx.beginPath();
        ctx.arc(x, y, ripple.radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(255,255,255,${ripple.alpha})`;
        ctx.lineWidth = 1.4;
        ctx.stroke();

        ripple.radius += 2.2;
        ripple.alpha *= 0.972;
      }
    };

    const drawBursts = (w, h) => {
      burstsRef.current = burstsRef.current.filter((b) => b.life > 0.02);

      for (const burst of burstsRef.current) {
        const x = (burst.x / 100) * w;
        const y = (burst.y / 100) * h;

        for (let i = 0; i < 10; i += 1) {
          const angle = (Math.PI * 2 * i) / 10 + t * 0.01;
          const dist = (1 - burst.life) * 42;
          const px = x + Math.cos(angle) * dist;
          const py = y + Math.sin(angle) * dist;

          ctx.beginPath();
          ctx.fillStyle = hexToRgba(burst.color, burst.life * 0.8);
          ctx.arc(px, py, 3 * burst.life + 1, 0, Math.PI * 2);
          ctx.fill();
        }

        burst.life *= 0.92;
      }
    };

    const drawParticles = (w, h) => {
      for (const p of particlesRef.current) {
        p.x += p.dx + Math.sin(t * 0.01 + p.phase) * 0.08;
        p.y += p.dy + Math.cos(t * 0.01 + p.phase) * 0.08;

        if (p.x < 0) p.x = w;
        if (p.x > w) p.x = 0;
        if (p.y < 0) p.y = h;
        if (p.y > h) p.y = 0;

        ctx.beginPath();
        ctx.fillStyle = `rgba(255,255,255,${p.a})`;
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const render = () => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;

      const c1 = colors[0] || "#38bdf8";
      const c2 = colors[1] || "#22d3ee";
      const c3 = colors[2] || "#a78bfa";
      const gold = colors[3] || "#f6c35a";

      const speedFactor = mood.speed;

      ctx.clearRect(0, 0, w, h);

      drawBackground(w, h, c1, c2, c3);
      drawCoreLight(w, h);

      drawRibbon({
        yBase: h * 0.34,
        thickness: 22,
        amplitude: 22,
        speed: 0.02,
        colorA: hexToRgba(c1, 0.95),
        colorB: hexToRgba(c2, 0.95),
        glow: 36,
        phase: 0,
        alpha: 0.95,
        speedFactor,
      });

      drawRibbon({
        yBase: h * 0.44,
        thickness: 38,
        amplitude: 24,
        speed: 0.016,
        colorA: hexToRgba(c2, 0.20),
        colorB: hexToRgba(c3, 0.35),
        glow: 54,
        phase: 1.1,
        alpha: 0.92,
        speedFactor,
      });

      drawRibbon({
        yBase: h * 0.52,
        thickness: 16,
        amplitude: 18,
        speed: 0.024,
        colorA: hexToRgba(gold, 0.95),
        colorB: "rgba(255,255,255,0.9)",
        glow: 34,
        phase: 2.4,
        alpha: 0.95,
        speedFactor,
      });

      drawRibbon({
        yBase: h * 0.64,
        thickness: 10,
        amplitude: 12,
        speed: 0.026,
        colorA: "rgba(255,255,255,0.42)",
        colorB: hexToRgba(c2, 0.55),
        glow: 20,
        phase: 4.2,
        alpha: 0.95,
        speedFactor,
      });

      drawRipples(w, h);
      drawBursts(w, h);
      drawParticles(w, h);

      t += 1;
      animationRef.current = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationRef.current);
      observer.disconnect();
    };
  }, [colors, mood, isNight]);

  return <canvas ref={canvasRef} className="water-canvas" />;
}

export default WaterCanvas;