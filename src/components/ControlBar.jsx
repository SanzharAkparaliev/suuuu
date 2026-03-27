import { useState, useEffect } from "react";

function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function ControlBar({
  isFullscreen,
  onToggleFullscreen,
  isNight,
  onToggleTheme,
  onNextQuote,
  breathingActive,
  onToggleBreathing,
  sessionStarted,
}) {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!sessionStarted) {
      setElapsed(0);
      return;
    }

    setElapsed(0);
    const interval = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(interval);
  }, [sessionStarted]);

  return (
    <div className="control-bar">
      {sessionStarted && (
        <span className="session-timer">{formatTime(elapsed)}</span>
      )}

      <button type="button" className="mini-btn" onClick={onToggleBreathing}>
        {breathingActive ? "Дем алууну токтотуу" : "Дем алуу"}
      </button>

      <button type="button" className="mini-btn" onClick={onToggleFullscreen}>
        {isFullscreen ? "Кичирейтүү" : "Толук экран"}
      </button>

      <button type="button" className="mini-btn" onClick={onToggleTheme}>
        {isNight ? "Күндүз" : "Түн"}
      </button>

      <button type="button" className="mini-btn" onClick={onNextQuote}>
        Цитата
      </button>
    </div>
  );
}

export default ControlBar;
