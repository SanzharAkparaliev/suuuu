import { useEffect, useRef } from "react";

function hexToRgba(hex, alpha) {
  const clean = hex.replace("#", "");
  const bigint = parseInt(clean, 16);
  if (clean.length !== 6 || Number.isNaN(bigint))
    return `rgba(255,255,255,${alpha})`;
  const r = (bigint >> 16) & 255;
  const g = (bigint >> 8) & 255;
  const b = bigint & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function hexToRGB(hex) {
  const clean = hex.replace("#", "");
  const bigint = parseInt(clean, 16);
  return {
    r: (bigint >> 16) & 255,
    g: (bigint >> 8) & 255,
    b: bigint & 255,
  };
}

function WaterCanvas({ colors, mood, pointer, isActive, bursts, isNight }) {
  const canvasRef = useRef(null);
  const animationRef = useRef(0);
  const ripplesRef = useRef([]);
  const particlesRef = useRef([]);
  const burstsRef = useRef([]);
  const causticsRef = useRef([]);
  const lastPointerRef = useRef({ x: 50, y: 50 });
  const pointerRef = useRef(pointer);

  useEffect(() => {
    pointerRef.current = pointer;

    const prev = lastPointerRef.current;
    const moved =
      Math.abs(prev.x - pointer.x) > 1.5 ||
      Math.abs(prev.y - pointer.y) > 1.5;

    if (isActive && moved) {
      ripplesRef.current.push({
        x: pointer.x,
        y: pointer.y,
        radius: 12,
        alpha: 0.28,
        lineWidth: 1.6,
      });

      // Spawn trail particles near pointer
      if (Math.random() > 0.5) {
        const c = colors[Math.floor(Math.random() * colors.length)] || "#fff";
        const rgb = hexToRGB(c);
        particlesRef.current.push({
          x: (pointer.x / 100) * (canvasRef.current?.clientWidth || 800),
          y: (pointer.y / 100) * (canvasRef.current?.clientHeight || 600),
          r: Math.random() * 2.5 + 1,
          dx: (Math.random() - 0.5) * 0.6,
          dy: (Math.random() - 0.5) * 0.6 - 0.3,
          a: 0.6 + Math.random() * 0.3,
          phase: Math.random() * 6,
          life: 1,
          decay: 0.005 + Math.random() * 0.005,
          color: rgb,
          trail: true,
        });
      }

      lastPointerRef.current = pointer;
    }
  }, [pointer, isActive, colors]);

  useEffect(() => {
    if (bursts) burstsRef.current.push({ ...bursts, life: 1 });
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

      // Ambient particles
      particlesRef.current = particlesRef.current.filter((p) => p.trail);
      for (let i = 0; i < 30; i++) {
        particlesRef.current.push({
          x: Math.random() * rect.width,
          y: Math.random() * rect.height,
          r: Math.random() * 2 + 0.6,
          dx: (Math.random() - 0.5) * 0.2,
          dy: (Math.random() - 0.5) * 0.2,
          a: 0.12 + Math.random() * 0.18,
          phase: i * 0.3,
          life: null,
          color: null,
          trail: false,
        });
      }

      // Caustic nodes
      causticsRef.current = Array.from({ length: 8 }, () => ({
        x: Math.random() * rect.width,
        y: Math.random() * rect.height,
        vx: (Math.random() - 0.5) * 0.4,
        vy: (Math.random() - 0.5) * 0.4,
      }));
    };

    resize();
    const observer = new ResizeObserver(resize);
    if (canvas.parentElement) observer.observe(canvas.parentElement);

    let t = 0;

    /* ── Background ── */
    const drawBackground = (w, h, c2, c3) => {
      const bg = ctx.createLinearGradient(0, 0, w, h);
      if (isNight) {
        bg.addColorStop(0, "#030610");
        bg.addColorStop(0.4, "#06101f");
        bg.addColorStop(1, "#080d1a");
      } else {
        bg.addColorStop(0, "#0e2238");
        bg.addColorStop(0.5, "#163758");
        bg.addColorStop(1, "#1f4a72");
      }
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Ambient color blobs
      ctx.save();
      ctx.globalAlpha = 0.14;
      for (let i = 0; i < 7; i++) {
        const x = w * (0.1 + i * 0.12) + Math.sin(t * 0.008 + i * 1.2) * 25;
        const y = h * 0.48 + Math.cos(t * 0.01 + i * 0.7) * 90;
        const radius = 140 + i * 25 + Math.sin(t * 0.006 + i) * 15;
        const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
        g.addColorStop(0, hexToRgba(i % 2 === 0 ? c2 : c3, 0.2));
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    };

    /* ── Caustic light network ── */
    const drawCaustics = (w, h, c1) => {
      const nodes = causticsRef.current;
      if (!nodes.length) return;

      ctx.save();
      ctx.globalAlpha = isNight ? 0.04 : 0.06;
      ctx.strokeStyle = hexToRgba(c1, 0.3);
      ctx.lineWidth = 0.8;

      for (const node of nodes) {
        node.x += node.vx + Math.sin(t * 0.005) * 0.15;
        node.y += node.vy + Math.cos(t * 0.007) * 0.15;
        if (node.x < 0 || node.x > w) node.vx *= -1;
        if (node.y < 0 || node.y > h) node.vy *= -1;
        node.x = Math.max(0, Math.min(w, node.x));
        node.y = Math.max(0, Math.min(h, node.y));
      }

      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const dx = nodes[i].x - nodes[j].x;
          const dy = nodes[i].y - nodes[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 280) {
            ctx.globalAlpha = (1 - dist / 280) * (isNight ? 0.04 : 0.07);
            ctx.beginPath();
            ctx.moveTo(nodes[i].x, nodes[i].y);
            // Curved caustic line
            const mx = (nodes[i].x + nodes[j].x) / 2 + Math.sin(t * 0.01 + i) * 20;
            const my = (nodes[i].y + nodes[j].y) / 2 + Math.cos(t * 0.012 + j) * 20;
            ctx.quadraticCurveTo(mx, my, nodes[j].x, nodes[j].y);
            ctx.stroke();
          }
        }
      }
      ctx.restore();
    };

    /* ── Ribbon wave ── */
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
      for (let x = 0; x <= w; x += 6) {
        const y =
          yBase +
          Math.sin(x * 0.008 + t * speed * speedFactor + phase) * amplitude +
          Math.cos(x * 0.003 + t * speed * 0.6 + phase) * amplitude * 0.5 +
          Math.sin(x * 0.015 + t * speed * 0.3 + phase * 2) * amplitude * 0.18;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
    };

    /* ── Core light follows pointer ── */
    const drawCoreLight = (w, h) => {
      const cp = pointerRef.current;
      const px = (cp.x / 100) * w;
      const py = (cp.y / 100) * h;

      const r1 = ctx.createRadialGradient(px, py, 0, px, py, 200);
      r1.addColorStop(0, "rgba(255,255,255,0.18)");
      r1.addColorStop(0.5, "rgba(255,255,255,0.04)");
      r1.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = r1;
      ctx.fillRect(0, 0, w, h);
    };

    /* ── Ripples ── */
    const drawRipples = (w, h) => {
      ripplesRef.current = ripplesRef.current.filter((r) => r.alpha > 0.008);
      for (const ripple of ripplesRef.current) {
        const x = (ripple.x / 100) * w;
        const y = (ripple.y / 100) * h;

        ctx.beginPath();
        ctx.arc(x, y, ripple.radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(255,255,255,${ripple.alpha})`;
        ctx.lineWidth = ripple.lineWidth;
        ctx.stroke();

        // Second ring
        if (ripple.radius > 24) {
          ctx.beginPath();
          ctx.arc(x, y, ripple.radius * 0.6, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(255,255,255,${ripple.alpha * 0.4})`;
          ctx.lineWidth = 0.8;
          ctx.stroke();
        }

        ripple.radius += 2.4;
        ripple.alpha *= 0.968;
        ripple.lineWidth *= 0.995;
      }
    };

    /* ── Bursts ── */
    const drawBursts = (w, h) => {
      burstsRef.current = burstsRef.current.filter((b) => b.life > 0.015);
      for (const burst of burstsRef.current) {
        const bx = (burst.x / 100) * w;
        const by = (burst.y / 100) * h;

        for (let i = 0; i < 12; i++) {
          const angle = (Math.PI * 2 * i) / 12 + t * 0.008;
          const dist = (1 - burst.life) * 50;
          const px = bx + Math.cos(angle) * dist;
          const py = by + Math.sin(angle) * dist;

          ctx.beginPath();
          ctx.fillStyle = hexToRgba(burst.color, burst.life * 0.8);
          ctx.arc(px, py, 3 * burst.life + 0.5, 0, Math.PI * 2);
          ctx.fill();
        }

        // Inner glow ring
        ctx.beginPath();
        ctx.arc(bx, by, (1 - burst.life) * 35, 0, Math.PI * 2);
        ctx.strokeStyle = hexToRgba(burst.color, burst.life * 0.3);
        ctx.lineWidth = 1.5 * burst.life;
        ctx.stroke();

        burst.life *= 0.915;
      }
    };

    /* ── Particles ── */
    const drawParticles = (w, h) => {
      particlesRef.current = particlesRef.current.filter(
        (p) => !p.trail || p.life > 0.01,
      );

      for (const p of particlesRef.current) {
        p.x += p.dx + Math.sin(t * 0.008 + p.phase) * 0.1;
        p.y += p.dy + Math.cos(t * 0.01 + p.phase) * 0.1;

        if (p.trail) {
          p.life -= p.decay;
          const alpha = p.a * p.life;
          if (alpha <= 0) continue;
          ctx.beginPath();
          ctx.fillStyle = `rgba(${p.color.r},${p.color.g},${p.color.b},${alpha})`;
          ctx.arc(p.x, p.y, p.r * p.life, 0, Math.PI * 2);
          ctx.fill();

          // Glow
          ctx.beginPath();
          ctx.fillStyle = `rgba(${p.color.r},${p.color.g},${p.color.b},${alpha * 0.3})`;
          ctx.arc(p.x, p.y, p.r * p.life * 3, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Ambient particles wrap around
          if (p.x < 0) p.x = w;
          if (p.x > w) p.x = 0;
          if (p.y < 0) p.y = h;
          if (p.y > h) p.y = 0;

          const flicker = 0.7 + Math.sin(t * 0.02 + p.phase) * 0.3;
          ctx.beginPath();
          ctx.fillStyle = `rgba(255,255,255,${p.a * flicker})`;
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    /* ── Aurora (top glow bands) ── */
    const drawAurora = (w, h, c1, c2, c3) => {
      ctx.save();
      ctx.globalAlpha = isNight ? 0.06 : 0.035;

      for (let i = 0; i < 3; i++) {
        const grad = ctx.createLinearGradient(0, 0, w, 0);
        const col = i === 0 ? c1 : i === 1 ? c2 : c3;
        grad.addColorStop(0, "rgba(0,0,0,0)");
        grad.addColorStop(0.3 + Math.sin(t * 0.003 + i) * 0.15, hexToRgba(col, 0.35));
        grad.addColorStop(0.7 + Math.cos(t * 0.004 + i) * 0.15, hexToRgba(col, 0.25));
        grad.addColorStop(1, "rgba(0,0,0,0)");

        ctx.fillStyle = grad;

        ctx.beginPath();
        ctx.moveTo(0, 0);
        for (let x = 0; x <= w; x += 10) {
          const baseY =
            h * (0.15 + i * 0.08) +
            Math.sin(x * 0.004 + t * 0.006 + i * 2) * 30 +
            Math.cos(x * 0.008 + t * 0.003 + i) * 15;
          ctx.lineTo(x, baseY);
        }
        ctx.lineTo(w, 0);
        ctx.closePath();
        ctx.fill();
      }

      ctx.restore();
    };

    /* ── Render loop ── */
    const render = () => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;

      const c1 = colors[0] || "#38bdf8";
      const c2 = colors[1] || "#22d3ee";
      const c3 = colors[2] || "#a78bfa";
      const gold = colors[3] || "#f6c35a";
      const speedFactor = mood?.speed ?? 1;

      ctx.clearRect(0, 0, w, h);

      drawBackground(w, h, c2, c3);
      drawAurora(w, h, c1, c2, c3);
      drawCaustics(w, h, c1);
      drawCoreLight(w, h);

      // 5 ribbon layers for depth
      drawRibbon({
        yBase: h * 0.22,
        thickness: 10,
        amplitude: 14,
        speed: 0.014,
        colorA: hexToRgba(c3, 0.3),
        colorB: hexToRgba(c1, 0.2),
        glow: 16,
        phase: -1.2,
        alpha: 0.45,
        speedFactor,
      });

      drawRibbon({
        yBase: h * 0.34,
        thickness: 22,
        amplitude: 22,
        speed: 0.02,
        colorA: hexToRgba(c1, 0.95),
        colorB: hexToRgba(c2, 0.95),
        glow: 38,
        phase: 0,
        alpha: 0.95,
        speedFactor,
      });

      drawRibbon({
        yBase: h * 0.44,
        thickness: 40,
        amplitude: 26,
        speed: 0.016,
        colorA: hexToRgba(c2, 0.22),
        colorB: hexToRgba(c3, 0.38),
        glow: 56,
        phase: 1.1,
        alpha: 0.92,
        speedFactor,
      });

      drawRibbon({
        yBase: h * 0.54,
        thickness: 16,
        amplitude: 18,
        speed: 0.024,
        colorA: hexToRgba(gold, 0.95),
        colorB: hexToRgba(c1, 0.8),
        glow: 32,
        phase: 2.2,
        alpha: 0.9,
        speedFactor,
      });

      drawRibbon({
        yBase: h * 0.68,
        thickness: 8,
        amplitude: 12,
        speed: 0.018,
        colorA: hexToRgba(c1, 0.2),
        colorB: hexToRgba(gold, 0.15),
        glow: 14,
        phase: 3.6,
        alpha: 0.4,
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
