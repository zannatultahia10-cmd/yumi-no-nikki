
import { useEffect, useMemo, useState, useRef } from "react";
import {
  Flower2,
  Sun,
  CloudRain,
  CloudFog,
  Moon,
  Sparkles,
  Heart,
  X,
  ChevronLeft,
  ChevronRight,
  Save,
  Sprout,
} from "lucide-react";
import "./MoodGarden.css";
import { supabase } from "./supabaseClient";


const STORAGE_KEY = "yume_mood_garden_v1";

const moods = [
  {
    id: "happy",
    name: "Happy",
    emoji: "😊",
    flower: "🌷",
    flowerName: "Pink Tulip",
    weather: "sunny",
    weatherText: "A sunny, happy day",
    color: "#f4a9c4",
    message: "Let your happiness bloom.",
  },
  {
    id: "sad",
    name: "Sad",
    emoji: "🥺",
    flower: "🪻",
    flowerName: "Blue Lavender",
    weather: "rainy",
    weatherText: "A gentle rainy day",
    color: "#9cb8e8",
    message: "Even rainy days help flowers grow.",
  },
  {
    id: "calm",
    name: "Calm",
    emoji: "😌",
    flower: "💜",
    flowerName: "Purple Lavender",
    weather: "foggy",
    weatherText: "A peaceful, misty morning",
    color: "#b9a4df",
    message: "Take a breath. You are doing fine.",
  },
  {
    id: "excited",
    name: "Excited",
    emoji: "🤩",
    flower: "🌻",
    flowerName: "Golden Sunflower",
    weather: "sunny",
    weatherText: "A bright golden day",
    color: "#f2c65d",
    message: "Your excitement makes everything shine.",
  },
  {
    id: "lonely",
    name: "Lonely",
    emoji: "🌙",
    flower: "🌼",
    flowerName: "Little Daisy",
    weather: "moonlight",
    weatherText: "A quiet moonlit night",
    color: "#c4c9e8",
    message: "You are never just one little flower.",
  },
  {
    id: "angry",
    name: "Angry",
    emoji: "😤",
    flower: "🌹",
    flowerName: "Crimson Rose",
    weather: "foggy",
    weatherText: "A cloudy day for letting go",
    color: "#df8d9b",
    message: "It's okay to feel. Give yourself time.",
  },
];

const getToday = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const readGarden = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    const parsed = saved ? JSON.parse(saved) : [];

    if (!Array.isArray(parsed)) return [];

    // Keep older entries and give them stable IDs.
    return parsed.map((entry, index) => ({
      ...entry,
      id: entry.id || `${entry.date}-${entry.mood}-${index}`,
      note: entry.note || "",
    }));
  } catch {
    return [];
  }
};

const getMood = (moodId) =>
  moods.find((mood) => mood.id === moodId);

const formatDate = (dateString) => {
  if (!dateString) return "";

  return new Date(`${dateString}T12:00:00`).toLocaleDateString(
    "en-US",
    {
      month: "long",
      day: "numeric",
      year: "numeric",
    }
  );
};

