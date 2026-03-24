function MusicInfo({ soundEnabled, onToggleSound }) {
  return (
    <section className="info card-soft">
      <h4>Музыкалык логика</h4>
      <p>
        Сол жактагы толкундар — төмөн обондор, оң жактагы толкундар —
        жогорку обондор.
      </p>
      <p>Үн үчүн алгач кнопканы басуу керек.</p>

      <button className="sound-btn" onClick={onToggleSound}>
        {soundEnabled ? "Үндү өчүрүү" : "Үндү күйгүзүү"}
      </button>
    </section>
  );
}

export default MusicInfo;