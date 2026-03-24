function LocationSelector({
  locations,
  selectedLocation,
  onSelectLocation,
}) {
  return (
    <section>
      <h3>2. Кайсы жерде эс алгыңыз келет?</h3>
      <div className="button-list">
        {locations.map((item) => (
          <button
            key={item.id}
            className={`select-btn ${
              selectedLocation === item.id ? "active" : ""
            }`}
            onClick={() => onSelectLocation(item.id)}
          >
            <strong>{item.title}</strong>
            <span>{item.subtitle}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

export default LocationSelector;