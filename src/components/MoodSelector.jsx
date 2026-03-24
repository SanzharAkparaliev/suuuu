function MoodSelector({ moods, selectedMood, onSelectMood }) {
  return (
    <section>
      <h3>1. Маанайыңыз кандай?</h3>
      <div className="button-list">
        {moods.map((item) => (
          <button
            key={item.id}
            className={`select-btn ${selectedMood === item.id ? "active" : ""}`}
            onClick={() => onSelectMood(item.id)}
          >
            <strong>{item.title}</strong>
            <span>{item.description}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

export default MoodSelector;