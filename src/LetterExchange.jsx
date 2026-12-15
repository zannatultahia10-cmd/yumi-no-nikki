
import { useEffect, useState, useCallback } from "react";
import {
  Mail,
  Send,
  PenLine,
  Inbox,
  Heart,
  RefreshCw,
  ArrowLeft,
  Reply,
  Feather,
  Check,
  Sparkles,
  Palette,
  Stamp,
  Trash2,
} from "lucide-react";

import { supabase } from "./supabaseClient";
import "./LetterExchange.css";

const PAPER_STYLES = [
  { id: "rose", name: "Rose Garden", emoji: "🌸", color: "#fff0f2" },
  { id: "cream", name: "Vintage Cream", emoji: "📜", color: "#f5e9cf" },
  { id: "lavender", name: "Lavender Dream", emoji: "💜", color: "#f0e9ff" },
  { id: "mint", name: "Mint Breeze", emoji: "🍃", color: "#e8f5e9" },
  { id: "sky", name: "Blue Sky", emoji: "🦋", color: "#e8f3ff" },
  { id: "peach", name: "Peach Blossom", emoji: "🍑", color: "#fff0e8" },
  { id: "night", name: "Midnight Moon", emoji: "🌙", color: "#e9eafa" },
  { id: "lilac", name: "Lilac Letters", emoji: "🪻", color: "#f5edff" },
  { id: "garden", name: "Sakura Garden", emoji: "🌺", color: "#fceaf2" },
];

const ENVELOPES = [
  { id: "classic", name: "Classic", emoji: "✉️" },
  { id: "flower", name: "Flower", emoji: "🌷" },
  { id: "heart", name: "Heart", emoji: "💌" },
  { id: "star", name: "Star", emoji: "⭐" },
];

const STAMPS = [
  { id: "flower", name: "Flower", emoji: "🌸" },
  { id: "butterfly", name: "Butterfly", emoji: "🦋" },
  { id: "heart", name: "Heart", emoji: "💗" },
  { id: "moon", name: "Moon", emoji: "🌙" },
];

function readDesign(value) {
  try {
    const parsed = JSON.parse(value || "{}");

    return {
      paper: parsed.paper || "rose",
      envelope: parsed.envelope || "classic",
      stamp: parsed.stamp || "flower",
    };
  } catch {
    return {
      paper: PAPER_STYLES.some((item) => item.id === value)
        ? value
        : "rose",
      envelope: "classic",
      stamp: "flower",
    };
  }
}

