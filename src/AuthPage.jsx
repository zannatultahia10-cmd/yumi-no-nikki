
import { useState } from "react";
import { supabase } from "./supabaseClient";
import "./AuthPage.css";

export default function AuthPage({ onAuthSuccess, onAuthStart }) {
  const [mode, setMode] = useState("signup");
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const isSignup = mode === "signup";
  const isForgot = mode === "forgot";
  const isVerify = mode === "verify";
  const isReset = mode === "reset";

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);

    try {
      if (isForgot) {
        const { error } = await supabase.auth.resetPasswordForEmail(
          email.trim()
        );

        if (error) throw error;

        setMode("verify");
        setMessage("A 6-digit recovery code has been sent to your email. ♡");
        return;
      }

      if (isVerify) {
        if (!/^\d{8}$/.test(otp.trim())) {
          throw new Error("Please enter the 8-digit code.");
        }

        const { error } = await supabase.auth.verifyOtp({
          email: email.trim(),
          token: otp.trim(),
          type: "recovery",
        });

        if (error) throw error;

        setMode("reset");
        setMessage("Code verified! Now create your new password. ♡");
        return;
      }

      if (isReset) {
        if (password.length < 6) {
          throw new Error("Password must be at least 6 characters.");
        }

        if (password !== confirmPassword) {
          throw new Error("Passwords do not match.");
        }

        const { error } = await supabase.auth.updateUser({
          password,
        });

        if (error) throw error;

        setMessage("Your password has been updated successfully! ♡");
        setPassword("");
        setConfirmPassword("");
        return;
      }

      onAuthStart?.(isSignup ? "signup" : "login");

      if (isSignup) {
        const cleanUsername = username.trim().toLowerCase();

        if (!/^[a-z0-9_]{3,20}$/.test(cleanUsername)) {
          throw new Error(
            "Username must be 3–20 characters (letters, numbers and underscores only)."
          );
        }

        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              username: cleanUsername,
              display_name: displayName.trim(),
            },
          },
        });

        if (error) throw error;

        if (data.session) {
          onAuthSuccess?.(data.session.user);
        } else {
          setMessage(
            "Your account has been created! Please check your email if confirmation is required."
          );
        }
      } else {
        const { data, error } =
          await supabase.auth.signInWithPassword({
            email: email.trim(),
            password,
          });

        if (error) throw error;

        onAuthSuccess?.(data.user);
      }
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-decoration auth-decoration-one">✿</div>
      <div className="auth-decoration auth-decoration-two">❀</div>
      <div className="auth-decoration auth-decoration-three">✧</div>

      <div className="auth-card">
        <div className="auth-logo">✉</div>
        <p className="auth-eyebrow">YUME NO NIKKI · LETTER EXCHANGE</p>

        <h1>
          {isReset
            ? "Create a new password"
            : isVerify
              ? "Enter your recovery code"
              : isForgot
                ? "Forgot your password?"
                : isSignup
                  ? "A little place to connect"
                  : "Welcome back"}
        </h1>

        <p className="auth-subtitle">
          {isReset
            ? "Choose a new password for your little world."
            : isVerify
              ? "Enter the 6-digit code sent to your email."
              : isForgot
                ? "Enter your registered email to receive a recovery code."
                : isSignup
                  ? "Meet new friends, exchange diaries and send little letters."
                  : "Your letters and little memories are waiting for you."}
        </p>

        {!isReset && !isForgot && !isVerify && (
          <div className="auth-tabs">
            <button
              type="button"
              className={isSignup ? "active" : ""}
              onClick={() => {
                setMode("signup");
                setError("");
                setMessage("");
              }}
            >
              Create Account
            </button>

            <button
              type="button"
              className={!isSignup ? "active" : ""}
              onClick={() => {
                setMode("login");
                setError("");
                setMessage("");
              }}
            >
              Log In
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {isSignup && (
            <>
              <label>Display Name</label>
              <input
                type="text"
                placeholder="What should people call you?"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                maxLength={40}
                required
              />

              <label>Username</label>
              <input
                type="text"
                placeholder="e.g. little_dreamer"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                maxLength={20}
                required
              />
              <small className="auth-hint">
                3–20 characters. Letters, numbers and _ only.
              </small>
            </>
          )}

          {!isReset && (
            <>
              <label>Email Address</label>
              <input
                type="email"
                placeholder="your@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={isVerify}
                required
              />
            </>
          )}

          {isVerify && (
            <>
              <label>6-Digit Recovery Code</label>
              <input
                type="text"
                inputMode="numeric"
                placeholder="Enter code from email"
                value={otp}
                onChange={(e) =>
                  setOtp(e.target.value.replace(/\D/g, "").slice(0, 8))
                }
                maxLength={8}
                required
              />
            </>
          )}

          {!isForgot && !isVerify && (
            <>
              <label>{isReset ? "New Password" : "Password"}</label>
              <input
                type="password"
                placeholder="At least 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={6}
                required
              />
            </>
          )}

          {isReset && (
            <>
              <label>Confirm New Password</label>
              <input
                type="password"
                placeholder="Enter your new password again"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                minLength={6}
                required
              />
            </>
          )}

          {error && <div className="auth-error">{error}</div>}
          {message && <div className="auth-message">{message}</div>}

          <button className="auth-submit" type="submit" disabled={loading}>
            {loading
              ? "Please wait..."
              : isReset
                ? "Save New Password ✧"
                : isVerify
                  ? "Verify Code ✧"
                  : isForgot
                    ? "Send Recovery Code ✧"
                    : isSignup
                      ? "Create My Account ✧"
                      : "Enter My Little World ✧"}
          </button>
        </form>

        {isForgot || isVerify || isReset ? (
          <p className="auth-switch">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError("");
                setMessage("");
                setOtp("");
                setPassword("");
                setConfirmPassword("");
              }}
            >
              Back to Log In
            </button>
          </p>
        ) : (
          <>
            {!isSignup && (
              <p className="auth-switch">
                <button
                  type="button"
                  onClick={() => {
                    setMode("forgot");
                    setError("");
                    setMessage("");
                  }}
                >
                  Forgot Password?
                </button>
              </p>
            )}

            <p className="auth-switch">
              {isSignup
                ? "Already have an account?"
                : "New to this little world?"}{" "}
              <button
                type="button"
                onClick={() => {
                  setMode(isSignup ? "login" : "signup");
                  setError("");
                  setMessage("");
                }}
              >
                {isSignup ? "Log in" : "Sign up"}
              </button>
            </p>
          </>
        )}

        <div className="auth-footer">
          Made with love, letters & little dreams ♡
        </div>
      </div>
    </div>
  );
}
