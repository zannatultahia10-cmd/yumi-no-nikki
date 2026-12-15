
import { useEffect, useMemo, useRef, useState } from "react";
import {
  BookOpen, Plus, Search, Trash2, X, Feather, Heart,
  Bookmark, Library, Star, Pencil, ImagePlus, Download,
  FileText, Save, Cloud, ChevronDown, ChevronUp
} from "lucide-react";
import { supabase } from "./supabaseClient";
import "./MyStoryLibrary.css";

const STORAGE_KEY = "yume_my_story_library";

const categories = [
  "All Stories", "My Life", "Memories", "Dreams",
  "Fantasy", "Little Thoughts"
];

const colors = [
  "#e8c6cf", "#d5c9e8", "#e9d9b7",
  "#c7d9ce", "#d9c9b9", "#e6c5b5"
];

const emptyForm = () => ({
  title: "",
  description: "",
  category: "My Life",
  content: "",
  favorite: false,
  coverImage: "",
  photos: [],
  chapters: [],
  status: "published"
});

function readStories() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function makeId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function fileToDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function MyStoryLibrary() {
  const [stories, setStories] = useState(readStories);
  const [activeCategory, setActiveCategory] = useState("All Stories");
  const [showFavorites, setShowFavorites] = useState(false);
  const [showDrafts, setShowDrafts] = useState(false);
  const [search, setSearch] = useState("");
  const [showEditor, setShowEditor] = useState(false);
  const [selectedStory, setSelectedStory] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [newChapterTitle, setNewChapterTitle] = useState("");
  const [newChapterContent, setNewChapterContent] = useState("");
  const [cloudUserId, setCloudUserId] = useState(null);
  const [cloudReady, setCloudReady] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [cloudError, setCloudError] = useState("");
  const syncTimer = useRef(null);

  const wordCount = (content = "") =>
    content.trim() ? content.trim().split(/\s+/).length : 0;

  // Local backup
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stories));
  }, [stories]);

  // Load user's stories from Supabase
  useEffect(() => {
    let active = true;

    const loadCloudStories = async () => {
      setCloudReady(false);
      setCloudError("");

      const { data: sessionData, error: sessionError } =
        await supabase.auth.getSession();

      if (!active) return;

      if (sessionError) {
        setCloudError(sessionError.message);
        return;
      }

      const userId = sessionData.session?.user?.id;

      if (!userId) {
        setCloudUserId(null);
        setCloudReady(true);
        return;
      }

      setCloudUserId(userId);

      const { data, error } = await supabase
        .from("yume_story_library")
        .select("id, story_data")
        .eq("user_id", userId);

      if (!active) return;

      if (error) {
        setCloudError(error.message);
        return;
      }

      if (data && data.length > 0) {
        const cloudStories = data
          .map((row) => row.story_data)
          .filter(Boolean);

        setStories(cloudStories);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(cloudStories));
      } else {
        // First-time migration of this browser's local stories
        const localStories = readStories();

        if (localStories.length > 0) {
          const rows = localStories.map((story) => ({
            user_id: userId,
            id: String(story.id),
            story_data: story,
            updated_at: new Date().toISOString()
          }));

          const { error: migrationError } = await supabase
            .from("yume_story_library")
            .upsert(rows, { onConflict: "user_id,id" });

          if (migrationError) {
            setCloudError(migrationError.message);
            return;
          }
        }
      }

      if (active) setCloudReady(true);
    };

    loadCloudStories();

    const { data: authListener } = supabase.auth.onAuthStateChange(
      (event) => {
        if (event === "SIGNED_IN" || event === "SIGNED_OUT") {
          setTimeout(() => {
            if (active) loadCloudStories();
          }, 0);
        }
      }
    );

    return () => {
      active = false;
      authListener.subscription.unsubscribe();
      if (syncTimer.current) clearTimeout(syncTimer.current);
    };
  }, []);

  // Save changed stories to cloud
  useEffect(() => {
    if (!cloudReady || !cloudUserId) return;

    if (syncTimer.current) clearTimeout(syncTimer.current);

    syncTimer.current = setTimeout(async () => {
      setSyncing(true);
      setCloudError("");

      if (stories.length > 0) {
        const rows = stories.map((story) => ({
          user_id: cloudUserId,
          id: String(story.id),
          story_data: story,
          updated_at: new Date().toISOString()
        }));

        const { error } = await supabase
          .from("yume_story_library")
          .upsert(rows, { onConflict: "user_id,id" });

        if (error) setCloudError(error.message);
      }

      setSyncing(false);
    }, 700);

    return () => {
      if (syncTimer.current) clearTimeout(syncTimer.current);
    };
  }, [stories, cloudReady, cloudUserId]);

  const filteredStories = useMemo(() => {
    return stories.filter((story) => {
      const matchesCategory =
        activeCategory === "All Stories" ||
        story.category === activeCategory;

      const matchesFavorite = !showFavorites || story.favorite;
      const matchesDraft = showDrafts
        ? story.status === "draft"
        : story.status !== "draft";

      const query = search.toLowerCase();
      const matchesSearch =
        (story.title || "").toLowerCase().includes(query) ||
        (story.description || "").toLowerCase().includes(query) ||
        (story.content || "").toLowerCase().includes(query);

      return (
        matchesCategory &&
        matchesFavorite &&
        matchesDraft &&
        matchesSearch
      );
    });
  }, [stories, activeCategory, showFavorites, showDrafts, search]);

  const updateForm = (key, value) => {
    setForm((previous) => ({ ...previous, [key]: value }));
  };

  const openNewStory = () => {
    setEditingId(null);
    setForm(emptyForm());
    setNewChapterTitle("");
    setNewChapterContent("");
    setShowEditor(true);
  };

  const openEditStory = (story) => {
    setSelectedStory(null);
    setEditingId(story.id);
    setForm({
      ...emptyForm(),
      ...story,
      photos: story.photos || [],
      chapters: story.chapters || []
    });
    setNewChapterTitle("");
    setNewChapterContent("");
    setShowEditor(true);
  };

  const handleCoverUpload = async (file) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      alert("Please choose an image file.");
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      alert("Please choose a cover image smaller than 3 MB.");
      return;
    }

    try {
      const image = await fileToDataURL(file);
      updateForm("coverImage", image);
    } catch {
      alert("Could not read this image.");
    }
  };

  const handlePhotoUpload = async (files) => {
    const selected = Array.from(files || []).filter((file) =>
      file.type.startsWith("image/")
    );

    if (!selected.length) return;

    const tooLarge = selected.some((file) => file.size > 3 * 1024 * 1024);
    if (tooLarge) {
      alert("Each photo must be smaller than 3 MB.");
      return;
    }

    try {
      const images = await Promise.all(selected.map(fileToDataURL));
      setForm((previous) => ({
        ...previous,
        photos: [...previous.photos, ...images]
      }));
    } catch {
      alert("Could not read one of the photos.");
    }
  };

  const addChapter = () => {
    if (!newChapterTitle.trim() || !newChapterContent.trim()) return;

    updateForm("chapters", [
      ...form.chapters,
      {
        id: makeId(),
        title: newChapterTitle.trim(),
        content: newChapterContent.trim()
      }
    ]);

    setNewChapterTitle("");
    setNewChapterContent("");
  };

  const updateChapter = (id, key, value) => {
    updateForm(
      "chapters",
      form.chapters.map((chapter) =>
        chapter.id === id ? { ...chapter, [key]: value } : chapter
      )
    );
  };

  const removeChapter = (id) => {
    updateForm(
      "chapters",
      form.chapters.filter((chapter) => chapter.id !== id)
    );
  };

  const saveStory = (e, status = "published") => {
    e?.preventDefault();

    if (!form.title.trim()) {
      alert("Please enter a story title.");
      return;
    }

    const now = new Date().toISOString();
    const previous = stories.find((story) => story.id === editingId);

    const story = {
      ...form,
      id: editingId || makeId(),
      title: form.title.trim(),
      description: form.description.trim(),
      content: form.content.trim(),
      status,
      color: previous?.color ||
        colors[Math.floor(Math.random() * colors.length)],
      createdAt: previous?.createdAt || now,
      updatedAt: now
    };

    setStories((current) =>
      editingId
        ? current.map((item) => item.id === editingId ? story : item)
        : [story, ...current]
    );

    setShowEditor(false);
    setEditingId(null);
    setForm(emptyForm());
  };

  const toggleFavorite = (id) => {
    setStories((current) =>
      current.map((story) =>
        story.id === id
          ? { ...story, favorite: !story.favorite, updatedAt: new Date().toISOString() }
          : story
      )
    );

    setSelectedStory((current) =>
      current?.id === id
        ? { ...current, favorite: !current.favorite }
        : current
    );
  };

  const deleteStory = async (id) => {
    if (!window.confirm("Delete this story permanently?")) return;

    setStories((current) => current.filter((story) => story.id !== id));
    setSelectedStory(null);

    if (cloudUserId) {
      const { error } = await supabase
        .from("yume_story_library")
        .delete()
        .eq("user_id", cloudUserId)
        .eq("id", String(id));

      if (error) setCloudError(error.message);
    }
  };

  const removePhoto = (index) => {
    updateForm("photos", form.photos.filter((_, i) => i !== index));
  };

  const exportPDF = (story) => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      alert("Please allow pop-ups to export your story.");
      return;
    }

    const escapeHTML = (value = "") =>
      String(value).replace(/[&<>"']/g, (char) => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;",
        '"': "&quot;", "'": "&#39;"
      })[char]);

    const chaptersHTML = (story.chapters || []).map((chapter, index) => `
      <section class="chapter">
        <h2>Chapter ${index + 1}: ${escapeHTML(chapter.title)}</h2>
        <p>${escapeHTML(chapter.content).replace(/\n/g, "<br>")}</p>
      </section>
    `).join("");

    const photosHTML = (story.photos || []).map((photo) =>
      `<img class="story-photo" src="${photo}" />`
    ).join("");

    printWindow.document.write(`
      <!doctype html>
      <html>
      <head>
        <title>${escapeHTML(story.title)}</title>
        <meta charset="utf-8">
        <style>
          body { font-family: Georgia,serif; color:#574652; padding:40px; line-height:1.9; }
          h1 { text-align:center; color:#936e89; font-size:32px; }
          .description { text-align:center; color:#987f91; }
          .cover { display:block; max-width:100%; max-height:340px; margin:20px auto; }
          .content { white-space:pre-wrap; margin-top:35px; }
          .chapter { page-break-inside:avoid; margin-top:35px; }
          .story-photo { max-width:100%; max-height:400px; object-fit:contain; margin:12px; }
          @media print { body { padding:10px; } }
        </style>
      </head>
      <body>
        ${story.coverImage ? `<img class="cover" src="${story.coverImage}" />` : ""}
        <h1>${escapeHTML(story.title)}</h1>
        <p class="description">${escapeHTML(story.description || "")}</p>
        <div class="content">${escapeHTML(story.content || "").replace(/\n/g, "<br>")}</div>
        ${chaptersHTML}
        ${photosHTML}
        <script>
          window.onload = () => setTimeout(() => window.print(), 400);
        <\/script>
      </body>
      </html>
    `);

    printWindow.document.close();
  };

  const totalWords = stories.reduce((sum, story) => {
    const chapterWords = (story.chapters || []).reduce(
      (total, chapter) => total + wordCount(chapter.content), 0
    );
    return sum + wordCount(story.content) + chapterWords;
  }, 0);

  return (
    <section className="story-library-page">
      <header className="story-library-hero">
        <div className="story-library-hero-text">
          <span className="story-library-eyebrow">
            ✧ YOUR PERSONAL COLLECTION
          </span>
          <h1>My Story Library</h1>
          <p>
            Every little moment has a story.
            Keep your memories, dreams and imagination
            safe between these pages.
          </p>
          <button className="story-create-button" onClick={openNewStory}>
            <Plus size={17} /> Write a new story
          </button>
        </div>

        <div className="story-library-illustration">
          <div className="library-sparkle sparkle-one">✦</div>
          <div className="library-sparkle sparkle-two">✧</div>
          <div className="library-books">
            <div className="library-book book-one">
              <span>MY</span><strong>STORIES</strong><Heart size={17} />
            </div>
            <div className="library-book book-two">
              <span>LITTLE</span><strong>MEMORIES</strong><Star size={16} />
            </div>
            <div className="library-book book-three">
              <span>MY</span><strong>DREAMS</strong>
              <span className="book-flower">✿</span>
            </div>
          </div>
          <div className="library-book-shadow" />
        </div>
      </header>

      <div className="story-cloud-status">
        {syncing ? (
          <>☁️ Syncing your stories...</>
        ) : cloudError ? (
          <>⚠️ Cloud sync: {cloudError}</>
        ) : cloudReady && cloudUserId ? (
          <>☁️ Your story library is synced to the cloud</>
        ) : cloudReady ? (
          <>☁️ Sign in to enable cloud sync</>
        ) : (
          <>☁️ Connecting to your cloud library...</>
        )}
      </div>

      <div className="story-library-stats">
        <div><Library size={21} /><strong>{stories.length}</strong><span>Stories collected</span></div>
        <div><Heart size={21} /><strong>{stories.filter((s) => s.favorite).length}</strong><span>Favorite stories</span></div>
        <div><BookOpen size={21} /><strong>{totalWords}</strong><span>Words written</span></div>
      </div>

      <div className="story-library-section-heading">
        <div>
          <span>THE COLLECTION</span>
          <h2>Your little bookshelf</h2>
        </div>
        <div className="story-library-count">{filteredStories.length} stories</div>
      </div>

      <div className="story-library-controls">
        <div className="story-library-categories">
          {categories.map((category) => (
            <button
              key={category}
              className={activeCategory === category ? "active" : ""}
              onClick={() => {
                setActiveCategory(category);
                setShowFavorites(false);
                setShowDrafts(false);
              }}
            >
              {category}
            </button>
          ))}
        </div>

        <div className="story-library-search">
          <Search size={16} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Find a story..."
          />
        </div>
      </div>

      <div className="story-collection-filters">
        <button
          className={showFavorites ? "selected" : ""}
          onClick={() => {
            setShowFavorites(!showFavorites);
            setShowDrafts(false);
          }}
        >
          <Heart size={15} /> Favorites
        </button>
        <button
          className={showDrafts ? "selected" : ""}
          onClick={() => {
            setShowDrafts(!showDrafts);
            setShowFavorites(false);
          }}
        >
          <Bookmark size={15} /> Drafts
        </button>
      </div>

      {filteredStories.length === 0 ? (
        <div className="story-library-empty">
          <div className="empty-library-icon">
            <BookOpen size={48} /><span>✦</span>
          </div>
          <h3>Your bookshelf is waiting</h3>
          <p>
            Your first story is waiting to be written.
            Start collecting the little chapters of your life.
          </p>
          <button onClick={openNewStory}>
            <Feather size={16} /> Write your first story
          </button>
        </div>
      ) : (
        <div className="story-bookshelf">
          {filteredStories.map((story) => (
            <article className="story-book-card" key={story.id}>
              <div
                className="story-book-cover"
                style={{
                  background: story.coverImage
                    ? `linear-gradient(#0002,#0004), url("${story.coverImage}") center/cover`
                    : story.color
                }}
                onClick={() => setSelectedStory(story)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter") setSelectedStory(story);
                }}
              >
                <div className="story-book-cover-inner">
                  <span className="story-book-category">{story.category}</span>
                  <div className="story-book-cover-decoration">✿</div>
                  <h3>{story.title}</h3>
                  <div className="story-book-cover-bottom">
                    <BookOpen size={19} />
                    <span>{story.status === "draft" ? "DRAFT" : "A LITTLE STORY"}</span>
                  </div>
                </div>
              </div>

              <div className="story-book-details">
                <div>
                  <span className="story-book-date">
                    {new Date(story.createdAt).toLocaleDateString()}
                  </span>
                  <p>{wordCount(story.content)} words · {(story.chapters || []).length} chapters</p>
                  {story.description && (
                    <p className="story-card-description">{story.description}</p>
                  )}
                </div>

                <div className="story-book-actions">
                  <button onClick={() => toggleFavorite(story.id)} title="Favorite">
                    <Heart size={17} fill={story.favorite ? "currentColor" : "none"} />
                  </button>
                  <button onClick={() => setSelectedStory(story)} title="Read">
                    <BookOpen size={17} />
                  </button>
                  <button onClick={() => openEditStory(story)} title="Edit">
                    <Pencil size={16} />
                  </button>
                  <button onClick={() => deleteStory(story.id)} title="Delete">
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {showEditor && (
        <div
          className="story-library-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setShowEditor(false);
          }}
        >
          <form
            className="story-editor-modal story-editor-expanded"
            onSubmit={(e) => saveStory(e, "published")}
          >
            <button type="button" className="story-modal-close" onClick={() => setShowEditor(false)}>
              <X size={19} />
            </button>

            <span className="story-modal-eyebrow">
              <Feather size={14} /> {editingId ? "EDIT YOUR STORY" : "A NEW CHAPTER BEGINS"}
            </span>
            <h2>{editingId ? "Edit your story" : "Write your story"}</h2>
            <p>Give this little chapter a name.</p>

            <label>Story title</label>
            <input
              value={form.title}
              onChange={(e) => updateForm("title", e.target.value)}
              placeholder="The day I felt happiest..."
              required
            />

            <label>Short description</label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => updateForm("description", e.target.value)}
              placeholder="A little introduction to your story..."
            />

            <label>Choose a category</label>
            <select
              value={form.category}
              onChange={(e) => updateForm("category", e.target.value)}
            >
              {categories.slice(1).map((category) => (
                <option key={category}>{category}</option>
              ))}
            </select>

            <label className="story-upload-label">
              <ImagePlus size={17} /> Upload cover image
              <input
                type="file"
                accept="image/*"
                hidden
                onChange={(e) => handleCoverUpload(e.target.files?.[0])}
              />
            </label>

            {form.coverImage && (
              <div className="story-image-preview-wrap">
                <img src={form.coverImage} alt="Story cover preview" />
                <button type="button" onClick={() => updateForm("coverImage", "")}>
                  <X size={15} /> Remove cover
                </button>
              </div>
            )}

            <label>Your story</label>
            <textarea
              value={form.content}
              onChange={(e) => updateForm("content", e.target.value)}
              placeholder="Once upon a time..."
              rows={8}
            />

            <div className="story-chapter-editor">
              <h3><BookOpen size={17} /> Chapters</h3>
              {form.chapters.map((chapter, index) => (
                <div className="story-chapter-edit-card" key={chapter.id}>
                  <label>Chapter {index + 1} title</label>
                  <input
                    value={chapter.title}
                    onChange={(e) => updateChapter(chapter.id, "title", e.target.value)}
                  />
                  <label>Chapter content</label>
                  <textarea
                    rows={4}
                    value={chapter.content}
                    onChange={(e) => updateChapter(chapter.id, "content", e.target.value)}
                  />
                  <button type="button" className="story-remove-chapter" onClick={() => removeChapter(chapter.id)}>
                    <Trash2 size={14} /> Remove chapter
                  </button>
                </div>
              ))}

              <div className="story-add-chapter">
                <input
                  value={newChapterTitle}
                  onChange={(e) => setNewChapterTitle(e.target.value)}
                  placeholder="New chapter title"
                />
                <textarea
                  rows={3}
                  value={newChapterContent}
                  onChange={(e) => setNewChapterContent(e.target.value)}
                  placeholder="Write this chapter..."
                />
                <button type="button" onClick={addChapter}>
                  <Plus size={15} /> Add chapter
                </button>
              </div>
            </div>

            <div className="story-photo-editor">
              <h3><ImagePlus size={17} /> Photos inside this story</h3>
              <label className="story-upload-label">
                <ImagePlus size={17} /> Add story photos
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  hidden
                  onChange={(e) => {
                    handlePhotoUpload(e.target.files);
                    e.target.value = "";
                  }}
                />
              </label>

              {form.photos.length > 0 && (
                <div className="story-photo-preview-grid">
                  {form.photos.map((photo, index) => (
                    <div key={`${index}-${photo.slice(0, 20)}`}>
                      <img src={photo} alt={`Story photo ${index + 1}`} />
                      <button type="button" onClick={() => removePhoto(index)}>
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              className={`story-editor-favorite ${form.favorite ? "selected" : ""}`}
              onClick={() => updateForm("favorite", !form.favorite)}
            >
              <Heart size={16} fill={form.favorite ? "currentColor" : "none"} />
              Mark as a favorite story
            </button>

            <div className="story-editor-save-actions">
              <button
                type="button"
                className="story-draft-button"
                onClick={() => saveStory(null, "draft")}
              >
                <Save size={16} /> Save as draft
              </button>
              <button className="story-save-button" type="submit">
                <Bookmark size={16} />
                {editingId ? "Update story" : "Publish story"}
              </button>
            </div>
          </form>
        </div>
      )}

      {selectedStory && (
        <div
          className="story-library-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setSelectedStory(null);
          }}
        >
          <article className="story-reading-modal">
            <button className="story-modal-close" onClick={() => setSelectedStory(null)}>
              <X size={19} />
            </button>

            <div
              className="reading-book-cover"
              style={{
                background: selectedStory.coverImage
                  ? `linear-gradient(#0003,#0005), url("${selectedStory.coverImage}") center/cover`
                  : selectedStory.color
              }}
            >
              <span>{selectedStory.category}</span>
              <div>✿</div>
              <h2>{selectedStory.title}</h2>
              <BookOpen size={24} />
            </div>

            {selectedStory.description && (
              <p className="reading-story-description">{selectedStory.description}</p>
            )}

            <div className="reading-story-meta">
              <span>{new Date(selectedStory.createdAt).toLocaleDateString()}</span>
              <span>{wordCount(selectedStory.content)} words</span>
            </div>

            <div className="reading-story-content">{selectedStory.content}</div>

            {(selectedStory.chapters || []).map((chapter, index) => (
              <section className="reading-chapter" key={chapter.id}>
                <span>CHAPTER {index + 1}</span>
                <h3>{chapter.title}</h3>
                <p>{chapter.content}</p>
              </section>
            ))}

            {(selectedStory.photos || []).length > 0 && (
              <div className="reading-photo-gallery">
                <h3>Story memories</h3>
                <div>
                  {selectedStory.photos.map((photo, index) => (
                    <img src={photo} key={index} alt={`Story memory ${index + 1}`} />
                  ))}
                </div>
              </div>
            )}

            <div className="reading-story-footer">
              <span>Every story deserves a place. ♡</span>
              <button onClick={() => toggleFavorite(selectedStory.id)}>
                <Heart size={17} fill={selectedStory.favorite ? "currentColor" : "none"} />
                {selectedStory.favorite ? "Favorited" : "Add to favorites"}
              </button>
            </div>

            <div className="reading-story-actions">
              <button onClick={() => exportPDF(selectedStory)}>
                <Download size={15} /> Export PDF
              </button>
              <button onClick={() => openEditStory(selectedStory)}>
                <Pencil size={15} /> Edit story
              </button>
              <button onClick={() => deleteStory(selectedStory.id)}>
                <Trash2 size={15} /> Delete story
              </button>
            </div>
          </article>
        </div>
      )}
    </section>
  );
}
