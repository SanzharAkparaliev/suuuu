function ControlBar({
  isFullscreen,
  onToggleFullscreen,
  isNight,
  onToggleTheme,
  onNextQuote,
}) {
  return (
    <div className="control-bar">
      <button type="button" className="mini-btn" onClick={onToggleFullscreen}>
        {isFullscreen ? "Кичирейтүү" : "Толук экран"}
      </button>

      <button type="button" className="mini-btn" onClick={onToggleTheme}>
        {isNight ? "Күндүз режим" : "Түнкү режим"}
      </button>

      <button type="button" className="mini-btn" onClick={onNextQuote}>
        Жаңы цитата
      </button>
    </div>
  );
}

export default ControlBar;