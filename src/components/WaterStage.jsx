function WaterStage({
  mood,
  location,
  started,
  pointer,
  stageBackground,
  waveStyle,
  onMove,
}) {
  return (
    <section
      className="stage card"
      onMouseMove={onMove}
      onClick={onMove}
      style={stageBackground}
    >
      <div
        className="location-tint"
        style={{ background: location.overlay }}
      />

      <div className="stars" />

      <div
        className="wave wave-1"
        style={{ ...waveStyle, animationDuration: `${mood.speed}s` }}
      />
      <div
        className="wave wave-2"
        style={{ ...waveStyle, animationDuration: `${mood.speed + 3}s` }}
      />
      <div
        className="wave wave-3"
        style={{ ...waveStyle, animationDuration: `${mood.speed + 1.5}s` }}
      />

      <div
        className="cursor-glow"
        style={{ left: `${pointer.x}%`, top: `${pointer.y}%` }}
      />

      <div className="stage-content">
        <div>
          <p className="stage-label">ЖАНДУУ СУУ СЕССИЯСЫ</p>
          <h2>{location.title}</h2>
          <p className="stage-text">
            {mood.title} маанайы үчүн ылайыкташкан визуалдык агым.
            Градиенттик толкундар сенин тийген жериңе жараша өзгөрөт.
          </p>

          <div className="chips">
            <span>{mood.title}</span>
            <span>{location.subtitle}</span>
            <span>{started ? "Сессия башталды" : "Тийип баштаңыз"}</span>
          </div>
        </div>

        <div className="bottom-block">
          <blockquote>{location.quote}</blockquote>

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
  );
}

export default WaterStage;