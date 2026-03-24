import { useRef } from "react";
import WaterCanvas from "./WaterCanvas";
import ControlBar from "./ControlBar";
import useFullscreen from "../hooks/useFullscreen";

function WaterStage({
  mood,
  location,
  started,
  pointer,
  onMove,
  onTouchMove,
  selectedColors,
  quote,
  isNight,
  onToggleTheme,
  onNextQuote,
  bursts,
}) {
  const stageRef = useRef(null);
  const { isFullscreen, toggleFullscreen } = useFullscreen(stageRef);

  return (
    <section className="stage-shell">
      <div className="tablet-frame">
        <section
          ref={stageRef}
          className={`stage card ${isFullscreen ? "fullscreen-stage" : ""}`}
          onMouseMove={onMove}
          onClick={onMove}
          onTouchMove={onTouchMove}
          onTouchStart={onTouchMove}
        >
          <div className="location-tint" style={{ background: location.overlay }} />

          <WaterCanvas
            colors={selectedColors}
            mood={mood}
            pointer={pointer}
            isActive={started}
            bursts={bursts}
            isNight={isNight}
          />

          <div
            className="cursor-glow"
            style={{ left: `${pointer.x}%`, top: `${pointer.y}%` }}
          />

          <div className="floating-notes">
            <span className="note n1">♪</span>
            <span className="note n2">♫</span>
            <span className="note n3">♬</span>
            <span className="note n4">♪</span>
            <span className="note n5">♫</span>
          </div>

          <ControlBar
            isFullscreen={isFullscreen}
            onToggleFullscreen={toggleFullscreen}
            isNight={isNight}
            onToggleTheme={onToggleTheme}
            onNextQuote={onNextQuote}
          />

          <div className="stage-content">
            <div>
              <p className="stage-label">КЕРЕМЕТ СҮРӨТ ЖАСАДЫҢ!</p>
              <h2>{location.title}</h2>
              <p className="stage-text">
                {mood.title} маанайы үчүн ылайыкташкан агым. Түстөр биригип,
                жарык жол сыяктуу жандуу композиция түзөт.
              </p>

              <div className="chips">
                <span>{mood.title}</span>
                <span>{location.subtitle}</span>
                <span>{started ? "Сессия башталды" : "Тийип баштаңыз"}</span>
              </div>
            </div>

            <div className="bottom-block">
              <blockquote>{quote}</blockquote>

              <div className="music-notes">
                <span>♪</span>
                <span>♫</span>
                <span>♬</span>
                <span>♪</span>
              </div>

              <div className="actions">
                <button className="primary-btn">Видеону сактоо</button>
                <button className="secondary-btn">Бөлүшүү</button>
              </div>
            </div>
          </div>
        </section>
      </div>
    </section>
  );
}

export default WaterStage;