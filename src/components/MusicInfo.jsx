function MusicInfo({ soundEnabled, onToggleSound, isNight }) {
  return (
    <section className="info card-soft">
      <h4>Музыкалык логика</h4>
      <p>Сол жактагы толкундар — төмөн обондор, оң жактагы толкундар — жогорку обондор.</p>
      <p>Үн үчүн алгач кнопканы басуу керек.</p>

      <div className="music-actions">
        <button className="sound-btn" onClick={onToggleSound}>
          {soundEnabled ? "Үндү өчүрүү" : "Үндү күйгүзүү"}
        </button>

        <span className="theme-chip">
          {isNight ? "Түнкү атмосфера" : "Күндүз атмосфера"}
        </span>
      </div>
    </section>
  );
}

export default MusicInfo;