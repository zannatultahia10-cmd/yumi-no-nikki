
import { useEffect, useMemo, useState, useRef } from "react";
import {
  BookHeart,
  BookOpen,
  CalendarDays,
  ChevronRight,
  Feather,
  Flower2,
  LockKeyhole,
  MoonStar,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Pencil,
  ImagePlus,
  Heart,
  Mail,
  LogOut,
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import "./index.css";
import "./Responsive.css";
import lottie from "lottie-web";
import WeatherWidget from "./WeatherWidget";
import VirtualPet from "./VirtualPet";
import Scrapbook from "./Scrapbook";
import WishJar from "./WishJar";
import TimeCapsule from "./TimeCapsule";
import MoodGarden from "./MoodGarden";
import MemoryGallery from "./MemoryGallery";
import SecretPages from "./SecretPages";
import MyLittleUniverse from "./MyLittleUniverse";
import { Globe } from "lucide-react";
import EmotionBottles from "./EmotionBottles";
import MyLifeTrain from "./MyLifeTrain";
import { TrainFront } from "lucide-react";
import DreamIsland from "./DreamIsland";
import { Palmtree } from "lucide-react";
import LittlePostOffice from "./LittlePostOffice";
import MyStoryLibrary from "./MyStoryLibrary";
import AuthPage from "./AuthPage";
import { supabase } from "./supabaseClient";
import DiaryExchange from "./DairyExchange.jsx";

import {
  readLocalAppData,
  writeLocalAppData,
  loadCloudData,
  saveCloudData,
  APP_STORAGE_KEYS,
  saveLocalSnapshot,
  loadLocalSnapshot,
  clearActiveAppData,
} from "./cloudSync";
import { subscribeToPush } from "./pushNotifications";





const THEMES = [
  { id: "dreamy", name: "Dreamy fairy", note: "Soft skies & little wishes", icon: "✦" },
  { id: "japanese", name: "Japanese", note: "Sakura, tea & quiet days", icon: "桜" },
  { id: "cute", name: "Cute pastel", note: "Sweet little moments", icon: "♡" },
  { id: "vintage", name: "Vintage", note: "Letters from another time", icon: "✉" },
  { id: "pinterest", name: "Pinterest", note: "A collage of everything", icon: "✿" },

  { id: "rose", name: "Rose", note: "A garden of pink roses", icon: "🌹" },
  { id: "lavender", name: "Lavender", note: "Soft purple daydreams", icon: "🪻" },
  { id: "vintage-cream", name: "Vintage Cream", note: "Warm antique paper", icon: "📜" },
  { id: "sakura", name: "Sakura", note: "Blossoms in spring", icon: "🌸" },
  { id: "midnight-blue", name: "Midnight Blue", note: "Under the midnight sky", icon: "🌙" },
  { id: "mint-garden", name: "Mint Garden", note: "Fresh green mornings", icon: "🌿" },
  { id: "peach-blossom", name: "Peach Blossom", note: "A little peach paradise", icon: "🍑" },
  { id: "starlight", name: "Starlight", note: "A sky full of stars", icon: "⭐" },
  { id: "mocha-brown", name: "Mocha Brown", note: "Warm coffee and books", icon: "☕" },
  { id: "cloudy-sky", name: "Cloudy Sky", note: "A peaceful cloudy day", icon: "☁" },
];


const MOODS = [
  { label: "Soft & peaceful", icon: "☁" },
  { label: "Blooming happy", icon: "🌷" },
  { label: "Lost in dreams", icon: "☾" },
  { label: "A little blue", icon: "🩷" },
  { label: "Heart full of love", icon: "♡" },
  { label: "Quiet & thoughtful", icon: "🕊" },
  { label: "Hopeful heart", icon: "✧" },
  { label: "Feeling magical", icon: "✨" },
];

const TAGS = [
  "Little moments",
  "Dear memories",
  "Dream fragments",
  "Letters to myself",
  "Things I adore",
  "A chapter of life",
  "Secret wishes",
  "Forever favourites",
];

const JOURNAL_COVERS = [
  {
    title: "Daily journal",
    subtitle: "Little moments from today",
    icon: "🧸",
    detail: "TODAY'S LITTLE STORY",
    tone: "daily",
  },
  {
    title: "Dream journal",
    subtitle: "A home for moonlit thoughts",
    icon: "🐰",
    detail: "DREAMS & WISHES",
    tone: "dream",
  },
  {
    title: "Memory book",
    subtitle: "Keep your favourite days",
    icon: "🐻",
    detail: "SAVED WITH LOVE",
    tone: "memory",
  },
];

function readEntries() {
  try {
    const saved = JSON.parse(
      localStorage.getItem("yume_entries") || "[]"
    );

    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function formatDate(value) {
  const date = value ? new Date(value) : new Date();

  if (Number.isNaN(date.getTime())) {
    return String(value || "");
  }

  return new Intl.DateTimeFormat("en", {
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(date);
}


const MONTH_NAMES = [
  "January", "February", "March", "April",
  "May", "June", "July", "August",
  "September", "October", "November", "December",
];

function MonthCard({ year, month , moments=[] }) {
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const today = new Date();

  const cells = Array.from(
    { length: firstDay + daysInMonth },
    (_, index) => index < firstDay ? null : index - firstDay + 1
  );

  return (
    <article className="month-card">
      <div className="month-card-heading">
        <span>{MONTH_NAMES[month]}</span>
        <span className="month-flower">✿</span>
      </div>

      <div className="calendar-weekdays">
        {["S", "M", "T", "W", "T", "F", "S"].map((day, i) => (
          <span key={i}>{day}</span>
        ))}
      </div>

      <div className="calendar-days">
        
          {cells.map((day, index) => {
  const dateKey = day
    ? `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`
    : "";

  const hasMoment = moments.some(item => item.date === dateKey);

  const isToday =
    day &&
    year === today.getFullYear() &&
    month === today.getMonth() &&
    day === today.getDate();

  return (
    <span
      key={index}
      className={`${isToday ? "calendar-today" : ""} ${hasMoment ? "has-moment" : ""}`}
      title={hasMoment ? "A special moment is saved here" : ""}
    >
      {day || ""}
      {hasMoment && <i className="moment-dot" />}
    </span>
  );
})}    


      </div>

      <span className="month-card-decoration">♡</span>
    </article>
  );
}


function ThemeAtmosphere({ theme }) {
  const particles = Array.from({ length: 22 }, (_, i) => i);

  return (
    <div
      className={`theme-atmosphere atmosphere-${theme}`}
      aria-hidden="true"
    >
      {theme === "dreamy" && (
        <>
          <div className="dream-bow bow-left">🎀</div>
          <div className="dream-bow bow-right">🎀</div>

          {particles.slice(0, 18).map((i) => (
            <span
              key={i}
              className={`float-particle love-particle p-${i % 6}`}
            >
              {i % 3 === 0
                ? "♡"
                : i % 3 === 1
                  ? "✿"
                  : "✧"}
            </span>
          ))}
        </>
      )}

      {theme === "japanese" && (
        <>
          <div className="japanese-ribbon">
            <span />
            <span />
          </div>

          {particles.map((i) => (
            <span
              key={i}
              className={`float-particle sakura-petal p-${i % 7}`}
            >
              ✿
            </span>
          ))}

          <span className="paper-fan fan-left">扇</span>
          <span className="paper-fan fan-right">扇</span>
        </>
      )}

      {theme === "cute" && (
        <>
          <div className="teddy teddy-left">🧸</div>
          <div className="teddy teddy-right">🧸</div>

          <span className="cute-prop chocolate">🍫</span>
          <span className="cute-prop bow-prop">🎀</span>
          <span className="cute-prop heart-prop">♡</span>
          <span className="cute-prop strawberry-prop">🍓</span>

          {particles.slice(0, 12).map((i) => (
            <span
              key={i}
              className={`float-particle cute-spark p-${i % 6}`}
            >
              {i % 2 ? "♡" : "✧"}
            </span>
          ))}
        </>
      )}

      {theme === "vintage" && (
        <>
          <div className="vintage-object typewriter">⌨</div>
          <div className="vintage-object pocket-watch">◷</div>
          <div className="vintage-object wax-seal">✉</div>

          <div className="newspaper-ribbon">
            THE LITTLE DAILY · EST. 19—
          </div>

          {particles.slice(0, 16).map((i) => (
            <span
              key={i}
              className={`float-particle old-leaf p-${i % 7}`}
            >
              ❧
            </span>
          ))}
        </>
      )}

      {theme === "pinterest" && (
        <>
          <div className="retro-camera">📷</div>

          <div className="polaroid polaroid-one">
            <span>✿</span>
          </div>

          <div className="polaroid polaroid-two">
            <span>☁</span>
          </div>

          <div className="polaroid polaroid-three">
            <span>🌿</span>
          </div>

          <div className="pinterest-sticker">
            little
            <br />
            moments
          </div>

          {particles.slice(0, 10).map((i) => (
            <span
              key={i}
              className={`float-particle ghibli-dust p-${i % 6}`}
            >
              ✦
            </span>
          ))}
        </>
      )}
    </div>
  );
}

export default function App() {
  const [theme, setTheme] = useState(
    () => localStorage.getItem("yume_theme") || "dreamy"
  );

  const [entries, setEntries] = useState(readEntries);
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [mood, setMood] = useState("Peaceful");
  const [tag, setTag] = useState("Little moments");
 const [entryVisibility, setEntryVisibility] = useState("private");
  const [editingEntryId, setEditingEntryId] = useState(null);
  const [selectedEntry, setSelectedEntry] = useState(null);
const [entryReactions, setEntryReactions] = useState([]);
const [entryComments, setEntryComments] = useState([]);
const [entryCommentText, setEntryCommentText] = useState("");
const [entryActivityLoading, setEntryActivityLoading] = useState(false);
 const [activeView, setActiveView] = useState("today");
  const [currentUser, setCurrentUser] = useState(null);
const [passwordRecoveryMode, setPasswordRecoveryMode] = useState(false);
  const [pushEnabled, setPushEnabled] = useState(false);
const [pushLoading, setPushLoading] = useState(false);
const [pushMessage, setPushMessage] = useState("");
  
const handleEnablePush = async () => {
  if (!currentUser?.id) {
    setPushMessage("Please sign in first ♡");
    return;
  }

  try {
    setPushLoading(true);
    setPushMessage("");

    await subscribeToPush(supabase, currentUser.id);

    setPushEnabled(true);
    setPushMessage("Notifications enabled successfully! ♡");
  } catch (error) {
    console.error("Push notification error:", error);
    setPushMessage(error.message || "Could not enable notifications.");
  } finally {
    setPushLoading(false);
  }
};


const handleTestPush = async () => {
  try {
    const registration = await navigator.serviceWorker.ready;

    await registration.showNotification("Yume no Nikki ♡", {
      body: "Your push notification is working!",
      icon: "/favicon.ico",
      data: { url: "/" },
    });

    alert("Test notification displayed successfully! ♡");
  } catch (error) {
    console.error("Test push error:", error);
    alert(error.message || "Test notification failed.");
  }
};



const [authLoading, setAuthLoading] = useState(true);
  const [appDataReady, setAppDataReady] = useState(false);

 
useEffect(() => {
  if (authLoading || !currentUser?.id) return;

  const backupKey = `yume_local_backup:before_sync:${currentUser.id}`;

  if (!localStorage.getItem(backupKey)) {
    saveLocalSnapshot(`before_sync:${currentUser.id}`);
    console.log("Yume local backup created successfully.");
  }
}, [authLoading, currentUser]);



useEffect(() => {
  let cancelled = false;

  const restoreAppData = async () => {
    if (!currentUser?.id) {
      setAppDataReady(true);
      return;
    }

    setAppDataReady(false);

    try {
      // Clear all previous active data
      clearActiveAppData();

      setEntries([]);
      setMoments([]);
      setTheme("dreamy");

      const cloudData = await loadCloudData(currentUser.id);

      if (cancelled) return;

      if (cloudData && Object.keys(cloudData).length > 0) {
        // Restore only this account's cloud data
        writeLocalAppData(cloudData);

        setTheme(
          typeof cloudData.yume_theme === "string"
            ? cloudData.yume_theme
            : "dreamy"
        );

        setEntries(
          Array.isArray(cloudData.yume_entries)
            ? cloudData.yume_entries
            : []
        );

        setMoments(
          Array.isArray(cloudData.yume_calendar_moments)
            ? cloudData.yume_calendar_moments
            : []
        );

        console.log("Yume Account Cloud Data Restored!");
      } else {
        // New account: start with empty data
        console.log("New Account: Started With Empty Data.");
      }

      if (cancelled) return;

      setAppDataReady(true);
    } catch (error) {
      console.error("Yume Cloud Restore Error:", error);

      if (!cancelled) {
        setAppDataReady(true);
      }
    }
  };

  restoreAppData();

  return () => {
    cancelled = true;
  };
}, [authLoading, currentUser?.id]);


useEffect(() => {
  if (authLoading || !currentUser?.id || !appDataReady) return;

  let lastSavedSnapshot = "";
  let isSaving = false;
  let cancelled = false;

  const syncAppData = async () => {
if (!currentUser?.id || !appDataReady || isSaving || cancelled) return;
    const localData = readLocalAppData();
    const snapshot = JSON.stringify(localData);

    if (snapshot === lastSavedSnapshot) return;

    isSaving = true;

    try {
      await saveCloudData(currentUser.id, localData);

      if (cancelled) return;

      lastSavedSnapshot = snapshot;
      console.log("Yume Auto-save Successful!");
    } catch (error) {
      console.error("Yume Auto-save Error:", error);
    } finally {
      isSaving = false;
    }
  };

  syncAppData();

  const intervalId = setInterval(syncAppData, 5000);

  return () => {
    cancelled = true;
    clearInterval(intervalId);
  };
}, [authLoading, currentUser?.id, appDataReady]);



  




  const [search, setSearch] = useState("");
  const [filterMood, setFilterMood] = useState("All");
  const [notice, setNotice] = useState("");
const [calendarYear, setCalendarYear] = useState(
  new Date().getFullYear()
);
const [showWelcome, setShowWelcome] = useState(true);

const openDiary = () => {
  setShowWelcome(false);
};
const [moments, setMoments] = useState(() => {
  try {
    return JSON.parse(localStorage.getItem("yume_calendar_moments") || "[]");
  } catch {
    return [];
  }
});

const [momentDate, setMomentDate] = useState(() => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
});

const [momentTitle, setMomentTitle] = useState("");
const [momentNote, setMomentNote] = useState("");
const [momentReminder, setMomentReminder] = useState(false);

useEffect(() => {
  fetch("/animations/shy-bunny.json")
    .then((res) => {
      if (!res.ok) throw new Error("Bunny animation not found");
      return res.json();
    })
    .then(setBunnyAnimation)
    .catch(console.error);
}, []);

 useEffect(() => {
  if (!appDataReady) return;

  localStorage.setItem("yume_theme", theme);
  document.documentElement.dataset.theme = theme;
}, [theme, appDataReady]);

  useEffect(() => {
  if (!appDataReady) return;

  localStorage.setItem("yume_entries", JSON.stringify(entries));
}, [entries, appDataReady]);


 useEffect(() => {
  if (!appDataReady) return;

  localStorage.setItem("yume_calendar_moments", JSON.stringify(moments));
}, [moments, appDataReady]);

useEffect(() => {
  let mounted = true;

  const initializeAuth = async () => {
    const { data, error } = await supabase.auth.getSession();

    if (!mounted) return;

    if (error) {
      console.error("Session error:", error);
    }

    setCurrentUser(data?.session?.user ?? null);
    setAuthLoading(false);
  };

  initializeAuth();

  const {
    data: { subscription },
  } = supabase.auth.onAuthStateChange((event, session) => {
  if (!mounted) return;

  if (event === "PASSWORD_RECOVERY") {
    setPasswordRecoveryMode(true);
    setActiveView("exchange");
  }

  setCurrentUser(session?.user ?? null);
  setAuthLoading(false);
});

  return () => {
    mounted = false;
    subscription.unsubscribe();
  };
}, []);

 


const saveMoment = async () => {
  if (!momentTitle.trim() && !momentNote.trim()) return;

  const newMoment = {
    id: Date.now(),
    date: momentDate,
    title: momentTitle.trim() || "Un joli souvenir",
    note: momentNote.trim(),
    reminder: momentReminder,
  };

  setMoments(current => [...current, newMoment]);
console.log("Calendar user:", currentUser?.id);
console.log("Supabase URL:", import.meta.env.VITE_SUPABASE_URL);
  
const { data: sessionData, error: sessionError } =
  await supabase.auth.getSession();
console.log("Actual Supabase client URL:", supabase.supabaseUrl);
console.log("Session user:", sessionData?.session?.user?.id);
console.log("Session error:", sessionError);
console.log("Current user:", currentUser?.id);

if (momentReminder && currentUser?.id) {
    const scheduledFor = new Date(
  `${momentDate}T00:00:00+06:00`
).toISOString();


    const { error } = await supabase
      .from("scheduled_push_notifications")
      
      
      .upsert({
        user_id: currentUser.id,
        source_type: "calendar_moment",
        source_id: String(newMoment.id),
        title: "A special day is here ♡",
        body: `${newMoment.title} is today. Take a little moment to celebrate!`,
        url: "/",
        scheduled_for: scheduledFor,
      }, {
        onConflict: "user_id,source_type,source_id",
      });

    if (error) {
      console.error("Calendar reminder scheduling failed:", error);
    }
  }

  setMomentTitle("");
  setMomentNote("");
  setMomentReminder(false);
};

const deleteMoment = async (id) => {
  setMoments(current => current.filter(item => item.id !== id));

  if (currentUser?.id) {
    const { error } = await supabase
      .from("scheduled_push_notifications")
      .delete()
      .eq("user_id", currentUser.id)
      .eq("source_type", "calendar_moment")
      .eq("source_id", String(id));

    if (error) {
      console.error("Calendar reminder deletion failed:", error);
    }
  }
};



  const today = new Intl.DateTimeFormat("en", {
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(new Date());

  const activeTheme =
    THEMES.find((item) => item.id === theme) || THEMES[0];

  const filteredEntries = useMemo(() => {
    const query = search.trim().toLowerCase();

    return entries.filter((entry) => {
      const content =
        `${entry.title || ""} ${entry.text || ""}`.toLowerCase();

      const matchesText =
        !query || content.includes(query);

      const matchesMood =
        filterMood === "All" || entry.mood === filterMood;

      return matchesText && matchesMood;
    });
  }, [entries, search, filterMood]);

const loadEntryActivity = async (diaryId) => {
  if (!diaryId) return;

  setEntryActivityLoading(true);

  try {
    const [reactionResult, commentResult] = await Promise.all([
      supabase
        .from("diary_reactions")
        .select("id, user_id, reaction_type")
        .eq("diary_id", diaryId),

      supabase
        .from("diary_comments")
        .select("id, user_id, content, created_at")
        .eq("diary_id", diaryId)
        .order("created_at", { ascending: true }),
    ]);

    if (reactionResult.error) throw reactionResult.error;
    if (commentResult.error) throw commentResult.error;

    setEntryReactions(reactionResult.data || []);

    const comments = commentResult.data || [];
    const userIds = [...new Set(comments.map((item) => item.user_id))];

    let profiles = [];

    if (userIds.length > 0) {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, username, display_name, avatar_url")
        .in("id", userIds);

      if (error) throw error;
      profiles = data || [];
    }

    setEntryComments(
      comments.map((comment) => ({
        ...comment,
        author: profiles.find(
          (person) => person.id === comment.user_id
        ),
      }))
    );
  } catch (error) {
    console.error("Diary activity loading failed:", error);
    setNotice(error.message || "Could not load diary activity.");
  } finally {
    setEntryActivityLoading(false);
  }
};

const handleEntryReaction = async (reactionType) => {
  if (!currentUser?.id || !selectedEntry?.supabaseId) return;

  const existing = entryReactions.find(
    (item) => item.user_id === currentUser.id
  );

  try {
    if (existing) {
      const { error } = await supabase
        .from("diary_reactions")
        .delete()
        .eq("id", existing.id);

      if (error) throw error;

      if (existing.reaction_type === reactionType) {
        await loadEntryActivity(selectedEntry.supabaseId);
        return;
      }
    }

    const { error } = await supabase
      .from("diary_reactions")
      .insert({
        diary_id: selectedEntry.supabaseId,
        user_id: currentUser.id,
        reaction_type: reactionType,
      });

    if (error) throw error;

    await loadEntryActivity(selectedEntry.supabaseId);
  } catch (error) {
    setNotice(error.message || "Could not update reaction.");
  }
};

const addEntryComment = async () => {
  const content = entryCommentText.trim();

  if (!content || !currentUser?.id || !selectedEntry?.supabaseId) {
    return;
  }

  try {
    const { error } = await supabase
      .from("diary_comments")
      .insert({
        diary_id: selectedEntry.supabaseId,
        user_id: currentUser.id,
        content,
      });

    if (error) throw error;

    setEntryCommentText("");
    await loadEntryActivity(selectedEntry.supabaseId);
  } catch (error) {
    setNotice(error.message || "Could not send comment.");
  }
};

const deleteEntryComment = async (commentId) => {
  if (!currentUser?.id) return;

  if (!window.confirm("Delete this comment?")) return;

  const { error } = await supabase
    .from("diary_comments")
    .delete()
    .eq("id", commentId)
    .eq("user_id", currentUser.id);

  if (error) {
    setNotice(error.message || "Could not delete comment.");
    return;
  }

  setEntryComments((previous) =>
    previous.filter((item) => item.id !== commentId)
  );
};

 const editEntry = (entry) => {
  setTitle(entry.title || "");
  setText(entry.text || "");
  setMood(entry.mood || MOODS[0].label);
  setTag(entry.tag || "Little moments");
  setEntryVisibility(entry.visibility || "private");
  setEditingEntryId(entry.id);
  setActiveView("today");

  window.setTimeout(() => {
    document
      .getElementById("entry-editor")
      ?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, 100);
};
    


    const saveEntry = async () => {
  if (!text.trim()) {
    setNotice("Write a little something before saving your page.");
    return;
  }

  if (entryVisibility !== "private" && !currentUser?.id) {
    setNotice("Please sign in before sharing a diary page.");
    window.setTimeout(() => setNotice(""), 4000);
    return;
  }

  const entryTitle = title.trim() || "A little note to remember";

  // EDIT EXISTING ENTRY
  if (editingEntryId !== null) {
    const oldEntry = entries.find(
      (entry) => entry.id === editingEntryId
    );

    if (!oldEntry) return;

    if (oldEntry.supabaseId && !currentUser?.id) {
      setNotice("Please sign in to edit this saved diary.");
      return;
    }

    let supabaseId = oldEntry.supabaseId || null;

    if (supabaseId) {
      const { error } = await supabase
        .from("diaries")
        .update({
  title: entryTitle,
  content: text.trim(),
  visibility: entryVisibility,
  mood: mood,
  tag: tag,
  updated_at: new Date().toISOString(),
})
        .eq("id", supabaseId)
        .eq("user_id", currentUser.id);

      if (error) {
        console.error("Diary update failed:", error);
        setNotice(`Could not update diary: ${error.message}`);
        return;
      }
    } else if (entryVisibility !== "private" && currentUser?.id) {
      const { data, error } = await supabase
        .from("diaries")
        .insert({
          user_id: currentUser.id,
          title: entryTitle,
          content: text.trim(),
          visibility: entryVisibility,
          mood: mood,
          tag: tag,
        })
        .select("id")
        .single();

      if (error) {
        console.error("Diary sharing failed:", error);
        setNotice(`Could not share diary: ${error.message}`);
        return;
      }

      supabaseId = data.id;
    }

    const updatedEntry = {
      ...oldEntry,
      supabaseId,
      title: entryTitle,
      text: text.trim(),
      mood,
      tag,
      visibility: entryVisibility,
    };

    setEntries((current) =>
      current.map((entry) =>
        entry.id === editingEntryId ? updatedEntry : entry
      )
    );

    setEditingEntryId(null);
    setTitle("");
    setText("");
    setEntryVisibility("private");
    setNotice("Your diary has been updated. ♡");
    setActiveView("memories");

    window.setTimeout(() => setNotice(""), 3200);
    return;
  }

  // SAVE NEW ENTRY
  let supabaseId = null;

  if (currentUser?.id) {
    const { data, error } = await supabase
      .from("diaries")
      .insert({
        user_id: currentUser.id,
        title: entryTitle,
        content: text.trim(),
        visibility: entryVisibility,
        mood: mood,
        tag: tag,
      })
      .select("id")
      .single();

    if (error) {
      console.error("Diary cloud save failed:", error);
      setNotice(`Could not save to your account: ${error.message}`);
      return;
    }

    supabaseId = data.id;
  }

  const newEntry = {
    id: Date.now(),
    supabaseId,
    title: entryTitle,
    text: text.trim(),
    theme,
    mood,
    tag,
    visibility: entryVisibility,
    date: new Date().toISOString(),
  };

  setEntries((current) => [newEntry, ...current]);
  setTitle("");
  setText("");
  setEntryVisibility("private");
  setNotice(
    currentUser?.id
      ? "Your diary page has been saved to your account. ♡"
      : "Your private page has been tucked away on this device."
  );
  setActiveView("memories");

  window.setTimeout(() => setNotice(""), 3200);
};


  const deleteEntry = async (id) => {
  const entry = entries.find((item) => item.id === id);

  if (!entry) return;

  // Delete from Supabase first
  if (entry.supabaseId && currentUser?.id) {
    const { error } = await supabase
      .from("diaries")
      .delete()
      .eq("id", entry.supabaseId)
      .eq("user_id", currentUser.id);

    if (error) {
      console.error("Diary deletion failed:", error);
      setNotice("Could not delete diary. Please try again.");
      window.setTimeout(() => setNotice(""), 3200);
      return;
    }
  }

  // Remove from the app only after successful cloud deletion
  setEntries((current) =>
    current.filter((item) => item.id !== id)
  );

  setNotice("Your diary has been deleted. ♡");
  window.setTimeout(() => setNotice(""), 3200);
};

  const goToWrite = () => {
    setActiveView("today");

    window.setTimeout(() => {
      document
        .getElementById("entry-editor")
        ?.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
    }, 100);
  };
const [bunnyAnimation, setBunnyAnimation] = useState(null);
const bunnyContainer = useRef(null);

useEffect(() => {
  fetch("/animations/shy-bunny.json")
    .then((res) => {
      if (!res.ok) throw new Error("Bunny JSON not found");
      return res.json();
    })
    .then(setBunnyAnimation)
    .catch(console.error);
}, []);

useEffect(() => {
  if (!bunnyAnimation || !bunnyContainer.current) return;

  const animation = lottie.loadAnimation({
    container: bunnyContainer.current,
    renderer: "svg",
    loop: true,
    autoplay: true,
    animationData: bunnyAnimation,
  });

  return () => animation.destroy();
}, [bunnyAnimation]);
 


const handleLogout = async () => {
  if (!currentUser?.id) return;

  try {
    // Save this account's data separately
    saveLocalSnapshot(`account:${currentUser.id}`);

    const { error } = await supabase.auth.signOut();

    if (error) {
      console.error("Logout error:", error);
      return;
    }

    // Stop saving account data
    setAppDataReady(false);

    // Clear active account data
    clearActiveAppData();

    // Restore Guest Backup
    const guestData = loadLocalSnapshot("guest");

    if (guestData) {
      writeLocalAppData(guestData);

      setEntries(
        Array.isArray(guestData.yume_entries)
          ? guestData.yume_entries
          : []
      );

      setMoments(
        Array.isArray(guestData.yume_calendar_moments)
          ? guestData.yume_calendar_moments
          : []
      );

      setTheme(
        typeof guestData.yume_theme === "string"
          ? guestData.yume_theme
          : "dreamy"
      );
    } else {
      setEntries([]);
      setMoments([]);
      setTheme("dreamy");
    }

    setCurrentUser(null);
    setActiveView("exchange");

    console.log("Yume account logged out. Guest data restored.");
  } catch (error) {
    console.error("Logout error:", error);
  }
};




return (
  <div className="app-shell" data-theme={theme}>
    <AnimatePresence initial={false}>
      {showWelcome && (
        <motion.div
          className="welcome-screen"
          initial={{ opacity: 1 }}
          exit={{
            opacity: 0,
            scale: 1.08,
            filter: "blur(12px)",
          }}
          transition={{ duration: 0.85, ease: "easeInOut" }}
        >
          <div className="welcome-glow glow-pink" />
          <div className="welcome-glow glow-purple" />

          <motion.div
            className="welcome-content"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1 }}
          >
            <span className="welcome-top-label">
              ✧ A LITTLE WORLD OF YOUR OWN ✧
            </span>

          <div
  className="welcome-bunny"
  ref={bunnyContainer}
  style={{
    width: "230px",
    height: "230px",
    margin: "15px auto",
  }}
/>
            
            <motion.div
              className="welcome-sparkle sparkle-one"
              animate={{ rotate: 360, scale: [0.8, 1.2, 0.8] }}
              transition={{ duration: 5, repeat: Infinity }}
            >
              ✧
            </motion.div>

            <motion.div
              className="welcome-sparkle sparkle-two"
              animate={{ y: [0, -12, 0], opacity: [0.4, 1, 0.4] }}
              transition={{ duration: 2.5, repeat: Infinity }}
            >
              ♡
            </motion.div>

            <h1>
              Welcome to
              <br />
              <em>Yume no Nikki</em>
            </h1>

            <p className="welcome-message">
              A little place for your dreams, memories
              <br />
              and all the beautiful moments of life.
            </p>

            <div className="welcome-book">
              <motion.div
                className="book-pages"
                animate={{ rotateY: [0, -22, 0] }}
                transition={{
                  duration: 3.5,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
              >
                <span>♡</span>
              </motion.div>
              <span className="book-decoration">✿</span>
            </div>

            <motion.button
              className="welcome-enter"
              onClick={openDiary}
              whileHover={{ scale: 1.06, y: -3 }}
              whileTap={{ scale: 0.95 }}
            >
              Open my diary
              <ChevronRight size={17} />
            </motion.button>

            <span className="welcome-bottom-note">
              MADE WITH LITTLE DREAMS & LOTS OF LOVE ♡
            </span>
          </motion.div>
        </motion.div>
      )}
   
         
</AnimatePresence>
      <aside className="sidebar">
        <a
          className="brand"
          href="#top"
          onClick={() => setActiveView("today")}
        >
          <span className="brand-mark">
            <BookHeart size={21} strokeWidth={1.5} />
          </span>

          <span>
            <strong>yume no nikki</strong>
            <small>夢の日記 · diary of dreams</small>
          </span>
        </a>
<div className="push-notification-box">
  <button
    onClick={handleEnablePush}
    disabled={pushLoading}
  >
    {pushLoading ? "Enabling..." : "♡ Enable Notifications"}
  </button>

  <button
  onClick={handleTestPush}
  disabled={!pushEnabled}
>
  ♡ Send Test Push
</button>

  {pushMessage && <p>{pushMessage}</p>}
</div>
        <div className="sidebar-caption">YOUR LITTLE WORLD</div>

        <nav className="side-nav" aria-label="Main navigation">

<button
  className={`nav-item ${activeView === "exchange" ? "active" : ""}`}
  onClick={() => setActiveView("exchange")}
>
  <Mail size={18} />
  <span>Diary Exchange</span>
</button>


          <button
            className={activeView === "today" ? "active" : ""}
            onClick={() => setActiveView("today")}
          >
            <Feather size={17} />
            <span>Today’s page</span>
          </button>

          <button
            className={activeView === "memories" ? "active" : ""}
            onClick={() => setActiveView("memories")}
          >
            <BookOpen size={17} />
            <span>My memories</span>
            <em>{entries.length}</em>
          </button>

          <button
            className={activeView === "dreams" ? "active" : ""}
            onClick={() => {
              setActiveView("dreams");
              setFilterMood("All");
            }}
          >
            <MoonStar size={17} />
            <span>Dream notes</span>
          </button>
<button
  className={activeView === "calendar" ? "active" : ""}
  onClick={() => setActiveView("calendar")}
>
  <CalendarDays size={17} />
  <span>My calendar</span>
</button>
<button
  className={activeView === "scrapbook" ? "active" : ""}
  onClick={() => setActiveView("scrapbook")}
>
  <BookHeart size={17} />
  <span>Scrapbook Studio</span>
</button>
<button
  className={activeView === "wishjar" ? "active" : ""}
  onClick={() => setActiveView("wishjar")}
>
  <Sparkles size={17} />
  <span>Wish Jar</span>
</button>

<button
  className={activeView === "timecapsule" ? "active" : ""}
  onClick={() => setActiveView("timecapsule")}
>
  <LockKeyhole size={17} />
  <span>Time Capsule</span>
</button>

<button
  className={`nav-item ${activeView === "moodgarden" ? "active" : ""}`}
  onClick={() => setActiveView("moodgarden")}
>
  <Flower2 size={18} />
  <span>Mood Garden</span>
</button>

<button
  className={`nav-item ${activeView === "memorygallery" ? "active" : ""}`}
  onClick={() => setActiveView("memorygallery")}
>
  <ImagePlus size={18} />
  <span>Memory Gallery</span>
</button>

<button
  className={`nav-item ${activeView === "secretpages" ? "active" : ""}`}
  onClick={() => setActiveView("secretpages")}
>
  <LockKeyhole size={18} />
  <span>Secret Pages</span>
</button>

<button
  className={`nav-item ${activeView === "universe" ? "active" : ""}`}
  onClick={() => setActiveView("universe")}
>
  <Globe size={18} />
  <span>My Little Universe</span>
</button>

<button onClick={() => setActiveView("emotions")}>
  <Heart />
  Emotion Bottles
</button>

<button
  className="nav-item"
  onClick={() => setActiveView("lifetrain")}
>
  <TrainFront size={18} />
  <span>My Life Train</span>
</button>


<button
  className="nav-item"
  onClick={() => setActiveView("dreamisland")}
>
  <Palmtree size={18} />
  <span>Dream Island</span>
</button>

<button
  className="nav-item"
  onClick={() => setActiveView("postoffice")}
>
  <Mail size={18} />
  <span>Little Post Office</span>
</button>

<button
  className="nav-item"
  onClick={() => setActiveView("storylibrary")}
>
  <BookOpen size={18} />
  <span>My Story Library</span>
</button>






        </nav>

        <div className="sidebar-divider" />

        <div className="sidebar-caption">YOUR COLLECTION</div>

        <div className="collection-link">
          <span className="collection-dot rose" />
          Daily journal
        </div>

        <div className="collection-link">
          <span className="collection-dot lilac" />
          Little dreams
        </div>

        <div className="collection-link">
          <span className="collection-dot sage" />
          Memory garden
        </div>

        <div className="sidebar-bottom">
          <div className="privacy-note">
            <LockKeyhole size={15} />

            <span>
              <strong>A quiet place, just yours.</strong>
              <small>
                Your entries stay in this browser for now.
              </small>
            </span>
          </div>

          <div className="sidebar-footer">
            MADE OF LITTLE MOMENTS <span>✿</span>
          </div>
        </div>
      </aside>

      <main className="main-content" id="top">
        <header className="topbar">
          <div className="breadcrumb">
            <span>MY JOURNAL</span>
            <i>/</i>
            <strong>
              {activeView === "today"
  ? "TODAY"
  : activeView === "dreams"
    ? "DREAM NOTES"
    : activeView === "memories"
      ? "MY MEMORIES"
      : activeView === "calendar"
        ? "MY CALENDAR"
        : activeView === "scrapbook"
          ? "SCRAPBOOK STUDIO"
          : activeView === "wishjar"
            ? "WISH JAR"
            : activeView === "timecapsule"
              ? "TIME CAPSULE"
              : activeView === "storylibrary"
                ? "MY STORY LIBRARY"
                : ""}
            </strong>
          </div>

          <div className="topbar-right">
            <span className="today-date">
              <CalendarDays size={15} />
              {today}
            </span>

            <button
              className="new-entry-button"
              onClick={goToWrite}
            >
              <Plus size={16} />
              New entry
            </button>
          </div>
        </header>

        {activeView === "today" && (
          <>
            <section className="welcome-row">
              <div>
                <div className="eyebrow">
                  <Sparkles size={13} />
                  A SOFT PLACE TO LAND
                </div>

                <h1>
                  Collect moments,
                  <br />
                  <em>not things.</em>
                </h1>

                <p>
                  A little space for your thoughts, dreams, and all the
                  lovely things in between.
                </p>
              </div>

              <div className="welcome-stamp">
                <span className="stamp-flower">✿</span>
                <span>TAKE A BREATH</span>
                <small>
                  you are right
                  <br />
                  where you need to be
                </small>
              </div>
            </section>
<WeatherWidget />
<VirtualPet />

            <section className={`magic-banner banner-${theme}`}>
              <div className="banner-copy">
                <span className="hero-kicker">
                  A LITTLE NOTE TO YOURSELF
                </span>

                <h2>
                  Every day holds
                  <br />
                  <em>a little bit of magic.</em>
                </h2>

                <p>
                  Make room for the moments you never want to forget.
                </p>

                <button onClick={goToWrite}>
                  Write today’s story
                  <ChevronRight size={16} />
                </button>
              </div>

              <div className="banner-art" aria-hidden="true">
                <span className="banner-orbit orbit-one" />
                <span className="banner-orbit orbit-two" />

                <span className="banner-main-emoji">
                  {theme === "dreamy"
                    ? "🩷"
                    : theme === "japanese"
                      ? "🌿"
                      : theme === "cute"
                        ? "🎀"
                        : theme === "vintage"
                          ? "📰"
                          : "🌹"}
                </span>

                <span className="banner-float float-a">✦</span>
                <span className="banner-float float-b">♡</span>
                <span className="banner-float float-c">✿</span>
              </div>

              <div className="hero-caption">
                <span>01 / 05</span>
                <i />
                {activeTheme.name.toUpperCase()}
              </div>
            </section>

            <section className="theme-section">
              <div className="section-heading">
                <div>
                  <span className="eyebrow">MAKE IT YOURS</span>
                  <h2>Choose your little world</h2>
                </div>

                <span className="section-note">
                  A different mood for every page
                </span>
              </div>

              <div className="theme-grid">
                {THEMES.map((item) => (
                  <button
                    key={item.id}
                    className={`theme-card ${
                      theme === item.id ? "selected" : ""
                    }`}
                    onClick={() => setTheme(item.id)}
                  >
                    <span className={`theme-swatch swatch-${item.id}`}>
                      {item.icon}
                    </span>

                    <span className="theme-card-copy">
                      <strong>{item.name}</strong>
                      <small>{item.note}</small>
                    </span>

                    {theme === item.id && (
                      <span className="theme-check">✓</span>
                    )}
                  </button>
                ))}
              </div>
            </section>

            <section className="journal-collection">
              <div className="section-heading">
                <div>
                  <span className="eyebrow">
                    A HOME FOR EVERY THOUGHT
                  </span>
                  <h2>Your journals</h2>
                </div>

                <motion.button
  className="memories-link"
  onClick={() => setActiveView("memories")}
  whileHover={{ y: -3, scale: 1.04 }}
  whileTap={{ scale: 0.96 }}
>
  <span className="memories-link-icon">
    <BookHeart size={17} />
  </span>

  <span className="memories-link-text">
    <strong>View memories</strong>
    <small>{entries.length} little moments saved</small>
  </span>

  <span className="memories-link-arrow">
    <ChevronRight size={17} />
  </span>
</motion.button>
              </div>

              <div className="journal-grid">
                {JOURNAL_COVERS.map((book, index) => (
                  <motion.button
                    whileHover={{
                      y: -7,
                      rotate: index === 1 ? 1 : -1,
                    }}
                    whileTap={{ scale: 0.98 }}
                    key={book.title}
                    className={`journal-card cartoon-${book.tone}`}
                    onClick={() => {
                      setActiveView(
                        index === 1 ? "dreams" : "memories"
                      );
                    }}
                  >
                    <span className="journal-card-sticker">
                      {book.icon}
                    </span>

                    <span className="journal-card-spark">✦</span>
                    <span className="journal-card-detail">
                      {book.detail}
                    </span>

                    <strong>{book.title}</strong>
                    <small>{book.subtitle}</small>

                    <span className="journal-card-open">
                      Open book
                      <ChevronRight size={14} />
                    </span>
                  </motion.button>
                ))}
              </div>
            </section>

            {/* TODAY'S DIARY */}
            <section className="editor-section" id="entry-editor">
              <div className="section-heading">
                <div>
                  <span className="eyebrow">
                    A PAGE JUST FOR TODAY
                  </span>
                  <h2>Dear diary...</h2>
                </div>

                <span className="paper-date">
                  {formatDate(new Date())}
                </span>
              </div>

              {/* SPIRAL NOTEBOOK */}
              <div className="editor-card">
                <div className="editor-topline">
                  <span>
                    <Feather size={15} />
                    YOUR PRIVATE PAGE
                  </span>

                  <span className="editor-number">
                    NO. {String(entries.length + 1).padStart(3, "0")}
                  </span>
                </div>

                <input
                  className="entry-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Give this memory a title..."
                  maxLength={90}
                />

                <textarea
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="What's on your mind today? Start anywhere. This page is yours..."
                  rows={7}
                />
              </div>

              <div className="privacy-option">
  <label>Who can read this?</label>

  <div className="option-info">
    <select
      value={entryVisibility}
      onChange={(e) => setEntryVisibility(e.target.value)}
    >
      <option value="private">Only me</option>
      <option value="friends">Friends only</option>
      <option value="public">Everyone (public)</option>
    </select>
  </div>
</div>

              {/* OPTIONS BELOW THE NOTEBOOK */}
              <div className="notebook-controls">
                <label className="notebook-option mood-option">
                  <span className="option-icon">☁</span>

                  <span className="option-info">
                    <small>TODAY I FEEL</small>

                    <select
                      value={mood}
                      onChange={(e) => setMood(e.target.value)}
                    >
                      {MOODS.map((item) => (
                        <option
                          key={item.label}
                          value={item.label}
                        >
                          {item.icon} {item.label}
                        </option>
                      ))}
                    </select>
                  </span>

                  <span className="option-decoration">✿</span>
                </label>

                <label className="notebook-option tag-option">
                  <span className="option-icon">🎀</span>

                  <span className="option-info">
                    <small>THIS PAGE IS</small>

                    <select
                      value={tag}
                      onChange={(e) => setTag(e.target.value)}
                    >
                      {TAGS.map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </select>
                  </span>

                  <span className="option-decoration">♡</span>
                </label>

                <span className="word-count">
                  {text.trim()
                    ? text.trim().split(/\s+/).length
                    : 0}{" "}
                  words
                </span>

                <button
                  className="save-button"
                  onClick={saveEntry}
                >
                  {editingEntryId !== null ? "Save changes" : "Save this page"}
                  <Sparkles size={15} />
                </button>
              </div>

              {notice && (
                <p className="notice-message" role="status">
                  {notice}
                </p>
              )}




            </section>
          </>
        )}


{activeView === "calendar" && (
  <section className="calendar-view">
    <div className="welcome-row calendar-welcome">
      <div>
        <div className="eyebrow">
          <CalendarDays size={14} />
          A YEAR FULL OF LITTLE MOMENTS
        </div>

        <h1>
          My little
          <br />
          <em>calendar.</em>
        </h1>

        <p>
          Twelve months, countless memories and
          beautiful little days.
        </p>
      </div>

      <div className="calendar-stamp">✿</div>
    </div>

    <section className="french-letter">
  <div className="letter-decoration">✿</div>

  <div className="letter-heading">
    <span className="letter-eyebrow"> MOMENTS</span>
    <h2>UNFORGETTABLE LITTLE MOMENTS
</h2>
    <p>My Little Memories
Some days deserve a special place in our hearts.</p>
    <span className="letter-divider">❧ ───────── ♡ ───────── ❧</span>
  </div>

  <div className="letter-form">
    <label>
      DATE SPÉCIAL
      <input
        type="date"
        value={momentDate}
        onChange={e => setMomentDate(e.target.value)}
      />
    </label>

    <label>
      SPECIAL DATE
      <input
        type="text"
        value={momentTitle}
        onChange={e => setMomentTitle(e.target.value)}
        placeholder="TITLE OF YOUR MEMORY
A day to remember..."
        maxLength={70}
      />
    </label>

    <label>
      A LITTLE LETTER
      <textarea
        value={momentNote}
        onChange={e => setMomentNote(e.target.value)}
        placeholder="WRITE HERE WHAT YOU WANT TO KEEP IN YOUR HEART..."
        rows={3}
      />
    </label>

    <label className="letter-reminder">
      <input
        type="checkbox"
        checked={momentReminder}
        onChange={e => setMomentReminder(e.target.checked)}
      />
      <span>♡Remind me of this day♡ </span>
    </label>

    <button className="letter-save" onClick={saveMoment}>
      <span>♡</span>
    </button>
  </div>

  <div className="saved-moments">
    <div className="saved-moments-heading">
      <h3>UNFORGETTABLE LITTLE MOMENTS</h3>
      <span>{moments.length} memories</span>
    </div>

    {moments.length === 0 ? (
      <p className="empty-letters">
        Your precious memories will find their place here... ✿
      </p>
    ) : (
      <div className="letter-list">
        {moments
          .slice()
          .sort((a, b) => a.date.localeCompare(b.date))
          .map(item => (
            <article className="saved-letter" key={item.id}>
              <div className="saved-letter-date">
                {new Date(`${item.date}T00:00:00`).toLocaleDateString("en-US", {
                  day: "2-digit",
                  month: "long",
                  year: "numeric"
                })}
              </div>

              <h4>{item.title}</h4>
              {item.note && <p>{item.note}</p>}

              {item.reminder && (
                <span className="reminder-label">♡ À ne pas oublier</span>
              )}

              <button
                className="delete-letter"
                onClick={() => deleteMoment(item.id)}
                aria-label="Delete this memory"
              >
                ×
              </button>
            </article>
          ))}
      </div>
    )}
  </div>
    

    <div className="calendar-year-heading">
      <div>
        <span className="eyebrow">YOUR YEAR AT A GLANCE</span>
        <h2>{calendarYear}</h2>
      </div>

      <div className="year-controls">
        <button
          onClick={() => setCalendarYear(y => y - 1)}
          aria-label="Previous year"
        >
          ‹
        </button>

        <button
          onClick={() => setCalendarYear(new Date().getFullYear())}
        >
          Today
        </button>

        <button
          onClick={() => setCalendarYear(y => y + 1)}
          aria-label="Next year"
        >
          ›
        </button>
      </div>
    </div>

    <div className="months-grid">
      {MONTH_NAMES.map((_, month) => (
        <MonthCard
          key={`${calendarYear}-${month}`}
          year={calendarYear}
          month={month}
          moments={moments}
        />
      ))}
    </div>

    <div className="letter-footer">FAIT AVEC AMOUR · TOUJOURS DANS NOS CŒURS ♡</div>
</section>

<div className="calendar-bottom-note">
      <span>🌷</span>
      <p>Make every little day a beautiful memory.</p>
      <span>♡</span>
    </div>
  </section>


)}


{activeView === "scrapbook" && (
  <section className="scrapbook-page">
    <Scrapbook />
  </section>
)}

{activeView === "wishjar" && (
  <section className="wish-jar-page">
    <WishJar />
  </section>
)}
{activeView === "timecapsule" && (
  <section className="time-capsule-page">
    <TimeCapsule />
  </section>
)}

{activeView === "moodgarden" && (
  <section className="mood-garden-page">
    <MoodGarden />
  </section>
)}

{activeView === "memorygallery" && (
  <section className="memory-gallery-page">
    <MemoryGallery />
  </section>
)}
{activeView === "secretpages" && (
  <section className="secret-pages-page">
    <SecretPages />
  </section>
)}

{activeView === "universe" && (
  <section className="my-little-universe-page">
    <MyLittleUniverse />
  </section>
)}

{activeView === "emotions" && (
  <section className="emotion-page-section">
    <EmotionBottles />
  </section>
)}

{activeView === "lifetrain" && (
  <MyLifeTrain user={currentUser} />
)}

{activeView === "dreamisland" && (
  <DreamIsland />
)}

{activeView === "postoffice" && (
  <LittlePostOffice user={currentUser} />
)}

{activeView === "storylibrary" && (
  <MyStoryLibrary />
)}


 {activeView === "exchange" && (
  <section className="diary-exchange-page">
    {authLoading ? (
      <div className="auth-loading">
        Preparing your little letter world... ♡
      </div>
      ) : passwordRecoveryMode ? (
  <AuthPage
    recoveryMode={true}
    onPasswordUpdated={() => {
      setPasswordRecoveryMode(false);
      setActiveView("exchange");
    }}
  />
) : !currentUser ? (
<AuthPage
 onAuthStart={(mode) => {
  saveLocalSnapshot("guest");
  console.log(`Yume Guest Backup Saved. Auth Mode: ${mode}`);
}}
  onAuthSuccess={(user) => {
    setCurrentUser(user);
    setActiveView("exchange");
  }}
/>

    ) : (
      <DiaryExchange
  user={currentUser}
  onLogout={handleLogout}
/>
    )}
  </section>
)}

          
        {(activeView === "memories" ||
          activeView === "dreams") && (
          <section className="memories-view">
            <div className="welcome-row compact">
              <div>
                <div className="eyebrow">
                  <Flower2 size={13} />
                  YOUR LITTLE ARCHIVE
                </div>

                <h1>
                  {activeView === "dreams" ? (
                    <>
                      Dreams &
                      <br />
                      <em>daydreams.</em>
                    </>
                  ) : (
                    <>
                      A collection of
                      <br />
                      <em>little moments.</em>
                    </>
                  )}
                </h1>

                <p>
                  Every page is a piece of a life you are making.
                </p>
              </div>

              <div className="archive-count">
                <strong>
                  {entries.length.toString().padStart(2, "0")}
                </strong>
                <span>PAGES SAVED</span>
              </div>
            </div>

            <div className="memory-tools">
              <label className="search-box">
                <Search size={17} />

                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Find a memory..."
                />
              </label>

              <select
                value={filterMood}
                onChange={(e) => setFilterMood(e.target.value)}
                aria-label="Filter by mood"
              >
                <option value="All">All moods</option>

                {MOODS.map((item) => (
                  <option key={item.label} value={item.label}>
                    {item.label}
                  </option>
                ))}
              </select>

              <button
                className="new-entry-button"
                onClick={goToWrite}
              >
                <Plus size={16} />
                Write a page
              </button>
            </div>

            {filteredEntries.length === 0 ? (
              <div className="empty-state">
                <span className="empty-flower">✿</span>
                <h2>No pages tucked away yet</h2>

                <p>
                  Your memories will live here. Write your first little
                  note whenever you’re ready.
                </p>

                <button
                  className="save-button"
                  onClick={() => setActiveView("today")}
                >
                  Write your first page
                  <ChevronRight size={15} />
                </button>
              </div>
            ) : (
              <div className="memory-grid">
                <AnimatePresence>
                  {filteredEntries.map((entry) => (
                    <motion.article
                      layout
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.96 }}
                      key={entry.id}
                      
className="memory-card"
onClick={() => {
  setSelectedEntry(entry);
  setEntryReactions([]);
  setEntryComments([]);

  if (entry.supabaseId) {
    loadEntryActivity(entry.supabaseId);
  }
}}
role="button"
tabIndex={0}
onKeyDown={(event) => {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    setSelectedEntry(entry);
    setEntryReactions([]);
    setEntryComments([]);

    if (entry.supabaseId) {
      loadEntryActivity(entry.supabaseId);
    }
  }
}}
>
                    <div className="memory-card-top">
  <span>{formatDate(entry.date)}</span>

  <div className="memory-card-actions">
    <button
  type="button"
  onClick={(event) => {
    event.stopPropagation();
    editEntry(entry);
  }}
  aria-label="Edit entry"
  title="Edit entry"
>
  <Pencil size={15} />
</button>

   <button
  type="button"
  onClick={(event) => {
    event.stopPropagation();
    deleteEntry(entry.id);
  }}
  aria-label="Delete entry"
  title="Delete entry"
>
  <Trash2 size={15} />
</button>
  </div>
</div>

                      <div className="memory-paper-mark">✧</div>

                      <h3>
                        {entry.title ||
                          "A little note to remember"}
                      </h3>

                      <p>{entry.text}</p>

                      <div className="memory-card-bottom">
                        <span>{entry.mood || "A moment"}</span>

                        <span>
                          #{entry.tag || entry.dreamTag || "Memory"}
                        </span>
                      </div>
                    </motion.article>
                  ))}
                </AnimatePresence>
              </div>
            )}

{selectedEntry && (
  <div
    className="diary-detail-overlay"
    onClick={() => setSelectedEntry(null)}
  >
    <div
      className="diary-detail-card"
      onClick={(event) => event.stopPropagation()}
    >
      <button
        type="button"
        className="diary-detail-close"
        onClick={() => setSelectedEntry(null)}
      >
        ✕
      </button>

      <span className="diary-detail-date">
        {formatDate(selectedEntry.date)}
      </span>

      <h2>{selectedEntry.title || "A little note to remember"}</h2>

      <div className="diary-detail-meta">
        <span>{selectedEntry.mood || "A moment"}</span>
        <span>#{selectedEntry.tag || selectedEntry.dreamTag || "Memory"}</span>
      </div>

      {selectedEntry.photo_url && (
        <img
          src={selectedEntry.photo_url}
          alt="Diary memory"
          className="diary-detail-photo"
        />
      )}

      <p className="diary-detail-content">
        {selectedEntry.text || selectedEntry.content}
      </p>

      <div className="diary-detail-reactions">
        <h3>Send a little love ♡</h3>

        {[
          { type: "heart", emoji: "❤️", label: "Heart" },
          { type: "hug", emoji: "🫂", label: "Hug" },
          { type: "flower", emoji: "🌸", label: "Flower" },
          { type: "star", emoji: "⭐", label: "Star" },
        ].map((reaction) => {
          const count = entryReactions.filter(
            (item) => item.reaction_type === reaction.type
          ).length;

          const mine = entryReactions.some(
            (item) =>
              item.user_id === currentUser?.id &&
              item.reaction_type === reaction.type
          );

          return (
            <button
              key={reaction.type}
              type="button"
              onClick={() => handleEntryReaction(reaction.type)}
              disabled={!selectedEntry.supabaseId || !currentUser}
              className={mine ? "diary-reaction active" : "diary-reaction"}
            >
              {reaction.emoji} {reaction.label} ({count})
            </button>
          );
        })}
      </div>

      <div className="diary-detail-comments">
        <h3>Little words from friends ♡</h3>

        {entryActivityLoading ? (
          <p>Loading comments...</p>
        ) : entryComments.length === 0 ? (
          <p>No comments yet. Be the first to leave a little note.</p>
        ) : (
          entryComments.map((comment) => (
            <div className="diary-detail-comment" key={comment.id}>
              <strong>
                {comment.author?.display_name ||
                  comment.author?.username ||
                  "A friend"}
              </strong>

              <p>{comment.content}</p>

              {comment.user_id === currentUser?.id && (
                <button
                  type="button"
                  onClick={() => deleteEntryComment(comment.id)}
                >
                  Delete
                </button>
              )}
            </div>
          ))
        )}

        {selectedEntry.supabaseId && currentUser && (
          <div className="diary-comment-form">
            <input
              value={entryCommentText}
              onChange={(event) => setEntryCommentText(event.target.value)}
              placeholder="Write a little comment..."
            />

            <button
              type="button"
              onClick={addEntryComment}
              disabled={!entryCommentText.trim()}
            >
              Send
            </button>
          </div>
        )}
      </div>
    </div>
  </div>
)}

          </section>
        )}

        <footer className="page-footer">
          <span>YUME NO NIKKI · 夢の日記</span>

          <span>
            made with a little love <i>♡</i>
          </span>
        </footer>
      </main>

      <ThemeAtmosphere theme={theme} />

      <div className="ambient-glow glow-one" aria-hidden="true" />
      <div className="ambient-glow glow-two" aria-hidden="true" />
    </div>
  );
}
