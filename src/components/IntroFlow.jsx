function IntroFlow({ open, onClose }) {
  if (!open) return null;

  return (
    <div className="intro-overlay">
      <div className="intro-card">
        <p className="intro-badge">ТИРҮҮ СУУ</p>
        <h2>Кош келиңиз</h2>
        <ol className="intro-steps">
          <li>Маанайыңызды тандаңыз</li>
          <li>Локацияны тандаңыз</li>
          <li>3–4 түстү белгилеңиз</li>
          <li>Экранга тийип агымды ойготуңуз</li>
        </ol>

        <button className="primary-btn" onClick={onClose}>
          Баштоо
        </button>
      </div>
    </div>
  );
}

export default IntroFlow;