function MoodGarden() {
  const [entries, setEntries] = useState(readGarden);
  const [selectedMood, setSelectedMood] = useState("");
  const [selectedEntry, setSelectedEntry] = useState(null);
  const [note, setNote] = useState("");
const [cloudUserId, setCloudUserId] = useState(null);
const [cloudReady, setCloudReady] = useState(false);
const [syncing, setSyncing] = useState(false);
const [cloudError, setCloudError] = useState("");
const syncTimerRef = useRef(null);


  const [calendarDate, setCalendarDate] = useState(() => {
    const today = new Date();
    return new Date(today.getFullYear(), today.getMonth(), 1);
  });

  const today = getToday();

  
// Find the signed-in user and load their Mood Garden entries.
useEffect(() => {
  let active = true;

  const loadCloudEntries = async () => {
    const { data: sessionData, error: sessionError } =
      await supabase.auth.getSession();

    if (sessionError) {
      console.error("Mood Garden session error:", sessionError);
    }

    const userId = sessionData?.session?.user?.id;

    if (!active) return;

    if (!userId) {
      setCloudUserId(null);
      setCloudReady(false);
      setCloudError("Please log in to enable cloud sync.");
      return;
    }

    setCloudUserId(userId);
    setCloudReady(false);
    setCloudError("");

    const { data, error } = await supabase
      .from("yume_mood_garden_entries")
      .select("*")
      .eq("user_id", userId)
      .order("date", { ascending: true })
      .order("created_at", { ascending: true });

    if (error) {
      console.error("Mood Garden cloud load error:", error);

      if (active) {
        setCloudError("Cloud load failed. Your device backup is still available.");
      }

      return;
    }

    if (!active) return;

    if (data && data.length > 0) {
      const cloudEntries = data.map((item) => ({
        id: String(item.id),
        date: item.date,
        mood: item.mood,
        note: item.note || "",
        createdAt: item.created_at || "",
      }));

      setEntries(cloudEntries);
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(cloudEntries)
      );
    } else {
      // First-time migration from this browser's localStorage.
      const localEntries = (() => {
        try {
          const saved = JSON.parse(
            localStorage.getItem(STORAGE_KEY) || "[]"
          );
          return Array.isArray(saved) ? saved : [];
        } catch {
          return [];
        }
      })();

      if (localEntries.length > 0) {
        const rows = localEntries.map((entry) => ({
          id: String(entry.id),
          user_id: userId,
          date: entry.date,
          mood: entry.mood,
          note: entry.note || "",
          created_at: entry.createdAt || new Date().toISOString(),
          updated_at: new Date().toISOString(),
        }));

        const { error: migrationError } = await supabase
          .from("yume_mood_garden_entries")
          .upsert(rows, { onConflict: "user_id,id" });

        if (migrationError) {
          console.error("Mood Garden migration error:", migrationError);

          if (active) {
            setCloudError("Old mood entries could not be migrated.");
          }

          return;
        }

        if (!active) return;

        setEntries(localEntries);
      } else {
        setEntries([]);
      }
    }

    if (active) {
      setCloudReady(true);
      setCloudError("");
    }
  };

  loadCloudEntries();

 const {
  data: authListener,
} = supabase.auth.onAuthStateChange((event) => {
  if (event === "SIGNED_IN" || event === "SIGNED_OUT") {
    setTimeout(() => {
      if (active) {
        setCloudReady(false);
        loadCloudEntries();
      }
    }, 0);
  }
});

  return () => {
    active = false;
    authListener.subscription.unsubscribe();
  };
}, []);

