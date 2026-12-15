
import { useEffect, useState } from "react";
import "./EmotionBottles.css";

const STORAGE_KEY = "yume_emotion_bottles";

const moods = [
  { id: "happy", name: "Happiness", emoji: "♡", color: "#e99bb4", soft: "#fbe5ed" },
  { id: "sad", name: "Sadness", emoji: "☂", color: "#86a9d5", soft: "#e4effb" },
  { id: "excited", name: "Excitement", emoji: "✧", color: "#e9bd65", soft: "#fbf0d5" },
  { id: "anxious", name: "Anxiety", emoji: "〰", color: "#a99acb", soft: "#eee8f8" },
  { id: "peaceful", name: "Peaceful", emoji: "☁", color: "#8eae85", soft: "#e8f1e4" },
  { id: "angry", name: "Anger", emoji: "火", color: "#df9276", soft: "#fae8df" },
  { id: "lonely", name: "Lonely", emoji: "☆", color: "#9a9bbd", soft: "#ececf5" },
  { id: "grateful", name: "Grateful", emoji: "✿", color: "#d4a66e", soft: "#f7eddf" },
];

function getSavedBottles() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : [];
  } catch {
    return [];
  }
}

function formatDate(date) {
  return new Date(date).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}
function localDateKey(date) {
  const value = new Date(date);
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, "0");
  const day = String(value.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getMonthKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function getWeekDays() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const mondayOffset = (today.getDay() + 6) % 7;
  const monday = new Date(today);
  monday.setDate(today.getDate() - mondayOffset);

  return ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(
    (name, index) => {
      const date = new Date(monday);
      date.setDate(monday.getDate() + index);

      return {
        name,
        date,
        key: localDateKey(date),
      };
    }
  );
}

export default function EmotionBottles() {
  const [bottles, setBottles] = useState(getSavedBottles);
  const [selectedMood, setSelectedMood] = useState("happy");
  const [feelingText, setFeelingText] = useState("");
  const [bottleTitle, setBottleTitle] = useState("");
  const [openedBottle, setOpenedBottle] = useState(null);
  const [showCreate, setShowCreate] = useState(false);
  const [filter, setFilter] = useState("all");
const [selectedMonth, setSelectedMonth] = useState(getMonthKey());


  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(bottles));
  }, [bottles]);

  const currentMood = moods.find((mood) => mood.id === selectedMood);
const weekDays = getWeekDays();

const weeklyBottles = bottles.filter((bottle) =>
  weekDays.some((day) => day.key === localDateKey(bottle.date))
);

const monthBottles = bottles.filter(
  (bottle) => localDateKey(bottle.date).slice(0, 7) === selectedMonth
);

const monthMoodStats = moods
  .map((mood) => ({
    ...mood,
    count: monthBottles.filter((bottle) => bottle.mood === mood.id).length,
  }))
  .sort((a, b) => b.count - a.count);

const topMonthMood = monthMoodStats.find((mood) => mood.count > 0);

const monthLabel = new Date(`${selectedMonth}-01T12:00:00`).toLocaleDateString(
  "en-US",
  {
    month: "long",
    year: "numeric",
  }
);

