
import { useEffect, useState } from "react";
import {
  Mail,
  MailOpen,
  Send,
  Plus,
  Trash2,
  X,
  Heart,
  Sparkles,
  Stamp,
  CalendarDays,
  Feather,
  Inbox,
} from "lucide-react";
import "./LittlePostOffice.css";
import { supabase } from "./supabaseClient";



const STORAGE_KEY = "yume_little_post_office";

const stamps = ["🌸", "🦋", "🐰", "🌷", "⭐", "💌"];

export default function LittlePostOffice({ user }) {
  const [letters, setLetters] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    } catch {
      return [];
    }
  });

  const [showCompose, setShowCompose] = useState(false);
  const [selectedLetter, setSelectedLetter] = useState(null);
  const [openingLetterId, setOpeningLetterId] = useState(null);
  const [filter, setFilter] = useState("all");
  const [form, setForm] = useState({
    to: "",
    title: "",
    message: "",
    stamp: "🌸",
    unlockDate: "",
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(letters));
  }, [letters]);

  const today = new Date().toISOString().slice(0, 10);

  const isUnlocked = (letter) =>
    !letter.unlockDate || letter.unlockDate <= today;

  const sendLetter = async (e) => {
  e.preventDefault();

  if (!form.to.trim() || !form.title.trim() || !form.message.trim()) {
    return;
  }

  const letter = {
    id: Date.now(),
    to: form.to.trim(),
    title: form.title.trim(),
    message: form.message.trim(),
    stamp: form.stamp,
    unlockDate: form.unlockDate,
    date: new Date().toISOString(),
    opened: false,
  };

  setLetters((previous) => [letter, ...previous]);

  if (letter.unlockDate && user?.id) {
    const scheduledFor = new Date(
      `${letter.unlockDate}T00:00:00+06:00`
    ).toISOString();

    const { error } = await supabase
      .from("scheduled_push_notifications")
      .upsert({
        user_id: user.id,
        source_type: "future_letter",
        source_id: String(letter.id),
        title: "Your future letter is ready ♡",
        body: `"${letter.title}" is now ready for you to open.`,
        url: "/",
        scheduled_for: scheduledFor,
      }, {
        onConflict: "user_id,source_type,source_id",
      });

    if (error) {
      console.error("Future letter scheduling failed:", error);
    }
  }

  setForm({
    to: "",
    title: "",
    message: "",
    stamp: "🌸",
    unlockDate: "",
  });

  setShowCompose(false);
};



 const openLetter = (letter) => {
  if (!isUnlocked(letter) || openingLetterId !== null) return;

  setOpeningLetterId(letter.id);

  // Let the envelope-opening animation finish first
  setTimeout(() => {
    setSelectedLetter(letter);

    setLetters((previous) =>
      previous.map((item) =>
        item.id === letter.id ? { ...item, opened: true } : item
      )
    );

    setOpeningLetterId(null);
  }, 800);
};

  const deleteLetter = async (id) => {
  setLetters((previous) => previous.filter((item) => item.id !== id));
  setSelectedLetter(null);

  if (user?.id) {
    const { error } = await supabase
      .from("scheduled_push_notifications")
      .delete()
      .eq("user_id", user.id)
      .eq("source_type", "future_letter")
      .eq("source_id", String(id));

    if (error) {
      console.error("Future letter schedule deletion failed:", error);
    }
  }
};

  const filteredLetters = letters.filter((letter) => {
    if (filter === "unopened") return !letter.opened;
    if (filter === "opened") return letter.opened;
    if (filter === "future") return !isUnlocked(letter);
    return true;
  });

  return (
    <section className="post-office-page">
      <div className="post-office-header">
        <div className="post-office-heading">
          <span className="post-office-eyebrow">
            <Sparkles size={14} /> A LITTLE PLACE FOR YOUR WORDS
          </span>
          <h1>Little Post Office</h1>
          <p>
            Some feelings are too precious to keep inside.
            Write them, seal them, and send them with love.
          </p>
        </div>

        <div className="post-office-mailbox">
          <div className="mailbox-roof">✦</div>
          <div className="mailbox-body">
            <Mail size={48} strokeWidth={1.2} />
            <span>POST</span>
          </div>
          <div className="mailbox-post" />
          <div className="mailbox-ground">♡</div>
        </div>
      </div>

      <div className="post-office-stats">
        <div className="post-office-stat">
          <Mail size={20} />
          <div>
            <strong>{letters.length}</strong>
            <span>Total letters</span>
          </div>
        </div>
        <div className="post-office-stat">
          <MailOpen size={20} />
          <div>
            <strong>{letters.filter((item) => item.opened).length}</strong>
            <span>Opened letters</span>
          </div>
        </div>
        <div className="post-office-stat">
          <Heart size={20} />
          <div>
            <strong>{letters.filter((item) => !isUnlocked(item)).length}</strong>
            <span>Future letters</span>
          </div>
        </div>
      </div>

      <div className="post-office-toolbar">
        <div className="post-office-filters">
          {[
            ["all", "All letters"],
            ["unopened", "Unopened"],
            ["opened", "Opened"],
            ["future", "Future mail"],
          ].map(([value, label]) => (
            <button
              key={value}
              className={filter === value ? "active" : ""}
              onClick={() => setFilter(value)}
            >
              {label}
            </button>
          ))}
        </div>

        <button
          className="post-office-compose-btn"
          onClick={() => setShowCompose(true)}
        >
          <Plus size={17} /> Write a letter
        </button>
      </div>

      {filteredLetters.length === 0 ? (
        <div className="post-office-empty">
          <div className="empty-envelope">
            <Mail size={54} strokeWidth={1} />
            <span>♡</span>
          </div>
          <h3>Your mailbox is waiting...</h3>
          <p>
            No letters here yet. Send your first little message
            and make this place feel alive.
          </p>
          <button onClick={() => setShowCompose(true)}>
            <Feather size={16} /> Write your first letter
          </button>
        </div>
      ) : (
        <div className="post-office-grid">
          {filteredLetters.map((letter) => (
            <article
              className={`post-letter-card ${
                !isUnlocked(letter) ? "future-letter" : ""
              }`}
              key={letter.id}
            >
              <div className="letter-card-top">
                <span className="letter-stamp">{letter.stamp}</span>
                <span className="letter-status">
                  {!isUnlocked(letter)
                    ? "Sealed for later"
                    : letter.opened
                    ? "Opened"
                    : "New mail"}
                </span>
              </div>

              <div
className={`letter-card-envelope ${
  openingLetterId === letter.id ? "is-opening" : ""
}`}
onClick={() => openLetter(letter)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter") openLetter(letter);
                }}
              >
                <div className="envelope-flap" />
                <Mail size={38} strokeWidth={1.1} />
              </div>

              <h3>{letter.title}</h3>
              <p className="letter-recipient">To: {letter.to}</p>

              {letter.unlockDate && (
                <p className="letter-unlock-date">
                  <CalendarDays size={13} />
                  {isUnlocked(letter)
                    ? `Available since ${letter.unlockDate}`
                    : `Opens on ${letter.unlockDate}`}
                </p>
              )}

              <div className="letter-card-actions">
                <button
                  onClick={() => openLetter(letter)}
                  disabled={!isUnlocked(letter)}
                >
                  {isUnlocked(letter) ? "Open letter" : "Not yet"}
                </button>
                <button
                  className="letter-delete-btn"
                  onClick={() => deleteLetter(letter.id)}
                  aria-label="Delete letter"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {showCompose && (
        <div
          className="post-office-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setShowCompose(false);
          }}
        >
          <form className="post-compose-modal" onSubmit={sendLetter}>
            <button
              type="button"
              className="post-modal-close"
              onClick={() => setShowCompose(false)}
            >
              <X size={19} />
            </button>

            <span className="post-modal-eyebrow">
              <Feather size={14} /> A MESSAGE FROM YOUR HEART
            </span>
            <h2>Write a little letter</h2>
            <p className="post-modal-subtitle">
              Take your time. Every word matters.
            </p>

            <label>To whom are you writing?</label>
            <input
              value={form.to}
              onChange={(e) =>
                setForm({ ...form, to: e.target.value })
              }
              placeholder="Someone special, or future me..."
              required
            />

            <label>Letter title</label>
            <input
              value={form.title}
              onChange={(e) =>
                setForm({ ...form, title: e.target.value })
              }
              placeholder="A little note about..."
              required
            />

            <label>Your message</label>
            <textarea
              value={form.message}
              onChange={(e) =>
                setForm({ ...form, message: e.target.value })
              }
              placeholder="Dear someone..."
              rows={6}
              required
            />

            <label>Choose your stamp</label>
            <div className="post-stamp-picker">
              {stamps.map((stamp) => (
                <button
                  type="button"
                  key={stamp}
                  className={form.stamp === stamp ? "selected" : ""}
                  onClick={() => setForm({ ...form, stamp })}
                >
                  {stamp}
                </button>
              ))}
            </div>

            <label>
              <CalendarDays size={14} /> Open this letter on (optional)
            </label>
            <input
              type="date"
              min={today}
              value={form.unlockDate}
              onChange={(e) =>
                setForm({ ...form, unlockDate: e.target.value })
              }
            />

            <button className="post-send-btn" type="submit">
              <Send size={16} /> Seal & send letter
            </button>
          </form>
        </div>
      )}

      {selectedLetter && (
        <div
          className="post-office-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setSelectedLetter(null);
          }}
        >
          <div className="opened-letter-modal">
            <button
              className="post-modal-close"
              onClick={() => setSelectedLetter(null)}
            >
              <X size={19} />
            </button>

            <div className="opened-letter-stamp">
              {selectedLetter.stamp}
            </div>
            <span className="post-modal-eyebrow">A LETTER FOR THE HEART</span>
            <h2>{selectedLetter.title}</h2>
            <p className="opened-letter-to">To: {selectedLetter.to}</p>
            <div className="opened-letter-divider">✦　♡　✦</div>
            <div className="opened-letter-message">
              {selectedLetter.message}
            </div>
            <div className="opened-letter-footer">
              <span>With love, always ♡</span>
              <span>
                {new Date(selectedLetter.date).toLocaleDateString()}
              </span>
            </div>

            <button
              className="opened-letter-delete"
              onClick={() => deleteLetter(selectedLetter.id)}
            >
              <Trash2 size={15} /> Delete this letter
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
