
import { useEffect, useState } from "react";
import {
  LockKeyhole,
  UnlockKeyhole,
  Plus,
  Trash2,
  X,
  Heart,
  Feather,
  Sparkles,
  Eye,
  EyeOff,
} from "lucide-react";
import "./SecretPages.css";
import { supabase } from "./supabaseClient";

const STORAGE_KEY = "yume_secret_pages";
const PIN_KEY = "yume_secret_pin";

export default function SecretPages() {
  const [pages, setPages] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    } catch {
      return [];
    }
  });

  const [pin, setPin] = useState(
    () => localStorage.getItem(PIN_KEY) || ""
  );
  const [unlocked, setUnlocked] = useState(false);
  const [enteredPin, setEnteredPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [showPin, setShowPin] = useState(false);
  const [showSetup, setShowSetup] = useState(false);
  const [showForgotPin, setShowForgotPin] = useState(false);
const [recoveryEmail, setRecoveryEmail] = useState("");
const [recoveryCode, setRecoveryCode] = useState("");
const [recoveryStep, setRecoveryStep] = useState(1);
const [recoveryLoading, setRecoveryLoading] = useState(false);
  const [showEditor, setShowEditor] = useState(false);
  const [activePage, setActivePage] = useState(null);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(pages));
  }, [pages]);

  const setupPin = (event) => {
    event.preventDefault();

    if (!/^\d{4,8}$/.test(newPin)) {
      alert("PIN must contain 4–8 digits.");
      return;
    }

    if (newPin !== confirmPin) {
      alert("PINs do not match!");
      return;
    }

    localStorage.setItem(PIN_KEY, newPin);
    setPin(newPin);
    setUnlocked(true);
    setShowSetup(false);
    setNewPin("");
    setConfirmPin("");
  };

  const unlockDiary = (event) => {
  event.preventDefault();

  if (enteredPin === pin) {
    setUnlocked(true);
    setEnteredPin("");
  } else {
    alert("Incorrect PIN. Try again.");
    setEnteredPin("");
  }
};

  const sendRecoveryCode = async (event) => {
  event.preventDefault();

  const email = recoveryEmail.trim().toLowerCase();

  if (!email) {
    alert("Please enter your email.");
    return;
  }

  setRecoveryLoading(true);

  try {
    const { data: userData, error: userError } =
      await supabase.auth.getUser();

    if (userError || !userData?.user?.email) {
      alert("Please log in to your account first.");
      return;
    }

    if (userData.user.email.toLowerCase() !== email) {
      alert("Please use the email linked to your account.");
      return;
    }

    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        shouldCreateUser: false,
      },
    });

    if (error) throw error;

    setRecoveryStep(2);
    alert("A verification code has been sent to your email.");
  } catch (error) {
    alert(error.message || "Could not send verification code.");
  } finally {
    setRecoveryLoading(false);
  }
};

const verifyRecoveryCode = async (event) => {
  event.preventDefault();

  if (!/^\d{8}$/.test(recoveryCode)) {
    alert("Enter the 8-digit verification code.");
    return;
  }

  setRecoveryLoading(true);

  try {
    const { error } = await supabase.auth.verifyOtp({
      email: recoveryEmail.trim().toLowerCase(),
      token: recoveryCode,
      type: "email",
    });

    if (error) throw error;

    setRecoveryStep(3);
    alert("Email verified! You can now create a new PIN.");
  } catch (error) {
    alert(error.message || "Invalid or expired verification code.");
  } finally {
    setRecoveryLoading(false);
  }
};