// Keep a local backup and sync changes to Supabase.
useEffect(() => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));

  if (!cloudUserId || !cloudReady) return;

  if (syncTimerRef.current) {
    clearTimeout(syncTimerRef.current);
  }

  syncTimerRef.current = setTimeout(async () => {
    setSyncing(true);

    const rows = entries.map((entry) => ({
      id: String(entry.id),
      user_id: cloudUserId,
      date: entry.date,
      mood: entry.mood,
      note: entry.note || "",
      created_at: entry.createdAt || new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }));

    if (rows.length > 0) {
      const { error } = await supabase
        .from("yume_mood_garden_entries")
        .upsert(rows, { onConflict: "user_id,id" });

      if (error) {
        console.error("Mood Garden cloud sync error:", error);
        setCloudError("Some mood entries could not sync. Check your connection.");
      } else {
        setCloudError("");
      }
    }

    setSyncing(false);
  }, 500);

  return () => {
    if (syncTimerRef.current) {
      clearTimeout(syncTimerRef.current);
    }
  };
}, [entries, cloudUserId, cloudReady]);


  const todayEntries = entries
    .filter((entry) => entry.date === today)
    .sort((a, b) =>
      (a.createdAt || "").localeCompare(b.createdAt || "")
    );

  const todayEntry = todayEntries[todayEntries.length - 1];

  const currentMood = getMood(
    selectedEntry?.mood ||
      todayEntry?.mood ||
      selectedMood
  );

  const weather = currentMood?.weather || "sunny";

  const sortedEntries = useMemo(
    () =>
      [...entries].sort((a, b) => {
        const dateOrder = a.date.localeCompare(b.date);

        if (dateOrder !== 0) return dateOrder;

        return (a.createdAt || "").localeCompare(
          b.createdAt || ""
        );
      }),
    [entries]
  );

  // Add a new flower without replacing today's previous moods.
  const plantFlower = () => {
    if (!selectedMood) return;

    const mood = getMood(selectedMood);

    if (!mood) return;

    const newEntry = {
      id: `${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 8)}`,
      date: today,
      mood: mood.id,
      note: "",
      createdAt: new Date().toISOString(),
    };

    setEntries((current) => [...current, newEntry]);

    setSelectedEntry(newEntry);
    setNote("");
  };

  const openEntry = (entry) => {
    setSelectedEntry(entry);
    setNote(entry.note || "");
  };

  const closeEntry = () => {
    setSelectedEntry(null);
    setNote("");
  };

  // Update only the selected flower's note.
  const saveNote = () => {
    if (!selectedEntry) return;

    setEntries((current) =>
      current.map((entry) =>
        entry.id === selectedEntry.id
          ? { ...entry, note }
          : entry
      )
    );

    setSelectedEntry((current) =>
      current ? { ...current, note } : null
    );
  };

  const changeMonth = (amount) => {
    setCalendarDate((current) =>
      new Date(
        current.getFullYear(),
        current.getMonth() + amount,
        1
      )
    );
  };

  const monthLabel = calendarDate.toLocaleDateString(
    "en-US",
    {
      month: "long",
      year: "numeric",
    }
  );

  const firstDay = new Date(
    calendarDate.getFullYear(),
    calendarDate.getMonth(),
    1
  ).getDay();

  const daysInMonth = new Date(
    calendarDate.getFullYear(),
    calendarDate.getMonth() + 1,
    0
  ).getDate();

  const calendarCells = [
    ...Array(firstDay).fill(null),
    ...Array.from(
      { length: daysInMonth },
      (_, index) => index + 1
    ),
  ];

  const getEntriesForDay = (day) => {
    if (!day) return [];

    const month = String(
      calendarDate.getMonth() + 1
    ).padStart(2, "0");

    const date = String(day).padStart(2, "0");

    const key = `${calendarDate.getFullYear()}-${month}-${date}`;

    return entries
      .filter((entry) => entry.date === key)
      .sort((a, b) =>
        (a.createdAt || "").localeCompare(
          b.createdAt || ""
        )
      );
  };

  // Mood streak counts consecutive calendar days, not check-ins.
  const recordedDates = [
    ...new Set(entries.map((entry) => entry.date)),
  ].sort();

  const getMoodStreak = () => {
    if (recordedDates.length === 0) return 0;

    const dateSet = new Set(recordedDates);
    const cursor = new Date(`${today}T12:00:00`);

    if (!dateSet.has(today)) {
      cursor.setDate(cursor.getDate() - 1);

      const yesterday = [
        cursor.getFullYear(),
        String(cursor.getMonth() + 1).padStart(2, "0"),
        String(cursor.getDate()).padStart(2, "0"),
      ].join("-");

      if (!dateSet.has(yesterday)) return 0;
    }

    let streak = 0;

    while (true) {
      const key = [
        cursor.getFullYear(),
        String(cursor.getMonth() + 1).padStart(2, "0"),
        String(cursor.getDate()).padStart(2, "0"),
      ].join("-");

      if (!dateSet.has(key)) break;

      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    }

    return streak;
  };

  const moodCounts = moods.map((mood) => ({
    ...mood,
    count: entries.filter(
      (entry) => entry.mood === mood.id
    ).length,
  }));

  const dominantMood = [...moodCounts].sort(
    (a, b) => b.count - a.count
  )[0];

  const moodStreak = getMoodStreak();

  const reflectionText =
    entries.length === 0
      ? "Your emotional story is waiting to bloom. Start with a little check-in."
      : `${dominantMood.name} has appeared ${dominantMood.count} time${
          dominantMood.count === 1 ? "" : "s"
        } in your garden. Every feeling deserves kindness, and your mood history is a reminder of what you have experienced.`;

  const weatherIcon = () => {
    if (weather === "rainy") return <CloudRain />;
    if (weather === "foggy") return <CloudFog />;
    if (weather === "moonlight") return <Moon />;

    return <Sun />;
  };

  const weatherClass = `weather-${weather}`;

  return (
    <main className="mood-garden-page">
      <div className="mg-header">
        <div className="mg-heading">
          <span className="mg-eyebrow">
            <Sparkles size={14} /> A LITTLE PLACE FOR YOUR FEELINGS
          </span>

          <h1>My Mood Garden</h1>

          <p>
            Every feeling deserves a place to bloom.
            <br />
            Plant a flower for the way you feel today.
          </p>
        </div>

        <div className="mg-header-flower">🌸</div>
      </div>

      <section className={`mg-garden-scene ${weatherClass}`}>
        <div className="mg-scene-sun">
          {weather === "moonlight" ? "🌙" : "☀️"}
        </div>

        <div className="mg-weather-label">
          {weatherIcon()}
          <span>
            {currentMood?.weatherText ||
              "A lovely day in your garden"}
          </span>
        </div>

        <div className="mg-cloud mg-cloud-one">☁️</div>
        <div className="mg-cloud mg-cloud-two">☁️</div>

        <div className="mg-butterfly butterfly-one">🦋</div>
        <div className="mg-butterfly butterfly-two">🦋</div>

        <div className="mg-firefly firefly-one" />
        <div className="mg-firefly firefly-two" />
        <div className="mg-firefly firefly-three" />

        {weather === "rainy" && (
          <div className="mg-rain" aria-hidden="true">
            {Array.from({ length: 18 }, (_, index) => (
              <span
                key={index}
                style={{ left: `${index * 5.5}%` }}
              />
            ))}
          </div>
        )}

        <div className="mg-garden-intro">
          <span>YOUR LITTLE UNIVERSE</span>

          <h2>
            {entries.length
              ? "Look how your garden grows!"
              : "A new little beginning"}
          </h2>

          <p>
            {entries.length
              ? "Every flower holds a piece of your story."
              : "Your first flower is waiting to bloom."}
          </p>
        </div>

        <div className="mg-flower-field">
          {sortedEntries.length === 0 ? (
            <div className="mg-empty-garden">
              <div className="mg-empty-flower">🌱</div>
              <p>Your first flower will grow here.</p>
            </div>
          ) : (
            sortedEntries.map((entry, index) => {
              const mood = getMood(entry.mood);

              if (!mood) return null;

              return (
                <button
                  type="button"
                  className="mg-grown-flower"
                  key={entry.id}
                  style={{
                    "--flower-color": mood.color,
                    "--flower-delay": `${index * 0.08}s`,
                    "--flower-height": `${
                      72 + ((index * 29) % 65)
                    }px`,
                  }}
                  onClick={() => openEntry(entry)}
                  title={`${mood.name} — ${formatDate(
                    entry.date
                  )}`}
                >
                  <span className="mg-flower-emoji">
                    {mood.flower}
                  </span>

                  <span className="mg-flower-stem" />
                  <span className="mg-flower-leaf left" />
                  <span className="mg-flower-leaf right" />

                  <span className="mg-flower-date">
                    {new Date(
                      `${entry.date}T12:00:00`
                    ).toLocaleDateString("en-US", {
                      day: "numeric",
                      month: "short",
                    })}
                  </span>
                </button>
              );
            })
          )}
        </div>

        <div className="mg-grass-ground" />

        <div className="mg-garden-hint">
          <Sprout size={14} />
          Click any flower to revisit that feeling
        </div>
      </section>

      <section className="mg-plant-section">
        <div className="mg-section-heading">
          <span className="mg-section-kicker">
            A MOMENT WITH YOURSELF
          </span>

          <div className="mg-cloud-status">
  {syncing ? (
    <>☁️ Syncing your garden...</>
  ) : cloudError ? (
    <>⚠️ {cloudError}</>
  ) : cloudReady ? (
    <>☁️ Your garden is synced to the cloud</>
  ) : (
    <>☁️ Connecting to your cloud garden...</>
  )}
</div>

          <h2>How are you feeling today?</h2>

          <p>Choose the feeling that speaks to your heart.</p>
        </div>

        <div className="mg-mood-options">
          {moods.map((mood) => (
            <button
              type="button"
              key={mood.id}
              className={`mg-mood-option ${
                selectedMood === mood.id ? "active" : ""
              }`}
              onClick={() => setSelectedMood(mood.id)}
              style={{ "--mood-color": mood.color }}
            >
              <span className="mg-mood-emoji">
                {mood.emoji}
              </span>

              <span>{mood.name}</span>
            </button>
          ))}
        </div>

        {selectedMood && (
          <div className="mg-selected-message">
            <span>{getMood(selectedMood).flower}</span>

            <div>
              <strong>
                {getMood(selectedMood).flowerName} is ready to bloom!
              </strong>

              <p>{getMood(selectedMood).message}</p>
            </div>
          </div>
        )}

        <button
          type="button"
          className="mg-plant-button"
          onClick={plantFlower}
          disabled={!selectedMood}
        >
          <Flower2 size={19} />

          {todayEntries.length > 0
            ? "Plant Another Flower"
            : "Plant Today's First Flower"}

          <Sparkles size={16} />
        </button>

        {todayEntries.length > 0 && (
          <p className="mg-already-planted">
            <Heart size={13} />

            You have planted {todayEntries.length} flower
            {todayEntries.length === 1 ? "" : "s"} today.
          </p>
        )}
      </section>

      {/* Emotional Reflection */}
      <section className="mg-reflection-section">
        <div className="mg-section-heading">
          <span className="mg-section-kicker">
            YOUR HEART'S LITTLE JOURNEY
          </span>

          <h2>Emotional Reflection</h2>

          <p>Look back at the feelings you have collected.</p>
        </div>

        <div className="mg-reflection-grid">
          <div className="mg-reflection-card">
            <span>🔥</span>
            <strong>{moodStreak} days</strong>
            <small>Current mood streak</small>
          </div>

          <div className="mg-reflection-card">
            <span>🌷</span>
            <strong>{entries.length}</strong>
            <small>Total mood check-ins</small>
          </div>

          <div className="mg-reflection-card">
            <span>
              {entries.length ? dominantMood.emoji : "💗"}
            </span>

            <strong>
              {entries.length ? dominantMood.name : "Not yet"}
            </strong>

            <small>Most recorded feeling</small>
          </div>
        </div>

        <div className="mg-reflection-note">
          <Sparkles size={20} />
          <p>{reflectionText}</p>
        </div>

        <div className="mg-mood-stat-list">
          {moodCounts.map((mood) => (
            <div className="mg-mood-stat" key={mood.id}>
              <span>
                {mood.emoji} {mood.name}
              </span>

              <div className="mg-mood-stat-track">
                <div
                  style={{
                    width: `${
                      entries.length
                        ? (mood.count / entries.length) * 100
                        : 0
                    }%`,
                    background: mood.color,
                  }}
                />
              </div>

              <strong>{mood.count}</strong>
            </div>
          ))}
        </div>
      </section>

      <section className="mg-memory-section">
        <div className="mg-section-heading">
          <span className="mg-section-kicker">
            YOUR LITTLE COLLECTION
          </span>

          <h2>Growing Memories</h2>

          <p>
            Every flower is a moment you lived and a feeling you felt.
          </p>
        </div>

        <div className="mg-memory-stats">
          <div>
            <span className="mg-stat-icon">🌸</span>
            <strong>{entries.length}</strong>
            <small>Flowers grown</small>
          </div>

          <div>
            <span className="mg-stat-icon">💌</span>
            <strong>
              {entries.filter((entry) => entry.note?.trim()).length}
            </strong>
            <small>Memories written</small>
          </div>

          <div>
            <span className="mg-stat-icon">🌱</span>
            <strong>
              {new Set(entries.map((entry) => entry.mood)).size}
            </strong>
            <small>Feelings explored</small>
          </div>
        </div>

        {entries.length > 0 ? (
          <div className="mg-memory-list">
            {[...sortedEntries]
              .reverse()
              .slice(0, 5)
              .map((entry) => {
                const mood = getMood(entry.mood);

                if (!mood) return null;

                return (
                  <button
                    type="button"
                    className="mg-memory-item"
                    key={entry.id}
                    onClick={() => openEntry(entry)}
                  >
                    <span className="mg-memory-flower">
                      {mood.flower}
                    </span>

                    <span className="mg-memory-info">
                      <strong>{mood.name} day</strong>
                      <small>{formatDate(entry.date)}</small>
                    </span>

                    <span className="mg-memory-arrow">↗</span>
                  </button>
                );
              })}
          </div>
        ) : (
          <div className="mg-no-memories">
            Your memories will appear here as your garden grows. 🌷
          </div>
        )}
      </section>

      {/* Mood Calendar */}
      <section className="mg-calendar-section">
        <div className="mg-section-heading">
          <span className="mg-section-kicker">
            A JOURNEY THROUGH YOUR FEELINGS
          </span>

          <h2>Mood Calendar</h2>

          <p>Little flowers mark the moods you recorded.</p>
        </div>

        <div className="mg-calendar">
          <div className="mg-calendar-header">
            <button
              type="button"
              onClick={() => changeMonth(-1)}
              aria-label="Previous month"
            >
              <ChevronLeft size={19} />
            </button>

            <h3>{monthLabel}</h3>

            <button
              type="button"
              onClick={() => changeMonth(1)}
              aria-label="Next month"
            >
              <ChevronRight size={19} />
            </button>
          </div>

          <div className="mg-calendar-grid">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(
              (day) => (
                <div className="mg-calendar-weekday" key={day}>
                  {day}
                </div>
              )
            )}

            {calendarCells.map((day, index) => {
              const dayEntries = getEntriesForDay(day);

              const entry = dayEntries[dayEntries.length - 1];
              const mood = entry ? getMood(entry.mood) : null;

              const isToday =
                day &&
                `${calendarDate.getFullYear()}-${String(
                  calendarDate.getMonth() + 1
                ).padStart(2, "0")}-${String(day).padStart(2, "0")}` ===
                  today;

              return (
                <button
                  type="button"
                  key={`${day || "blank"}-${index}`}
                  className={`mg-calendar-day ${
                    !day ? "empty" : ""
                  } ${isToday ? "today" : ""} ${
                    dayEntries.length > 0 ? "has-entry" : ""
                  }`}
                  disabled={!dayEntries.length}
                  onClick={() => entry && openEntry(entry)}
                  title={
                    entry && mood
                      ? `${dayEntries.length} mood check-in(s) — ${formatDate(
                          entry.date
                        )}`
                      : ""
                  }
                  style={
                    mood
                      ? { "--day-color": mood.color }
                      : undefined
                  }
                >
                  {day && <span>{day}</span>}

                  {dayEntries.length > 0 && (
                    <small className="mg-calendar-flowers">
                      {dayEntries.slice(0, 3).map((item) => (
                        <span key={item.id}>
                          {getMood(item.mood)?.flower}
                        </span>
                      ))}

                      {dayEntries.length > 3 && (
                        <span>+{dayEntries.length - 3}</span>
                      )}
                    </small>
                  )}
                </button>
              );
            })}
          </div>

          <div className="mg-calendar-legend">
            <span><i /> Mood recorded</span>
            <span><b /> Today</span>
          </div>
        </div>
      </section>

      <footer className="mg-footer">
        <span>🌷</span>
        <p>Be gentle with yourself. You are still growing.</p>
        <span>🌷</span>
      </footer>

      {/* Flower memory modal */}
      {selectedEntry && (
        <div
          className="mg-modal-backdrop"
          onClick={closeEntry}
        >
          <div
            className="mg-entry-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              className="mg-modal-close"
              onClick={closeEntry}
              aria-label="Close"
            >
              <X size={19} />
            </button>

            {getMood(selectedEntry.mood) && (
              <>
                <div className="mg-modal-flower">
                  {getMood(selectedEntry.mood).flower}
                </div>

                <span className="mg-section-kicker">
                  A FLOWER FROM YOUR GARDEN
                </span>

                <h2>
                  {getMood(selectedEntry.mood).name} Day
                </h2>

                <p className="mg-modal-date">
                  {formatDate(selectedEntry.date)}
                </p>

                <div className="mg-modal-mood">
                  {getMood(selectedEntry.mood).emoji}
                  <span>
                    {getMood(selectedEntry.mood).flowerName}
                  </span>
                </div>

                <label htmlFor="mg-diary-note">
                  Your little memory
                </label>

                <textarea
                  id="mg-diary-note"
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  placeholder="Write something about this moment..."
                  rows={4}
                />

                <button
                  type="button"
                  className="mg-save-note"
                  onClick={saveNote}
                >
                  <Save size={16} />
                  Save memory
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </main>
  );
}

export default MoodGarden;
