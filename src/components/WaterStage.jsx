import { useMemo, useRef, useState } from "react";
import WaterCanvas from "./WaterCanvas";
import ControlBar from "./ControlBar";
import BreathingGuide from "./BreathingGuide";
import useFullscreen from "../hooks/useFullscreen";

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

function safeFileNamePart(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replaceAll(/\s+/g, "-")
    .replaceAll(/[^a-z0-9а-яё_-]+/gi, "")
    .slice(0, 40);
}

function WaterStage({
  mood,
  location,
  started,
  pointer,
  onMove,
  onTouchMove,
  selectedColors,
  quote,
  isNight,
  onToggleTheme,
  onNextQuote,
  bursts,
  breathingActive,
  onToggleBreathing,
  onBreathingPhaseChange,
}) {
  const stageRef = useRef(null);
  const { isFullscreen, toggleFullscreen } = useFullscreen(stageRef);
  const [isRecording, setIsRecording] = useState(false);
  const [lastCapture, setLastCapture] = useState(null);
  const [saving, setSaving] = useState(false);

  const captureBaseName = useMemo(() => {
    const moodPart = safeFileNamePart(mood?.id || mood?.title);
    const locPart = safeFileNamePart(location?.id || location?.title);
    return `zhivaya-voda_${locPart || "location"}_${moodPart || "mood"}`;
  }, [mood, location]);

  const getCanvas = () => {
    const host = stageRef.current;
    if (!host) return null;
    return host.querySelector("canvas");
  };

  const captureScreenshot = async () => {
    const canvas = getCanvas();
    if (!canvas) return null;
    const blob = await new Promise((resolve) =>
      canvas.toBlob(resolve, "image/png"),
    );
    if (!blob) return null;
    const filename = `${captureBaseName}_${Date.now()}.png`;
    return { kind: "image", blob, filename, mime: "image/png" };
  };

  const recordShortVideo = async (durationMs = 6000) => {
    const canvas = getCanvas();
    if (!canvas || !canvas.captureStream || !window.MediaRecorder) return null;

    const stream = canvas.captureStream(30);
    const candidates = [
      "video/webm;codecs=vp9",
      "video/webm;codecs=vp8",
      "video/webm",
    ];
    const mimeType =
      candidates.find((t) => MediaRecorder.isTypeSupported(t)) || "";

    const recorder = new MediaRecorder(
      stream,
      mimeType ? { mimeType } : undefined,
    );
    const chunks = [];

    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };

    const stopped = new Promise((resolve) => {
      recorder.onstop = () => resolve();
    });

    recorder.start(250);
    await new Promise((r) => setTimeout(r, durationMs));
    recorder.stop();
    await stopped;

    stream.getTracks().forEach((t) => t.stop());

    const blob = new Blob(chunks, { type: recorder.mimeType || "video/webm" });
    if (!blob.size) return null;
    const filename = `${captureBaseName}_${Date.now()}.webm`;
    return { kind: "video", blob, filename, mime: blob.type || "video/webm" };
  };

  const handleSave = async () => {
    if (saving) return;
    setSaving(true);
    try {
      setIsRecording(true);
      const video = await recordShortVideo(6500);
      setIsRecording(false);

      if (video) {
        setLastCapture(video);
        downloadBlob(video.blob, video.filename);
        return;
      }

      const shot = await captureScreenshot();
      if (!shot) return;
      setLastCapture(shot);
      downloadBlob(shot.blob, shot.filename);
    } finally {
      setIsRecording(false);
      setSaving(false);
    }
  };

  const handleShare = async () => {
    const capture = lastCapture || (await captureScreenshot());
    if (!capture) return;

    setLastCapture(capture);

    try {
      const file = new File([capture.blob], capture.filename, {
        type: capture.mime,
      });
      const canShareFile = !!navigator.canShare?.({ files: [file] });

      if (navigator.share && canShareFile) {
        await navigator.share({
          title: "ЖИВАЯ ВОДА",
          text: "Моя сессия «Живая вода».",
          files: [file],
        });
        return;
      }
    } catch {
      // ignore and fallback to download
    }

    downloadBlob(capture.blob, capture.filename);
  };

  const accentColor = selectedColors[1] || selectedColors[0] || "#22d3ee";

  return (
    <section className="stage-shell">
      <div className="tablet-frame">
        <section
          ref={stageRef}
          className={`stage card ${isFullscreen ? "fullscreen-stage" : ""}`}
          onMouseMove={onMove}
          onClick={onMove}
          onTouchMove={onTouchMove}
          onTouchStart={onTouchMove}
        >
          <div
            className="location-tint"
            style={{ background: location.overlay }}
          />

          <WaterCanvas
            colors={selectedColors}
            mood={mood}
            pointer={pointer}
            isActive={started}
            bursts={bursts}
            isNight={isNight}
          />

          <div
            className="cursor-glow"
            style={{ left: `${pointer.x}%`, top: `${pointer.y}%` }}
          />

          <div className="floating-notes">
            <span className="note n1">♪</span>
            <span className="note n2">♫</span>
            <span className="note n3">♬</span>
            <span className="note n4">♪</span>
            <span className="note n5">♫</span>
          </div>

          <BreathingGuide
            active={breathingActive}
            onPhaseChange={onBreathingPhaseChange}
            accentColor={accentColor}
          />

          <ControlBar
            isFullscreen={isFullscreen}
            onToggleFullscreen={toggleFullscreen}
            isNight={isNight}
            onToggleTheme={onToggleTheme}
            onNextQuote={onNextQuote}
            breathingActive={breathingActive}
            onToggleBreathing={onToggleBreathing}
            sessionStarted={started}
          />

          <div className="stage-content">
            <div>
              <p className="stage-label">КЕРЕМЕТ СҮРӨТ ЖАСАДЫҢ!</p>
              <h2>{location.title}</h2>
              <p className="stage-text">
                {mood.title} маанайы үчүн ылайыкташкан агым. Түстөр биригип,
                жарык жол сыяктуу жандуу композиция түзөт.
              </p>

              <div className="chips">
                <span>{mood.title}</span>
                <span>{location.subtitle}</span>
                <span>{started ? "Сессия башталды" : "Тийип баштаңыз"}</span>
              </div>
            </div>

            <div className="bottom-block">
              <blockquote>{quote}</blockquote>

              <div className="music-notes">
                <span>♪</span>
                <span>♫</span>
                <span>♬</span>
                <span>♪</span>
              </div>

              <div className="actions">
                <button
                  type="button"
                  className="primary-btn"
                  onClick={handleSave}
                  disabled={saving}
                  aria-busy={saving}
                >
                  {isRecording ? "Жазуу..." : "Сактоо"}
                </button>
                <button
                  type="button"
                  className="secondary-btn"
                  onClick={handleShare}
                  disabled={saving}
                >
                  Бөлүшүү
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>
    </section>
  );
}

export default WaterStage;