const resetRecoveredPin = (event) => {
  event.preventDefault();

  if (!/^\d{4,8}$/.test(newPin)) {
    alert("PIN must contain 4–8 digits.");
    return;
  }

  if (newPin !== confirmPin) {
    alert("PINs do not match!");
    return;
  }

  localStorage.setItem(PIN_KEY, newPin);
  setPin(newPin);
  setUnlocked(true);
  setShowForgotPin(false);
  setRecoveryStep(1);
  setRecoveryEmail("");
  setRecoveryCode("");
  setNewPin("");
  setConfirmPin("");
  alert("Your new Secret Pages PIN has been saved!");
};

  const savePage = (event) => {
    event.preventDefault();

    if (!title.trim() || !content.trim()) return;

    if (activePage) {
      setPages((previous) =>
        previous.map((page) =>
          page.id === activePage.id
            ? {
                ...page,
                title: title.trim(),
                content: content.trim(),
                updatedAt: new Date().toISOString(),
              }
            : page
        )
      );
    } else {
      setPages((previous) => [
        {
          id: Date.now(),
          title: title.trim(),
          content: content.trim(),
          createdAt: new Date().toISOString(),
        },
        ...previous,
      ]);
    }

    closeEditor();
  };

  const openEditor = (page = null) => {
    setActivePage(page);
    setTitle(page?.title || "");
    setContent(page?.content || "");
    setShowEditor(true);
  };

  const closeEditor = () => {
    setShowEditor(false);
    setActivePage(null);
    setTitle("");
    setContent("");
  };

  const deletePage = (id) => {
    if (!window.confirm("Are you sure you want to delete this secret page?")) {
      return;
    }

    setPages((previous) => previous.filter((page) => page.id !== id));
  };

  const lockDiary = () => {
    setUnlocked(false);
    setEnteredPin("");
    closeEditor();
  };

  const changePin = () => {
    setUnlocked(false);
    setShowSetup(true);
    setNewPin("");
    setConfirmPin("");
  };

  const formatDate = (date) => {
    if (!date) return "";
    return new Date(date).toLocaleDateString(undefined, {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  if (!pin || showSetup) {
    return (
      <main className="secret-pages">
        <div className="secret-lock-card">
          <div className="secret-lock-icon">
            <LockKeyhole size={38} />
            <Sparkles className="secret-sparkle" size={17} />
          </div>

          <span className="secret-eyebrow">YOUR PRIVATE LITTLE WORLD</span>
          <h1>Create Your Secret Key</h1>
          <p>
            Choose a private PIN to protect the thoughts
            you want to keep just for yourself.
          </p>

          <form onSubmit={setupPin} className="secret-pin-form">
            <label>Create PIN</label>
            <input
              type="password"
              inputMode="numeric"
              maxLength={8}
              placeholder="4–8 digit PIN"
              value={newPin}
              onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ""))}
              required
            />

            <label>Confirm PIN</label>
            <input
              type="password"
              inputMode="numeric"
              maxLength={8}
              placeholder="Enter PIN again"
              value={confirmPin}
              onChange={(e) =>
                setConfirmPin(e.target.value.replace(/\D/g, ""))
              }
              required
            />

            <button type="submit" className="secret-primary-btn">
              <LockKeyhole size={17} /> Create My Secret Space
            </button>
          </form>

          <span className="secret-small-note">
            A little world, just for you ♡
          </span>
        </div>
      </main>
    );
  }

  if (showForgotPin) {
  return (
    <main className="secret-pages">
      <div className="secret-lock-card">
        <div className="secret-lock-icon">
          <LockKeyhole size={38} />
          <Sparkles className="secret-sparkle" size={17} />
        </div>

        <span className="secret-eyebrow">SECRET PIN RECOVERY</span>

        {recoveryStep === 1 && (
          <>
            <h1>Forgot Your PIN?</h1>
            <p>Enter your account email to receive a verification code.</p>

            <form onSubmit={sendRecoveryCode} className="secret-pin-form">
              <label>Your account email</label>
              <input
                type="email"
                placeholder="Enter your email"
                value={recoveryEmail}
                onChange={(e) => setRecoveryEmail(e.target.value)}
                required
              />

              <button
                type="submit"
                className="secret-primary-btn"
                disabled={recoveryLoading}
              >
                {recoveryLoading ? "Sending..." : "Send Verification Code"}
              </button>
            </form>
          </>
        )}

        {recoveryStep === 2 && (
          <>
            <h1>Check Your Email</h1>
            <p>Enter the 8-digit verification code sent to your email.</p>

            <form onSubmit={verifyRecoveryCode} className="secret-pin-form">
              <label>Verification code</label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={8}
                placeholder="8-digit code"
                value={recoveryCode}
                onChange={(e) =>
                  setRecoveryCode(e.target.value.replace(/\D/g, ""))
                }
                required
              />

              <button
                type="submit"
                className="secret-primary-btn"
                disabled={recoveryLoading}
              >
                {recoveryLoading ? "Verifying..." : "Verify Email"}
              </button>
            </form>
          </>
        )}

        {recoveryStep === 3 && (
          <>
            <h1>Create a New PIN</h1>
            <p>Your email is verified. Choose a new PIN for your secret pages.</p>

            <form onSubmit={resetRecoveredPin} className="secret-pin-form">
              <label>New PIN</label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={8}
                placeholder="4–8 digit PIN"
                value={newPin}
                onChange={(e) =>
                  setNewPin(e.target.value.replace(/\D/g, ""))
                }
                required
              />

              <label>Confirm new PIN</label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={8}
                placeholder="Enter PIN again"
                value={confirmPin}
                onChange={(e) =>
                  setConfirmPin(e.target.value.replace(/\D/g, ""))
                }
                required
              />

              <button type="submit" className="secret-primary-btn">
                <LockKeyhole size={17} /> Save New PIN
              </button>
            </form>
          </>
        )}

        <button
          type="button"
          className="secret-secondary-btn"
          onClick={() => {
            setShowForgotPin(false);
            setRecoveryStep(1);
            setRecoveryEmail("");
            setRecoveryCode("");
            setNewPin("");
            setConfirmPin("");
          }}
        >
          Back to PIN Login
        </button>
      </div>
    </main>
  );
}

  if (!unlocked) {
    return (
      <main className="secret-pages">
        <div className="secret-lock-card">
          <div className="secret-lock-icon">
            <LockKeyhole size={38} />
            <Sparkles className="secret-sparkle" size={17} />
          </div>

          <span className="secret-eyebrow">PRIVATE DIARY</span>
          <h1>Only You Can Enter</h1>
          <p>
            Your secret pages are waiting behind
            a little lock.
          </p>

          <form onSubmit={unlockDiary} className="secret-pin-form">
            <label>Enter your PIN</label>

            <div className="secret-pin-wrapper">
              <input
                type={showPin ? "text" : "password"}
                inputMode="numeric"
                maxLength={8}
                placeholder="Your secret PIN"
                value={enteredPin}
                onChange={(e) =>
                  setEnteredPin(e.target.value.replace(/\D/g, ""))
                }
                required
              />

              <button
                type="button"
                onClick={() => setShowPin(!showPin)}
                aria-label="Toggle PIN visibility"
              >
                {showPin ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            <button type="submit" className="secret-primary-btn">
              <UnlockKeyhole size={17} /> Unlock My Pages
            </button>
          </form>
<button
  type="button"
  className="secret-forgot-pin-btn"
  onClick={() => setShowForgotPin(true)}
>
  Forgot PIN?
</button>
          <span className="secret-small-note">
            Your thoughts deserve a safe place ♡
          </span>
        </div>
      </main>
    );
  }

  return (
    <main className="secret-pages">
      <header className="secret-header">
        <div>
          <span className="secret-eyebrow">
            <Sparkles size={14} /> A WORLD ONLY I KNOW
          </span>
          <h1>My Secret Pages</h1>
          <p>
            Unspoken thoughts, little secrets and words from my heart.
          </p>
        </div>

        <div className="secret-header-actions">
          <button
            className="secret-secondary-btn"
            onClick={changePin}
            title="Change PIN"
          >
            <LockKeyhole size={17} />
          </button>

          <button
            className="secret-secondary-btn"
            onClick={lockDiary}
            title="Lock diary"
          >
            <LockKeyhole size={17} /> Lock
          </button>

          <button
            className="secret-primary-btn secret-add-btn"
            onClick={() => openEditor()}
          >
            <Plus size={18} /> New Page
          </button>
        </div>
      </header>

      <div className="secret-stat">
        <Heart size={17} />
        <span>{pages.length} private pages</span>
        <span className="secret-stat-dot">✦</span>
        <span>Saved in your diary</span>
      </div>

      {pages.length === 0 ? (
        <section className="secret-empty">
          <div className="secret-empty-icon">📜</div>
          <h2>A blank page, a thousand thoughts...</h2>
          <p>
            Start writing something you want to keep close to your heart.
          </p>
          <button
            className="secret-primary-btn"
            onClick={() => openEditor()}
          >
            <Feather size={17} /> Write My First Secret
          </button>
        </section>
      ) : (
        <section className="secret-grid">
          {pages.map((page, index) => (
            <article
              className="secret-page-card"
              key={page.id}
              style={{ "--card-index": index }}
            >
              <div className="secret-card-top">
                <span>PRIVATE NOTE · {String(index + 1).padStart(2, "0")}</span>
                <Heart size={17} />
              </div>

              <div
                className="secret-card-body"
                onClick={() => openEditor(page)}
              >
                <div className="secret-card-decoration">❀</div>
                <h3>{page.title}</h3>
                <p>{page.content}</p>
              </div>

              <div className="secret-card-bottom">
                <span>{formatDate(page.updatedAt || page.createdAt)}</span>
                <div>
                  <button onClick={() => openEditor(page)} title="Edit">
                    <Feather size={16} />
                  </button>
                  <button
                    onClick={() => deletePage(page.id)}
                    title="Delete"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </section>
      )}

      {showEditor && (
        <div className="secret-editor-overlay">
          <form className="secret-editor" onSubmit={savePage}>
            <div className="secret-editor-heading">
              <div>
                <span className="secret-eyebrow">A LETTER TO MYSELF</span>
                <h2>{activePage ? "Edit Secret Page" : "Write a Secret"}</h2>
              </div>

              <button
                type="button"
                className="secret-close-btn"
                onClick={closeEditor}
              >
                <X size={20} />
              </button>
            </div>

            <label>Give your page a title</label>
            <input
              className="secret-title-input"
              placeholder="Something only I understand..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />

            <label>Your private thoughts</label>
            <textarea
              className="secret-content-input"
              placeholder="Dear diary, today I..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={10}
              required
            />

            <div className="secret-editor-footer">
              <span>✦ This page belongs to you.</span>
              <button type="submit" className="secret-primary-btn">
                <Heart size={17} /> Save Secret Page
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}