export default function LetterExchange({ user, friends }) {
  const [view, setView] = useState("inbox");
  const [letters, setLetters] = useState([]);
  const [selected, setSelected] = useState(null);
  const [openingLetter, setOpeningLetter] = useState(false);

  const [favoriteIds, setFavoriteIds] = useState(() => {
    try {
      return JSON.parse(
        localStorage.getItem(`yume_favorite_letters_${user?.id}`)
      ) || [];
    } catch {
      return [];
    }
  });

  const [recipient, setRecipient] = useState("");
  const [subject, setSubject] = useState("");
  const [content, setContent] = useState("");
  const [replyTo, setReplyTo] = useState(null);

  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [message, setMessage] = useState("");
  const [unreadCount, setUnreadCount] = useState(0);
  const [notification, setNotification] = useState("");

  const [paperStyle, setPaperStyle] = useState("rose");
  const [envelopeStyle, setEnvelopeStyle] = useState("classic");
  const [stampStyle, setStampStyle] = useState("flower");

  useEffect(() => {
    try {
      localStorage.setItem(
        `yume_favorite_letters_${user?.id}`,
        JSON.stringify(favoriteIds)
      );
    } catch (error) {
      console.error("Could not save favourite letters:", error);
    }
  }, [favoriteIds, user?.id]);

  const loadUnreadCount = useCallback(async () => {
    if (!user?.id) return;

    const { count, error } = await supabase
      .from("letters")
      .select("*", { count: "exact", head: true })
      .eq("recipient_id", user.id)
      .eq("is_read", false)
      .eq("deleted_by_recipient", false);

    if (!error) setUnreadCount(count || 0);
  }, [user?.id]);

  const loadLetters = useCallback(async () => {
    if (!user?.id) return;

    setLoading(true);

    const isSent = view === "sent";
    let query = supabase.from("letters").select("*");

    if (view === "favorites") {
      query = query.or(
        `and(sender_id.eq.${user.id},deleted_by_sender.eq.false),and(recipient_id.eq.${user.id},deleted_by_recipient.eq.false)`
      );
    } else {
      const column = isSent ? "sender_id" : "recipient_id";
      const deletedColumn = isSent
        ? "deleted_by_sender"
        : "deleted_by_recipient";

      query = query.eq(column, user.id).eq(deletedColumn, false);
    }

    const { data, error } = await query.order("created_at", {
      ascending: false,
    });

    if (error) {
      setMessage(error.message);
      setLetters([]);
      setLoading(false);
      return;
    }

    const rows = data || [];

    const personIds = [
      ...new Set(
        rows.map((letter) => {
          const sentByUser = letter.sender_id === user.id;
          return sentByUser ? letter.recipient_id : letter.sender_id;
        })
      ),
    ];

    let profiles = [];

    if (personIds.length > 0) {
      const { data: profileData } = await supabase
        .from("profiles")
        .select("id, username, display_name, avatar_url")
        .in("id", personIds);

      profiles = profileData || [];
    }

    const formatted = rows.map((letter) => {
      const sentByUser = letter.sender_id === user.id;
      const personId = sentByUser
        ? letter.recipient_id
        : letter.sender_id;

      return {
        ...letter,
        mailboxSide: sentByUser ? "sent" : "inbox",
        person:
          profiles.find((profile) => profile.id === personId) || null,
      };
    });

    setLetters(
      view === "favorites"
        ? formatted.filter((letter) => favoriteIds.includes(letter.id))
        : formatted
    );

    setLoading(false);
    loadUnreadCount();
  }, [user?.id, view, loadUnreadCount, favoriteIds]);

  useEffect(() => {
    loadLetters();
  }, [loadLetters]);

  // REALTIME LETTER UPDATES + REPLY NOTIFICATION
  useEffect(() => {
    if (!user?.id) return;

    const channel = supabase
      .channel(`letters-live-${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "letters",
        },
        (payload) => {
          const newLetter = payload.new;

          if (
            payload.eventType === "INSERT" &&
            newLetter?.recipient_id === user.id
          ) {
            setNotification(
              newLetter.reply_to
                ? "💌 Your friend replied to your letter!"
                : "💌 You received a new letter!"
            );

            setTimeout(() => setNotification(""), 6000);
          }

          loadLetters();
          loadUnreadCount();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.id, loadLetters, loadUnreadCount]);

  const openLetter = async (letter) => {
    setOpeningLetter(true);
    setSelected(letter);

    window.setTimeout(() => setOpeningLetter(false), 850);

    if (
      (letter.mailboxSide || view) === "inbox" &&
      letter.recipient_id === user.id &&
      !letter.is_read
    ) {
      const { error } = await supabase
        .from("letters")
        .update({ is_read: true })
        .eq("id", letter.id)
        .eq("recipient_id", user.id);

      if (!error) {
        setLetters((previous) =>
          previous.map((item) =>
            item.id === letter.id
              ? { ...item, is_read: true }
              : item
          )
        );

        loadUnreadCount();
      }
    }
  };

  const startReply = () => {
    if (!selected) return;

    setReplyTo(selected.id);
    setRecipient(selected.sender_id);
    setSubject(`Re: ${selected.subject || ""}`);
    setContent("");
    setSelected(null);
    setView("write");
  };

  const deleteLetter = async (letter) => {
    const folder =
      (letter.mailboxSide || view) === "sent" ? "sent" : "inbox";

    setDeletingId(letter.id);
    setMessage("");

    const { data, error } = await supabase.rpc("hide_letter", {
      p_letter_id: letter.id,
      p_folder: folder,
    });

    setDeletingId(null);

    if (error) {
      setMessage("Delete failed: " + error.message);
      return;
    }

    if (!data) {
      setMessage("This letter could not be deleted.");
      return;
    }

    setLetters((previous) =>
      previous.filter((item) => item.id !== letter.id)
    );

    if (selected?.id === letter.id) {
      setSelected(null);
    }

    setMessage("Letter deleted successfully. 💌");
    loadUnreadCount();
  };

  const toggleFavorite = (letterId) => {
    setFavoriteIds((previous) =>
      previous.includes(letterId)
        ? previous.filter((id) => id !== letterId)
        : [...previous, letterId]
    );
  };

  const sendLetter = async (event) => {
    event.preventDefault();

    if (!recipient || !subject.trim() || !content.trim()) {
      setMessage("Please complete all letter fields.");
      return;
    }

    setSending(true);
    setMessage("");

    const savedDesign = JSON.stringify({
      paper: paperStyle,
      envelope: envelopeStyle,
      stamp: stampStyle,
    });

    const { data: sentLetter, error } = await supabase
      .from("letters")
      .insert({
        sender_id: user.id,
        recipient_id: recipient,
        subject: subject.trim(),
        content: content.trim(),
        is_anonymous: false,
        reply_to: replyTo,
        paper_style: savedDesign,
      })
      .select("id")
      .single();

    setSending(false);

    if (error) {
      setMessage(error.message);
      return;
    }

    // Existing browser push notification system
    if (sentLetter?.id) {
      const { data, error: pushError } =
        await supabase.functions.invoke("push-send", {
          body: {
            letter_id: sentLetter.id,
          },
        });

      console.log("LETTER PUSH RESPONSE:", data);

      if (pushError) {
        console.error("LETTER PUSH ERROR:", pushError);

        if (pushError.context) {
          const errorDetails = await pushError.context.text();
          console.error("LETTER PUSH ERROR DETAILS:", errorDetails);
          alert(errorDetails);
        } else {
          alert(pushError.message);
        }
      }
    }

    setMessage("Your letter has been sent successfully! 💌");

    setRecipient("");
    setSubject("");
    setContent("");
    setReplyTo(null);

    setPaperStyle("rose");
    setEnvelopeStyle("classic");
    setStampStyle("flower");

    setView("sent");
    loadLetters();
  };

  const getPersonName = (person) =>
    person?.display_name || person?.username || "Unknown friend";

  const selectedDesign = selected
    ? readDesign(selected.paper_style)
    : null;

  const currentPaper = selectedDesign
    ? PAPER_STYLES.find((item) => item.id === selectedDesign.paper) ||
      PAPER_STYLES[0]
    : PAPER_STYLES[0];

  const currentEnvelope = selectedDesign
    ? ENVELOPES.find((item) => item.id === selectedDesign.envelope) ||
      ENVELOPES[0]
    : ENVELOPES[0];

  const currentStamp = selectedDesign
    ? STAMPS.find((item) => item.id === selectedDesign.stamp) ||
      STAMPS[0]
    : STAMPS[0];

  return (
    <div className="letter-exchange">
      <div className="letter-heading">
        <div>
          <span className="letter-subtitle">A LITTLE WORLD OF WORDS</span>
          <h2>
            <Feather size={25} /> Letter Exchange
          </h2>
          <p>Send little pieces of your heart to your friends.</p>
        </div>

        <button
          type="button"
          className="letter-refresh"
          onClick={() => {
            loadLetters();
            loadUnreadCount();
          }}
          title="Refresh letters"
        >
          <RefreshCw size={18} />
        </button>
      </div>

      {notification && (
        <div className="letter-notification">
          <Sparkles size={18} />
          {notification}
        </div>
      )}

      {message && (
        <div className="letter-message">
          {message}
          <button type="button" onClick={() => setMessage("")}>
            <Check size={15} />
          </button>
        </div>
      )}

      <div className="letter-tabs">
        <button
          type="button"
          className={view === "inbox" ? "active" : ""}
          onClick={() => {
            setSelected(null);
            setView("inbox");
          }}
        >
          <Inbox size={17} />
          Inbox
          {unreadCount > 0 && (
            <span className="letter-unread-badge">{unreadCount}</span>
          )}
        </button>

        <button
          type="button"
          className={view === "sent" ? "active" : ""}
          onClick={() => {
            setSelected(null);
            setView("sent");
          }}
        >
          <Send size={17} />
          Sent
        </button>

        <button
          type="button"
          className={view === "favorites" ? "active" : ""}
          onClick={() => {
            setSelected(null);
            setView("favorites");
          }}
        >
          <Heart size={17} />
          Favourites
          {favoriteIds.length > 0 && (
            <span className="letter-unread-badge">
              {favoriteIds.length}
            </span>
          )}
        </button>

        <button
          type="button"
          className={view === "write" ? "active" : ""}
          onClick={() => {
            setSelected(null);
            setReplyTo(null);
            setSubject("");
            setContent("");
            setView("write");
          }}
        >
          <PenLine size={17} />
          Write Letter
        </button>
      </div>

      {selected && (
        <div className="letter-reading">
          <button
            type="button"
            className="letter-back"
            onClick={() => setSelected(null)}
          >
            <ArrowLeft size={17} /> Back to {view}
          </button>

          <div
            className={`letter-paper ${
              openingLetter ? "letter-paper-opening" : ""
            }`}
            style={{ background: currentPaper.color }}
          >
            <div className="letter-paper-decoration">
              <span>{currentEnvelope.emoji}</span>
              <span>{currentStamp.emoji}</span>
            </div>

            <div className="letter-paper-top">
              <span>
                {(selected.mailboxSide || view) === "inbox"
                  ? "A LETTER FOR YOU"
                  : "A LETTER SENT"}
              </span>
              <span>
                {new Date(selected.created_at).toLocaleDateString()}
              </span>
            </div>

            <h3>{selected.subject}</h3>

            <p className="letter-from">
              {(selected.mailboxSide || view) === "inbox" ? "From" : "To"}:{" "}
              {getPersonName(selected.person)}
            </p>

            <div className="letter-paper-content">
              {selected.content}
            </div>

            <div className="letter-signature">
              With love, <Heart size={17} />
            </div>

            <button
              type="button"
              className={`letter-modal-favorite ${
                favoriteIds.includes(selected.id) ? "is-favorite" : ""
              }`}
              onClick={() => toggleFavorite(selected.id)}
            >
              <Heart
                size={17}
                fill={
                  favoriteIds.includes(selected.id)
                    ? "currentColor"
                    : "none"
                }
              />
              {favoriteIds.includes(selected.id)
                ? "Remove from favourites"
                : "Add to favourites"}
            </button>

            {(selected.mailboxSide || view) === "inbox" && (
              <button
                type="button"
                className="letter-reply-button"
                onClick={startReply}
              >
                <Reply size={17} /> Reply to this letter
              </button>
            )}
          </div>
        </div>
      )}

      {!selected && view !== "write" && (
        <div className="letter-list">
          {loading ? (
            <div className="letter-empty">
              <RefreshCw className="letter-loading-icon" size={28} />
              <p>Opening your mailbox...</p>
            </div>
          ) : letters.length === 0 ? (
            <div className="letter-empty">
              <Mail size={42} />
              <h3>Your mailbox is waiting</h3>
              <p>
                {view === "inbox"
                  ? "You haven't received any letters yet."
                  : view === "favorites"
                  ? "Tap the heart on any letter to save it here."
                  : "Your sent letters will appear here."}
              </p>
              <button
                type="button"
                onClick={() => setView("write")}
              >
                Write your first letter
              </button>
            </div>
          ) : (
            letters.map((letter) => {
              const design = readDesign(letter.paper_style);
              const envelope =
                ENVELOPES.find((item) => item.id === design.envelope) ||
                ENVELOPES[0];

              return (
                <div className="letter-envelope-row" key={letter.id}>
                  <button
                    type="button"
                    className={`letter-envelope ${
                      !letter.is_read &&
                      (letter.mailboxSide || view) === "inbox"
                        ? "unread"
                        : ""
                    }`}
                    onClick={() => openLetter(letter)}
                  >
                    <span className="letter-envelope-icon">
                      {envelope.emoji}
                    </span>

                    <span className="letter-envelope-info">
                      <strong>
                        {letter.subject || "Untitled letter"}
                      </strong>

                      <small>
                        {(letter.mailboxSide || view) === "inbox"
                          ? "From: "
                          : "To: "}
                        {getPersonName(letter.person)}
                      </small>

                      <small>
                        {new Date(letter.created_at).toLocaleDateString()}
                      </small>
                    </span>

                    <span className="letter-envelope-status">
                      {!letter.is_read &&
                      (letter.mailboxSide || view) === "inbox" ? (
                        <span className="letter-new-label">NEW</span>
                      ) : (
                        <Check size={17} />
                      )}
                    </span>
                  </button>

                  <button
                    type="button"
                    className={`letter-favorite-button ${
                      favoriteIds.includes(letter.id)
                        ? "is-favorite"
                        : ""
                    }`}
                    onClick={() => toggleFavorite(letter.id)}
                    title={
                      favoriteIds.includes(letter.id)
                        ? "Remove from favourites"
                        : "Add to favourites"
                    }
                    aria-label="Toggle favourite letter"
                  >
                    <Heart
                      size={17}
                      fill={
                        favoriteIds.includes(letter.id)
                          ? "currentColor"
                          : "none"
                      }
                    />
                  </button>

                  <button
                    type="button"
                    className="letter-delete-button"
                    disabled={deletingId === letter.id}
                    onClick={() => deleteLetter(letter)}
                    title="Delete letter"
                  >
                    {deletingId === letter.id ? "..." : "Delete"}
                  </button>
                </div>
              );
            })
          )}
        </div>
      )}

      {view === "write" && !selected && (
        <form className="letter-compose" onSubmit={sendLetter}>
          <div className="letter-compose-heading">
            <Mail size={22} />
            <h3>
              {replyTo ? "Write a Reply" : "Write a Little Letter"}
            </h3>
          </div>

          <label>To</label>
          <select
            value={recipient}
            onChange={(event) => setRecipient(event.target.value)}
            required
          >
            <option value="">Choose a friend...</option>
            {(friends || []).map((friend) => (
              <option key={friend.id} value={friend.id}>
                {friend.display_name || friend.username}
              </option>
            ))}
          </select>

          <label>Subject</label>
          <input
            type="text"
            placeholder="A little title for your letter..."
            value={subject}
            onChange={(event) => setSubject(event.target.value)}
            required
          />

          <label>Your Letter</label>
          <textarea
            placeholder="Write whatever your heart wants to say..."
            value={content}
            onChange={(event) => setContent(event.target.value)}
            rows={9}
            required
          />

          <div className="letter-design-section">
            <h4>
              <Palette size={18} /> Choose your letter paper
            </h4>

            <div className="letter-design-options">
              {PAPER_STYLES.map((style) => (
                <button
                  type="button"
                  key={style.id}
                  className={paperStyle === style.id ? "selected" : ""}
                  onClick={() => setPaperStyle(style.id)}
                  style={{ background: style.color }}
                >
                  {style.emoji}
                  <span>{style.name}</span>
                </button>
              ))}
            </div>

            <h4>
              <Mail size={18} /> Choose an envelope
            </h4>

            <div className="letter-design-options">
              {ENVELOPES.map((style) => (
                <button
                  type="button"
                  key={style.id}
                  className={
                    envelopeStyle === style.id ? "selected" : ""
                  }
                  onClick={() => setEnvelopeStyle(style.id)}
                >
                  {style.emoji}
                  <span>{style.name}</span>
                </button>
              ))}
            </div>

            <h4>
              <Stamp size={18} /> Choose a stamp
            </h4>

            <div className="letter-design-options">
              {STAMPS.map((style) => (
                <button
                  type="button"
                  key={style.id}
                  className={stampStyle === style.id ? "selected" : ""}
                  onClick={() => setStampStyle(style.id)}
                >
                  {style.emoji}
                  <span>{style.name}</span>
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            className="letter-send-button"
            disabled={sending}
          >
            {sending ? (
              <>
                <RefreshCw size={17} /> Sending...
              </>
            ) : (
              <>
                <Send size={17} /> Send Letter
              </>
            )}
          </button>
        </form>
      )}

      <div className="letter-footer">
        Made with little thoughts and lots of love <Heart size={14} />
      </div>
    </div>
  );
}
