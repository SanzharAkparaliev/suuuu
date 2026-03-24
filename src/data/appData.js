export const moods = [
  {
    id: "calm",
    title: "Тынч",
    description: "Жумшак жана жай толкундар",
    speed: 0.8,
    blur: 18,
    gain: 0.025,
  },
  {
    id: "anxious",
    title: "Тынчсыз",
    description: "Коюураак, тереңирээк агым",
    speed: 0.6,
    blur: 16,
    gain: 0.02,
  },
  {
    id: "energetic",
    title: "Энергиялуу",
    description: "Тез жана жандуу кыймыл",
    speed: 1.3,
    blur: 20,
    gain: 0.04,
  },
  {
    id: "dreamy",
    title: "Кыялкеч",
    description: "Сыйкырдуу, жеңил атмосфера",
    speed: 1,
    blur: 22,
    gain: 0.03,
  },
];

export const locations = [
  {
    id: "forest",
    title: "Токой",
    subtitle: "Жаратылыштын деми",
    overlay: "rgba(28, 122, 74, 0.10)",
    palette: ["#22c55e", "#10b981", "#67e8f9", "#f6c35a"],
    theme: {
      ambient: [180, 240],
      ding: 720,
      filter: 900,
    },
  },
  {
    id: "sea",
    title: "Деңиз",
    subtitle: "Толкундардын эркиндиги",
    overlay: "rgba(20, 120, 160, 0.10)",
    palette: ["#38bdf8", "#22d3ee", "#818cf8", "#f6c35a"],
    theme: {
      ambient: [200, 290],
      ding: 860,
      filter: 1200,
    },
  },
  {
    id: "desert",
    title: "Чөл",
    subtitle: "Жылуу шамал жана тынчтык",
    overlay: "rgba(180, 100, 30, 0.08)",
    palette: ["#f59e0b", "#fb923c", "#facc15", "#fde68a"],
    theme: {
      ambient: [150, 220],
      ding: 640,
      filter: 700,
    },
  },
  {
    id: "space",
    title: "Космос",
    subtitle: "Терең жана сырдуу дүйнө",
    overlay: "rgba(90, 60, 180, 0.10)",
    palette: ["#8b5cf6", "#a78bfa", "#22d3ee", "#f472b6"],
    theme: {
      ambient: [230, 340],
      ding: 980,
      filter: 1500,
    },
  },
];