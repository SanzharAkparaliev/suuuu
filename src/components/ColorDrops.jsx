function ColorDrops({ availableDrops, selectedColors, onToggleColor }) {
  return (
    <section>
      <h3>3. Интерактивдүү тамчылар</h3>
      <p className="small-text">3–4 түстү тандаңыз</p>

      <div className="drops">
        {availableDrops.map((color) => (
          <button
            key={color}
            type="button"
            className={`drop ${selectedColors.includes(color) ? "selected" : ""}`}
            style={{
              background: `radial-gradient(circle at 30% 25%, #ffffff, ${color} 45%, #0b1020 100%)`,
            }}
            onClick={() => onToggleColor(color)}
            title={color}
          />
        ))}
      </div>

      <div className="selected-colors">
        {selectedColors.map((color) => (
          <span
            key={color}
            className="selected-color"
            style={{ backgroundColor: color }}
          />
        ))}
      </div>
    </section>
  );
}

export default ColorDrops;