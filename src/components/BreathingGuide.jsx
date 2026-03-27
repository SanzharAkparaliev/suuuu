import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";

const PHASES = [
  { name: "inhale", label: "Дем алыңыз", duration: 4000, scale: 1.55 },
  { name: "hold", label: "Кармаңыз", duration: 4000, scale: 1.55 },
  { name: "exhale", label: "Дем чыгарыңыз", duration: 6000, scale: 1.0 },
  { name: "pause", label: "Тыныгуу", duration: 2000, scale: 1.0 },
];

const TOTAL_CYCLE = PHASES.reduce((s, p) => s + p.duration, 0);

function BreathingGuide({ active, onPhaseChange, accentColor }) {
  const [phaseIndex, setPhaseIndex] = useState(0);
  const [cycles, setCycles] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const intervalRef = useRef(null);

  useEffect(() => {
    if (!active) {
      setPhaseIndex(0);
      setCycles(0);
      setElapsed(0);
      onPhaseChange?.(null);
      return;
    }

    const phase = PHASES[phaseIndex];
    onPhaseChange?.(phase.name);

    const timer = setTimeout(() => {
      const next = (phaseIndex + 1) % PHASES.length;
      if (next === 0) setCycles((c) => c + 1);
      setPhaseIndex(next);
    }, phase.duration);

    return () => clearTimeout(timer);
  }, [active, phaseIndex]);

  // Elapsed seconds counter
  useEffect(() => {
    if (!active) return;
    intervalRef.current = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(intervalRef.current);
  }, [active]);

  if (!active) return null;

  const phase = PHASES[phaseIndex];
  const color = accentColor || "#22d3ee";
  const mins = Math.floor(elapsed / 60);
  const secs = elapsed % 60;

  return (
    <AnimatePresence>
      <motion.div
        className="breathing-overlay"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="breathing-center">
          {/* Outer ring */}
          <motion.div
            className="breathing-ring"
            style={{ borderColor: color }}
            animate={{
              scale: phase.scale,
              opacity: phase.name === "pause" ? 0.3 : 0.6,
            }}
            transition={{
              duration: phase.duration / 1000,
              ease: "easeInOut",
            }}
          />

          {/* Inner glow */}
          <motion.div
            className="breathing-glow"
            style={{
              background: `radial-gradient(circle, ${color}40, ${color}10, transparent 70%)`,
            }}
            animate={{
              scale: phase.scale,
              opacity: phase.name === "pause" ? 0.2 : 0.7,
            }}
            transition={{
              duration: phase.duration / 1000,
              ease: "easeInOut",
            }}
          />

          {/* Text */}
          <div className="breathing-text">
            <motion.p
              className="breathing-label"
              key={phase.name}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
            >
              {phase.label}
            </motion.p>

            {cycles > 0 && (
              <p className="breathing-cycles">
                {cycles} цикл &middot;{" "}
                {mins > 0 ? `${mins} мин ${secs} сек` : `${secs} сек`}
              </p>
            )}
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}

export default BreathingGuide;
