import { useRef, useState } from "react";
import Hero from "./components/Hero";
import MoodSelector from "./components/MoodSelector";
import LocationSelector from "./components/LocationSelector";
import ColorDrops from "./components/ColorDrops";
import MusicInfo from "./components/MusicInfo";
import WaterStage from "./components/WaterStage";
import SoundEngine from "./components/SoundEngine";
import IntroFlow from "./components/IntroFlow";
import BreathingGuide from "./components/BreathingGuide";
import { moods, locations } from "./data/appData.js";
import { pickQuote } from "./data/quotes.js";

function App() {
  const [selectedMood, setSelectedMood] = useState("dreamy");
  const [selectedLocation, setSelectedLocation] = useState("sea");
  const [selectedColors, setSelectedColors] = useState([
    "#8b5cf6",
    "#22d3ee",
    "#f472b6",
    "#f6c35a",
  ]);
  const [pointer, setPointer] = useState({ x: 50, y: 50 });
  const [started, setStarted] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [triggerPulse, setTriggerPulse] = useState(0);
  const [quoteIndex, setQuoteIndex] = useState(0);
  const [isNight, setIsNight] = useState(true);
  const [showIntro, setShowIntro] = useState(true);
  const [bursts, setBursts] = useState(null);
  const [breathingActive, setBreathingActive] = useState(false);
  const [breathingPhase, setBreathingPhase] = useState(null);

  const lastPulseRef = useRef(0);

  const mood = moods.find((item) => item.id === selectedMood) || moods[0];
  const location =
    locations.find((item) => item.id === selectedLocation) || locations[0];

  const availableDrops = location?.palette || [];
  const quote = pickQuote(location.id, quoteIndex);

  const triggerBurst = (color, x = 50, y = 50) => {
    setBursts({ color, x, y, id: Date.now() });
  };

  const toggleColor = (color) => {
    setSelectedColors((prev) => {
      const exists = prev.includes(color);
      if (exists) {
        if (prev.length === 1) return prev;
        return prev.filter((item) => item !== color);
      }
      if (prev.length >= 4) return [...prev.slice(1), color];
      return [...prev, color];
    });
    triggerBurst(color, 18 + Math.random() * 18, 72 + Math.random() * 18);
  };

  const handleLocationChange = (locationId) => {
    setSelectedLocation(locationId);
    const nextLocation = locations.find((item) => item.id === locationId);
    if (nextLocation?.palette) setSelectedColors(nextLocation.palette);
    setQuoteIndex(0);
  };

  const pulse = () => {
    const now = performance.now();
    if (now - lastPulseRef.current > 140) {
      setTriggerPulse((prev) => prev + 1);
      lastPulseRef.current = now;
    }
  };

  const handleMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setPointer({ x, y });
    if (!started) setStarted(true);
    pulse();
  };

  const handleTouchMove = (e) => {
    const touch = e.touches?.[0];
    if (!touch) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((touch.clientX - rect.left) / rect.width) * 100;
    const y = ((touch.clientY - rect.top) / rect.height) * 100;
    setPointer({ x, y });
    if (!started) setStarted(true);
    pulse();
  };

  return (
    <div className={`app ${isNight ? "night-mode" : "day-mode"}`}>
      <div className="container">
        <Hero />

        <IntroFlow open={showIntro} onClose={() => setShowIntro(false)} />

        <SoundEngine
          pointer={pointer}
          mood={mood}
          location={location}
          enabled={soundEnabled}
          triggerPulse={triggerPulse}
          breathingPhase={breathingPhase}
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
              isNight={isNight}
            />
          </aside>

          <WaterStage
            mood={mood}
            location={location}
            started={started}
            pointer={pointer}
            selectedColors={selectedColors}
            onMove={handleMove}
            onTouchMove={handleTouchMove}
            quote={quote}
            isNight={isNight}
            onToggleTheme={() => setIsNight((prev) => !prev)}
            onNextQuote={() => setQuoteIndex((prev) => prev + 1)}
            bursts={bursts}
            breathingActive={breathingActive}
            onToggleBreathing={() => setBreathingActive((prev) => !prev)}
            onBreathingPhaseChange={setBreathingPhase}
          />
        </main>
      </div>
    </div>
  );
}

export default App;
