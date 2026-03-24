import { useRef, useState } from "react";
import Hero from "./components/Hero";
import MoodSelector from "./components/MoodSelector";
import LocationSelector from "./components/LocationSelector";
import ColorDrops from "./components/ColorDrops";
import MusicInfo from "./components/MusicInfo";
import WaterStage from "./components/WaterStage";
import SoundEngine from "./components/SoundEngine";
import { moods, locations } from "./data/appData.js";

function App() {
  const [selectedMood, setSelectedMood] = useState("dreamy");
  const [selectedLocation, setSelectedLocation] = useState("sea");
  const [selectedColors, setSelectedColors] = useState([
    "#8b5cf6",
    "#22d3ee",
    "#f472b6",
  ]);
  const [pointer, setPointer] = useState({ x: 50, y: 50 });
  const [started, setStarted] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [triggerPulse, setTriggerPulse] = useState(0);
  const lastPulseRef = useRef(0);

  const mood = moods.find((item) => item.id === selectedMood);
  const location = locations.find((item) => item.id === selectedLocation);
  const availableDrops = location.palette;

  const toggleColor = (color) => {
    setSelectedColors((prev) => {
      const exists = prev.includes(color);

      if (exists) {
        if (prev.length === 1) return prev;
        return prev.filter((item) => item !== color);
      }

      if (prev.length >= 4) {
        return [...prev.slice(1), color];
      }

      return [...prev, color];
    });
  };

  const handleLocationChange = (locationId) => {
    setSelectedLocation(locationId);
    const nextLocation = locations.find((item) => item.id === locationId);
    setSelectedColors(nextLocation.palette.slice(0, 3));
  };

  const handleMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;

    setPointer({ x, y });
    setStarted(true);

    const now = performance.now();
    if (now - lastPulseRef.current > 160) {
      setTriggerPulse((prev) => prev + 1);
      lastPulseRef.current = now;
    }
  };

  return (
    <div className="app">
      <div className="container">
        <Hero />

        <SoundEngine
          pointer={pointer}
          mood={mood}
          enabled={soundEnabled}
          triggerPulse={triggerPulse}
        />

        <main className="layout">
          <aside className="sidebar card">
            <MoodSelector
              moods={moods}
              selectedMood={selectedMood}
              onSelectMood={setSelectedMood}
            />

            <LocationSelector
              locations={locations}
              selectedLocation={selectedLocation}
              onSelectLocation={handleLocationChange}
            />

            <ColorDrops
              availableDrops={availableDrops}
              selectedColors={selectedColors}
              onToggleColor={toggleColor}
            />

            <MusicInfo
              soundEnabled={soundEnabled}
              onToggleSound={() => setSoundEnabled((prev) => !prev)}
            />
          </aside>

          <WaterStage
            mood={mood}
            location={location}
            started={started}
            pointer={pointer}
            selectedColors={selectedColors}
            onMove={handleMove}
          />
        </main>
      </div>
    </div>
  );
}

export default App;