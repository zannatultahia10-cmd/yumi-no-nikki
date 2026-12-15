
import { useState, useEffect } from "react";
import {
  LockKeyhole,
  Mail,
  Plus,
  Heart,
  Trash2,
  Sparkles,
  Clock,
  X,
  Send,
  Unlock,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import "./TimeCapsule.css";
import { supabase } from "./supabaseClient";



export default function TimeCapsule() {
  const [capsules, setCapsules] = useState(() => {
    try {
      return JSON.parse(
        localStorage.getItem("yume_time_capsules") || "[]"
      );
    } catch {
      return [];
    }
  });

  const [showEditor, setShowEditor] = useState(false);
  const [selected, setSelected] = useState(null);
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [unlockDate, setUnlockDate] = useState("");

  const today = new Date().toLocaleDateString("en-CA");

  useEffect(() => {
    localStorage.setItem(
      "yume_time_capsules",
      JSON.stringify(capsules)
    );
  }, [capsules]);

 
  const saveCapsule = async () => {
  if (!title.trim() || !message.trim() || !unlockDate) {
    alert("Please fill in all the fields 💌");
    return;
  }

  if (unlockDate <= today) {
    alert("Choose a future date for your capsule ✨");
    return;
  }

  const { data: userData, error: userError } =
    await supabase.auth.getUser();

  if (userError || !userData?.user) {
    alert("Please log in to schedule your notification.");
    return;
  }

  const newCapsule = {
    id: Date.now(),
    title: title.trim(),
    message: message.trim(),
    unlockDate,
    createdAt: today,
  };

  const { error } = await supabase
    .from("scheduled_push_notifications")
    .upsert(
      {
        user_id: userData.user.id,
        source_type: "time_capsule",
        source_id: String(newCapsule.id),
        title: "Your time capsule is ready ♡",
        body: `"${newCapsule.title}" is ready to open. A little gift from your past self!`,
        url: "/",
        scheduled_for: new Date(`${newCapsule.unlockDate}T00:00:00+06:00`).toISOString(),
      },
      {
        onConflict: "user_id,source_type,source_id",
      }
    );

  if (error) {
    console.error("Time Capsule notification error:", error);
    alert("Notification scheduling failed: " + error.message);
    return;
  }

  setCapsules((prev) => [newCapsule, ...prev]);

  setTitle("");
  setMessage("");
  setUnlockDate("");
  setShowEditor(false);
};





  const isUnlocked = (date) => date <= today;

  const deleteCapsule = async (id) => {
  const { data: userData, error: userError } =
    await supabase.auth.getUser();

  if (userError || !userData?.user) {
    alert("Please log in first.");
    return;
  }

  const { error } = await supabase
    .from("scheduled_push_notifications")
    .delete()
    .eq("user_id", userData.user.id)
    .eq("source_type", "time_capsule")
    .eq("source_id", String(id));

  if (error) {
    console.error("Time Capsule notification delete error:", error);
    alert("Could not delete the scheduled notification.");
    return;
  }

  setCapsules((prev) =>
    prev.filter((capsule) => capsule.id !== id)
  );

  setSelected(null);
};


  const lockedCount = capsules.filter(
    (c) => !isUnlocked(c.unlockDate)
  ).length;

  const openedCount = capsules.length - lockedCount;

  return (
    <section className="time-capsule-page">
      <div className="time-capsule-header">
        <div className="time-capsule-heading">
          <span className="capsule-eyebrow">
            <Sparkles size={14} /> A LITTLE GIFT TO FUTURE ME
          </span>

          <h1>Time Capsule</h1>

          <p>
            Little letters, precious memories,
            waiting for the right moment.
          </p>
        </div>

        <div className="capsule-stats">
          <div>
            <Mail size={19} />
            <strong>{capsules.length}</strong>
            <span>Total</span>
          </div>

          <div>
            <LockKeyhole size={19} />
            <strong>{lockedCount}</strong>
            <span>Sealed</span>
          </div>

          <div>
            <Heart size={19} />
            <strong>{openedCount}</strong>
            <span>Opened</span>
          </div>
        </div>
      </div>

      <div className="capsule-create-area">
        <div className="capsule-decoration">✉</div>

        <div>
          <h2>Dear Future Me...</h2>
          <p>
            There is something I want you to remember.
            Let's keep it safe until the right day.
          </p>
        </div>

        <button
          className="capsule-create-btn"
          onClick={() => setShowEditor(true)}
        >
          <Plus size={17} /> Write a Letter
        </button>
      </div>

      <div className="capsule-collection-heading">
        <div>
          <h2>My Little Capsules</h2>
          <p>Your letters are waiting here.</p>
        </div>
        <Sparkles size={22} />
      </div>

      {capsules.length === 0 ? (
        <div className="capsule-empty">
          <div className="empty-envelope">💌</div>
          <h3>No letters yet</h3>
          <p>
            Your future self is waiting for a little surprise.
          </p>
          <button onClick={() => setShowEditor(true)}>
            Write your first letter
          </button>
        </div>
      ) : (
        <div className="capsule-grid">
          {capsules.map((capsule) => {
            const unlocked = isUnlocked(capsule.unlockDate);

            return (
              <motion.article
                key={capsule.id}
                className={`capsule-card ${
                  unlocked ? "capsule-opened" : "capsule-locked"
                }`}
                whileHover={{ y: -5 }}
                layout
              >
                <div className="capsule-card-top">
                  <span className="capsule-icon">
                    {unlocked ? (
                      <Unlock size={21} />
                    ) : (
                      <LockKeyhole size={21} />
                    )}
                  </span>

                  <span className="capsule-status">
                    {unlocked ? "Ready to open" : "Sealed with love"}
                  </span>

                  <button
                    className="capsule-delete"
                    onClick={() => deleteCapsule(capsule.id)}
                    aria-label="Delete capsule"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>

                <h3>{capsule.title}</h3>

                <p className="capsule-date">
                  <Clock size={14} />
                  Unlocks: {capsule.unlockDate}
                </p>

                <button
                  className="capsule-open-btn"
                  disabled={!unlocked}
                  onClick={() => setSelected(capsule)}
                >
                  {unlocked ? "Open Letter" : "Still Sealed"}
                  {unlocked ? (
                    <Mail size={15} />
                  ) : (
                    <LockKeyhole size={15} />
                  )}
                </button>
              </motion.article>
            );
          })}
        </div>
      )}

      <AnimatePresence>
        {showEditor && (
          <motion.div
            className="capsule-modal-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowEditor(false)}
          >
            <motion.div
              className="capsule-editor"
              initial={{ opacity: 0, y: 25, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20 }}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                className="capsule-modal-close"
                onClick={() => setShowEditor(false)}
              >
                <X size={19} />
              </button>

              <span className="capsule-editor-icon">💌</span>

              <h2>A Letter to Future Me</h2>
              <p>Write something your future self will love.</p>

              <label>Letter Title</label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="A little message for myself..."
                maxLength={70}
              />

              <label>Your Letter</label>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Dear future me, today I want to tell you..."
                rows={7}
              />

              <label>When should this letter open?</label>
              <input
                type="date"
                value={unlockDate}
                min={today}
                onChange={(e) => setUnlockDate(e.target.value)}
              />

              <button
                className="capsule-seal-btn"
                onClick={saveCapsule}
              >
                Seal My Letter <Send size={16} />
              </button>
            </motion.div>
          </motion.div>
        )}

        {selected && (
          <motion.div
            className="capsule-modal-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelected(null)}
          >
            <motion.div
              className="capsule-letter"
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9 }}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                className="capsule-modal-close"
                onClick={() => setSelected(null)}
              >
                <X size={19} />
              </button>

              <span className="letter-stamp">✿</span>

              <p className="letter-to">DEAR FUTURE ME,</p>

              <h2>{selected.title}</h2>

              <div className="letter-message">
                {selected.message}
              </div>

              <div className="letter-footer">
                <span>Written on {selected.createdAt}</span>
                <span>With love, Me ♡</span>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