function changeMonth(amount) {
  const [year, month] = selectedMonth.split("-").map(Number);
  const next = new Date(year, month - 1 + amount, 1);

  setSelectedMonth(getMonthKey(next));
}
  function saveBottle(event) {
    event.preventDefault();

    if (!feelingText.trim()) return;

    const newBottle = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      mood: selectedMood,
      title: bottleTitle.trim() || currentMood.name,
      text: feelingText.trim(),
      date: new Date().toISOString(),
      color: currentMood.color,
      soft: currentMood.soft,
    };

    setBottles((previous) => [newBottle, ...previous]);
    setFeelingText("");
    setBottleTitle("");
    setShowCreate(false);
  }

  function deleteBottle(id) {
    setBottles((previous) => previous.filter((bottle) => bottle.id !== id));
    setOpenedBottle(null);
  }

  const visibleBottles =
    filter === "all"
      ? bottles
      : bottles.filter((bottle) => bottle.mood === filter);

  return (
    <section className="emotion-page">
      <header className="emotion-header">
        <div>
          <span className="emotion-eyebrow">A LITTLE COLLECTION OF FEELINGS</span>
          <h1>Emotion Bottles</h1>
          <p>Every feeling deserves a little place to stay.</p>
        </div>

        <button
          className="emotion-create-button"
          onClick={() => setShowCreate(true)}
        >
          <span>＋</span> Save a feeling
        </button>
      </header>

      <div className="emotion-intro">
        <div className="emotion-intro-icon">♡</div>
        <div>
          <h3>Your feelings are safe here</h3>
          <p>
            Collect little pieces of your days. Choose a feeling, write what is
            on your mind, and keep it inside a bottle.
          </p>
        </div>
        <div className="emotion-total">
          <strong>{bottles.length}</strong>
          <span>{bottles.length === 1 ? "bottle" : "bottles"} saved</span>
        </div>
      </div>

      {/* WEEKLY MOOD CALENDAR */}
<section className="emotion-insight-section">
  <div className="emotion-insight-heading">
    <span className="emotion-eyebrow">YOUR LITTLE EMOTIONAL JOURNEY</span>
    <h2>A week in feelings</h2>
    <p>Every little symbol marks a feeling you saved that day.</p>
  </div>

  <div className="emotion-week-calendar">
    {weekDays.map((day) => {
      const dayBottles = weeklyBottles.filter(
        (bottle) => localDateKey(bottle.date) === day.key
      );

      const dayMood = dayBottles.length
        ? moods.find((mood) => mood.id === dayBottles[0].mood) || moods[0]
        : null;

      const isToday = day.key === localDateKey(new Date());

      return (
        <div
          key={day.key}
          className={`emotion-week-day ${isToday ? "today" : ""}`}
        >
          <span className="emotion-weekday-name">{day.name}</span>
          <span className="emotion-weekday-date">
            {day.date.getDate()}
          </span>

          <span
            className={`emotion-weekday-mood ${
              dayMood ? "has-mood" : ""
            }`}
            style={
              dayMood
                ? {
                    "--day-mood-color": dayMood.color,
                    "--day-mood-soft": dayMood.soft,
                  }
                : {}
            }
            title={dayMood?.name || "No saved feeling"}
          >
            {dayMood ? dayMood.emoji : "·"}
          </span>

          <span className="emotion-weekday-count">
            {dayBottles.length
              ? `${dayBottles.length} ${
                  dayBottles.length === 1 ? "bottle" : "bottles"
                }`
              : "—"}
          </span>
        </div>
      );
    })}
  </div>

  <div className="emotion-week-summary">
    <span>{weeklyBottles.length} feelings saved this week</span>
    <span>
      {new Set(
        weeklyBottles.map((bottle) => localDateKey(bottle.date))
      ).size} days recorded
    </span>
  </div>
</section>

{/* MOOD STATISTICS */}
<section className="emotion-insight-section">
  <div className="emotion-insight-heading">
    <span className="emotion-eyebrow">GENTLE PATTERNS, NO JUDGEMENT</span>
    <h2>Your mood statistics</h2>
    <p>See which feelings have visited your collection most often.</p>
  </div>

  {bottles.length === 0 ? (
    <div className="emotion-insight-empty">
      Your mood statistics will bloom after you save your first feeling. ♡
    </div>
  ) : (
    <div className="emotion-statistics-grid">
      {moods.map((mood) => {
        const count = bottles.filter(
          (bottle) => bottle.mood === mood.id
        ).length;

        const percentage = Math.round(
          (count / bottles.length) * 100
        );

        return (
          <div className="emotion-stat-row" key={mood.id}>
            <span
              className="emotion-stat-emoji"
              style={{ color: mood.color }}
            >
              {mood.emoji}
            </span>

            <span className="emotion-stat-name">{mood.name}</span>

            <span className="emotion-stat-track">
              <span
                style={{
                  width: `${percentage}%`,
                  background: mood.color,
                }}
              />
            </span>

            <span className="emotion-stat-value">
              {count} · {percentage}%
            </span>
          </div>
        );
      })}
    </div>
  )}
</section>

{/* MONTHLY EMOTIONAL REFLECTION */}
<section className="emotion-insight-section">
  <div className="emotion-insight-heading">
    <span className="emotion-eyebrow">A MOMENT TO LOOK BACK</span>
    <h2>Monthly emotional reflection</h2>
    <p>A small look at the feelings you chose to keep.</p>
  </div>

  <div className="emotion-month-picker">
    <button
      type="button"
      onClick={() => changeMonth(-1)}
    >
      ‹
    </button>

    <strong>{monthLabel}</strong>

    <button
      type="button"
      onClick={() => changeMonth(1)}
    >
      ›
    </button>

    <input
      type="month"
      value={selectedMonth}
      onChange={(event) => setSelectedMonth(event.target.value)}
    />
  </div>

  {monthBottles.length === 0 ? (
    <div className="emotion-reflection-note">
      <span>♡</span>
      <p>
        No bottles were saved in {monthLabel}. Every month has its own
        story; you can begin a new page whenever you're ready.
      </p>
    </div>
  ) : (
    <div className="emotion-reflection-content">
      <div className="emotion-reflection-stat">
        <strong>{monthBottles.length}</strong>
        <span>feelings kept this month</span>
      </div>

      <div className="emotion-reflection-stat">
        <strong>
          {new Set(
            monthBottles.map((bottle) => localDateKey(bottle.date))
          ).size}
        </strong>
        <span>days you checked in</span>
      </div>

      <div className="emotion-reflection-quote">
        <span className="emotion-reflection-flower">✿</span>

        <div>
          <span className="emotion-eyebrow">
            A FEELING THAT VISITED MOST
          </span>

          <h3 style={{ color: topMonthMood?.color }}>
            {topMonthMood?.emoji} {topMonthMood?.name}
          </h3>

          <p>
            You saved this feeling {topMonthMood?.count}{" "}
            {topMonthMood?.count === 1 ? "time" : "times"} this month.
            Let every emotion have room; this is simply a reflection,
            not a score.
          </p>
        </div>
      </div>
    </div>
  )}
</section>

{/* MOOD-BASED BOTTLE COLLECTION */}
<section className="emotion-bottle-collection-section">
  <div className="emotion-collection-heading">
    <div>
      <span className="emotion-eyebrow">YOUR MOOD-BASED COLLECTION</span>
      <h2>Bottles by feeling</h2>
    </div>

    <span className="emotion-count">
      {bottles.length} memories
    </span>
  </div>

  <div className="emotion-mood-collection">
    {moods.map((mood) => {
      const count = bottles.filter(
        (bottle) => bottle.mood === mood.id
      ).length;

      return (
        <button
          type="button"
          key={mood.id}
          className={`emotion-mood-collection-card ${
            filter === mood.id ? "active" : ""
          }`}
          onClick={() =>
            setFilter(filter === mood.id ? "all" : mood.id)
          }
          style={{
            "--collection-color": mood.color,
            "--collection-soft": mood.soft,
          }}
        >
          <span className="emotion-mini-bottle">
            <span>{mood.emoji}</span>
          </span>

          <span className="emotion-mood-collection-name">
            {mood.name}
          </span>

          <span className="emotion-mood-collection-count">
            {count} {count === 1 ? "bottle" : "bottles"}
          </span>
        </button>
      );
    })}
  </div>
</section>

      <div className="emotion-collection-heading">
        <div>
          <span className="emotion-eyebrow">YOUR PRIVATE COLLECTION</span>
          <h2>The feeling shelf</h2>
        </div>
        <span className="emotion-count">{visibleBottles.length} memories</span>
      </div>

      <div className="emotion-filters">
        <button
          className={filter === "all" ? "active" : ""}
          onClick={() => setFilter("all")}
        >
          All feelings
        </button>
        {moods.map((mood) => (
          <button
            key={mood.id}
            className={filter === mood.id ? "active" : ""}
            onClick={() => setFilter(mood.id)}
          >
            <span style={{ color: mood.color }}>{mood.emoji}</span>
            {mood.name}
          </button>
        ))}
      </div>

      {visibleBottles.length === 0 ? (
        <div className="emotion-empty">
          <div className="emotion-empty-bottle">♡</div>
          <h3>Your shelf is waiting</h3>
          <p>
            Your first feeling bottle is waiting to be made. Save a little
            memory from today.
          </p>
          <button onClick={() => setShowCreate(true)}>
            Create your first bottle
          </button>
        </div>
      ) : (
        <div className="emotion-bottle-grid">
          {visibleBottles.map((bottle) => {
            const mood = moods.find((item) => item.id === bottle.mood) || moods[0];

            return (
              <button
                className="emotion-bottle-card"
                key={bottle.id}
                onClick={() => setOpenedBottle(bottle)}
                style={{ "--bottle-color": mood.color, "--bottle-soft": mood.soft }}
              >
                <span className="emotion-card-date">
                  {formatDate(bottle.date)}
                </span>

                <span className="emotion-bottle-illustration">
                  <span className="emotion-bottle-cork" />
                  <span className="emotion-bottle-neck" />
                  <span className="emotion-bottle-glass">
                    <span className="emotion-bottle-liquid" />
                    <span className="emotion-bottle-shine" />
                    <span className="emotion-bottle-heart">{mood.emoji}</span>
                  </span>
                </span>

                <span className="emotion-card-title">{bottle.title}</span>
                <span className="emotion-card-mood">{mood.name}</span>
                <span className="emotion-card-preview">
                  {bottle.text.slice(0, 65)}
                  {bottle.text.length > 65 ? "…" : ""}
                </span>
                <span className="emotion-card-open">Open bottle ↗</span>
              </button>
            );
          })}
        </div>
      )}

      {showCreate && (
        <div className="emotion-modal-backdrop" onClick={() => setShowCreate(false)}>
          <form
            className="emotion-create-modal"
            onSubmit={saveBottle}
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              className="emotion-modal-close"
              onClick={() => setShowCreate(false)}
            >
              ×
            </button>

            <span className="emotion-eyebrow">A NEW LITTLE MEMORY</span>
            <h2>What are you feeling today?</h2>
            <p className="emotion-modal-subtitle">
              Choose the color that feels closest to your heart.
            </p>

            <div className="emotion-mood-grid">
              {moods.map((mood) => (
                <button
                  type="button"
                  key={mood.id}
                  className={`emotion-mood-option ${
                    selectedMood === mood.id ? "selected" : ""
                  }`}
                  onClick={() => setSelectedMood(mood.id)}
                  style={{
                    "--mood-color": mood.color,
                    "--mood-soft": mood.soft,
                  }}
                >
                  <span>{mood.emoji}</span>
                  {mood.name}
                </button>
              ))}
            </div>

            <label className="emotion-field-label" htmlFor="emotion-title">
              Give this bottle a little title
            </label>
            <input
              id="emotion-title"
              className="emotion-title-input"
              value={bottleTitle}
              onChange={(event) => setBottleTitle(event.target.value)}
              placeholder="A quiet afternoon..."
              maxLength={55}
            />

            <label className="emotion-field-label" htmlFor="emotion-writing">
              Write what is on your mind
            </label>
            <textarea
              id="emotion-writing"
              className="emotion-writing-input"
              value={feelingText}
              onChange={(event) => setFeelingText(event.target.value)}
              placeholder="Today I felt..."
              rows={5}
              required
            />

            <div className="emotion-form-footer">
              <span>♡ {currentMood.name} bottle</span>
              <button type="submit" disabled={!feelingText.trim()}>
                Seal my bottle ✧
              </button>
            </div>
          </form>
        </div>
      )}

      {openedBottle && (
        <div
          className="emotion-modal-backdrop"
          onClick={() => setOpenedBottle(null)}
        >
          <div
            className="emotion-open-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              className="emotion-modal-close"
              onClick={() => setOpenedBottle(null)}
            >
              ×
            </button>

            <div
              className="emotion-open-symbol"
              style={{
                background: openedBottle.soft,
                color: openedBottle.color,
              }}
            >
              {moods.find((mood) => mood.id === openedBottle.mood)?.emoji || "♡"}
            </div>

            <span className="emotion-eyebrow">A FEELING FROM YOUR PAST</span>
            <h2>{openedBottle.title}</h2>
            <span className="emotion-open-date">
              {formatDate(openedBottle.date)}
            </span>

            <div className="emotion-open-letter">
              {openedBottle.text}
            </div>

            <div className="emotion-open-footer">
              <span>Kept safely in your little collection ♡</span>
              <button onClick={() => deleteBottle(openedBottle.id)}>
                Delete bottle
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
