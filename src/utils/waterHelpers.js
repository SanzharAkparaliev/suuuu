export function buildStageBackground(pointer, selectedColors) {
  const c1 = selectedColors[0] || "#38bdf8";
  const c2 = selectedColors[1] || "#22d3ee";
  const c3 = selectedColors[2] || "#a78bfa";
  const c4 = selectedColors[3] || c1;

  return {
    background: `
      radial-gradient(circle at ${pointer.x}% ${pointer.y}%, rgba(255,255,255,0.18), transparent 14%),
      radial-gradient(circle at 18% 25%, ${c1}55, transparent 28%),
      radial-gradient(circle at 82% 20%, ${c2}50, transparent 26%),
      radial-gradient(circle at 68% 78%, ${c3}55, transparent 28%),
      radial-gradient(circle at 30% 78%, ${c4}40, transparent 24%),
      linear-gradient(135deg, #050816 0%, #091225 40%, #0b1020 100%)
    `,
  };
}

export function buildWaveStyle(selectedColors, mood) {
  const c1 = selectedColors[0] || "#38bdf8";
  const c2 = selectedColors[1] || "#22d3ee";
  const c3 = selectedColors[2] || "#a78bfa";
  const c4 = selectedColors[3] || c1;

  return {
    background: `linear-gradient(90deg, ${c1}, ${c2}, ${c3}, ${c4}, ${c1})`,
    filter: `blur(${mood.blur}px) saturate(140%)`,
    boxShadow: `0 0 80px rgba(255,255,255,${mood.glow})`,
  };
}