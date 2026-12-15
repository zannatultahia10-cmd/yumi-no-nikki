
import { useEffect, useRef, useState } from "react";
import {
  ImagePlus,
  Heart,
  Trash2,
  X,
  CalendarDays,
  Camera,
  Sparkles,
  Plus,
  FolderHeart,
  MapPin,
  Pencil,
  Images,
} from "lucide-react";
import "./MemoryGallery.css";

const STORAGE_KEY = "yume_memory_gallery";
const ALBUM_STORAGE_KEY = "yume_memory_albums";

export default function MemoryGallery() {
  const [memories, setMemories] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    } catch {
      return [];
    }
  });

  const [albums, setAlbums] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(ALBUM_STORAGE_KEY)) || [];
    } catch {
      return [];
    }
  });

  const [selectedId, setSelectedId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [showAlbumForm, setShowAlbumForm] = useState(false);

  const [photo, setPhoto] = useState("");
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [description, setDescription] = useState("");
  const [caption, setCaption] = useState("");
  const [location, setLocation] = useState("");
  const [albumId, setAlbumId] = useState("");

  const [albumName, setAlbumName] = useState("");
  const [activeFilter, setActiveFilter] = useState("all");

  const fileRef = useRef(null);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(memories));
  }, [memories]);

  useEffect(() => {
    localStorage.setItem(ALBUM_STORAGE_KEY, JSON.stringify(albums));
  }, [albums]);

  const selected = memories.find((memory) => memory.id === selectedId);

  const handlePhoto = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Please select an image file.");
      return;
    }

    if (file.size > 4 * 1024 * 1024) {
      alert("Image must be smaller than 4 MB.");
      event.target.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onload = () => setPhoto(reader.result);
    reader.readAsDataURL(file);
  };

  const addMemory = (event) => {
    event.preventDefault();

    if (!photo || !title.trim()) return;

    const newMemory = {
      id: Date.now(),
      photo,
      title: title.trim(),
      date,
      description: description.trim(),
      caption: caption.trim(),
      location: location.trim(),
      albumId: albumId || null,
      favorite: false,
    };

    setMemories((previous) => [newMemory, ...previous]);

    setPhoto("");
    setTitle("");
    setDate(new Date().toISOString().slice(0, 10));
    setDescription("");
    setCaption("");
    setLocation("");
    setAlbumId("");
    setShowForm(false);

    if (fileRef.current) fileRef.current.value = "";
  };

  const createAlbum = (event) => {
    event.preventDefault();

    const cleanName = albumName.trim();
    if (!cleanName) return;

    if (
      albums.some(
        (album) => album.name.toLowerCase() === cleanName.toLowerCase()
      )
    ) {
      alert("An album with this name already exists.");
      return;
    }

    const newAlbum = {
      id: `album-${Date.now()}`,
      name: cleanName,
    };

    setAlbums((previous) => [...previous, newAlbum]);
    setAlbumName("");
    setShowAlbumForm(false);
    setActiveFilter(newAlbum.id);
  };

  const renameAlbum = (album) => {
    const nextName = window.prompt("Enter a new album name:", album.name);

    if (!nextName?.trim()) return;

    setAlbums((previous) =>
      previous.map((item) =>
        item.id === album.id
          ? { ...item, name: nextName.trim() }
          : item
      )
    );
  };

  const deleteAlbum = (album) => {
    if (
      !window.confirm(
        `Delete the "${album.name}" album? Your photos will be kept in All Memories.`
      )
    ) {
      return;
    }

    setAlbums((previous) =>
      previous.filter((item) => item.id !== album.id)
    );

    setMemories((previous) =>
      previous.map((memory) =>
        memory.albumId === album.id
          ? { ...memory, albumId: null }
          : memory
      )
    );

    if (activeFilter === album.id) {
      setActiveFilter("all");
    }
  };

  const toggleFavorite = (id) => {
    setMemories((previous) =>
      previous.map((memory) =>
        memory.id === id
          ? { ...memory, favorite: !memory.favorite }
          : memory
      )
    );
  };

  const deleteMemory = (id) => {
    if (!window.confirm("Delete this memory forever?")) return;

    setMemories((previous) =>
      previous.filter((memory) => memory.id !== id)
    );

    setSelectedId(null);
  };

  const getAlbumName = (id) => {
    return albums.find((album) => album.id === id)?.name || "";
  };

  const filteredMemories = memories.filter((memory) => {
    if (activeFilter === "favorites") return memory.favorite;
    if (activeFilter === "all") return true;
    return memory.albumId === activeFilter;
  });

  const activeAlbum = albums.find(
    (album) => album.id === activeFilter
  );

  return (
    <main className="memory-gallery">
      <header className="memory-header">
        <div>
          <span className="memory-eyebrow">
            <Sparkles size={14} /> LITTLE PIECES OF MY LIFE
          </span>
          <h1>Memory Gallery</h1>
          <p>
            A little place to keep the moments I never want to forget.
          </p>
        </div>

        <button
          className="memory-add-btn"
          onClick={() => setShowForm(!showForm)}
        >
          <ImagePlus size={18} />
          Add Memory
        </button>
      </header>

      <div className="memory-count">
        <Camera size={17} />
        <span>{memories.length} precious memories collected</span>
      </div>

      {/* ALBUM SECTION */}
      <section className="memory-album-section">
        <div className="memory-section-heading">
          <div>
            <span className="memory-eyebrow">
              <FolderHeart size={14} /> YOUR LITTLE COLLECTIONS
            </span>
            <h2>My Albums</h2>
          </div>

          <button
            className="memory-album-create-btn"
            onClick={() => setShowAlbumForm(!showAlbumForm)}
          >
            <Plus size={17} />
            Create Album
          </button>
        </div>

        {showAlbumForm && (
          <form className="memory-album-form" onSubmit={createAlbum}>
            <input
              type="text"
              placeholder="Give your album a name..."
              value={albumName}
              onChange={(event) => setAlbumName(event.target.value)}
              maxLength={40}
              required
            />
            <button type="submit">Create</button>
            <button
              type="button"
              className="memory-album-cancel"
              onClick={() => {
                setShowAlbumForm(false);
                setAlbumName("");
              }}
            >
              Cancel
            </button>
          </form>
        )}

        <div className="memory-album-list">
          <button
            className={`memory-album-chip ${
              activeFilter === "all" ? "active" : ""
            }`}
            onClick={() => setActiveFilter("all")}
          >
            <Images size={17} />
            All Memories
            <span>{memories.length}</span>
          </button>

          <button
            className={`memory-album-chip ${
              activeFilter === "favorites" ? "active" : ""
            }`}
            onClick={() => setActiveFilter("favorites")}
          >
            <Heart size={17} />
            Favourites
            <span>
              {memories.filter((memory) => memory.favorite).length}
            </span>
          </button>

          {albums.map((album) => (
            <div className="memory-album-item" key={album.id}>
              <button
                className={`memory-album-chip ${
                  activeFilter === album.id ? "active" : ""
                }`}
                onClick={() => setActiveFilter(album.id)}
              >
                <FolderHeart size={17} />
                {album.name}
                <span>
                  {memories.filter(
                    (memory) => memory.albumId === album.id
                  ).length}
                </span>
              </button>

              <div className="memory-album-tools">
                <button
                  onClick={() => renameAlbum(album)}
                  title="Rename album"
                >
                  <Pencil size={13} />
                </button>
                <button
                  onClick={() => deleteAlbum(album)}
                  title="Delete album"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ADD MEMORY FORM */}
      {showForm && (
        <form className="memory-form" onSubmit={addMemory}>
          <div className="memory-form-heading">
            <h2>Add a new memory</h2>
            <button
              type="button"
              className="memory-close"
              onClick={() => setShowForm(false)}
            >
              <X size={19} />
            </button>
          </div>

          <div
            className="memory-upload"
            onClick={() => fileRef.current?.click()}
          >
            {photo ? (
              <img src={photo} alt="Memory preview" />
            ) : (
              <>
                <ImagePlus size={32} />
                <strong>Choose a photograph</strong>
                <span>Click to upload · Maximum 4 MB</span>
              </>
            )}
          </div>

          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            hidden
            onChange={handlePhoto}
          />

          <label>
            Memory title
            <input
              type="text"
              placeholder="A beautiful afternoon..."
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              required
            />
          </label>

          <label>
            Date
            <input
              type="date"
              value={date}
              onChange={(event) => setDate(event.target.value)}
              required
            />
          </label>

          <label>
            Photo caption
            <input
              type="text"
              placeholder="A little detail about this photo..."
              value={caption}
              onChange={(event) => setCaption(event.target.value)}
            />
          </label>

          <label>
            <span className="memory-label-with-icon">
              <MapPin size={15} /> Location
            </span>
            <input
              type="text"
              placeholder="Where was this moment?"
              value={location}
              onChange={(event) => setLocation(event.target.value)}
            />
          </label>

          <label>
            Little story
            <textarea
              placeholder="Write something about this moment..."
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              rows={3}
            />
          </label>

          <label>
            Save in album
            <select
              value={albumId}
              onChange={(event) => setAlbumId(event.target.value)}
            >
              <option value="">No album / All Memories</option>
              {albums.map((album) => (
                <option key={album.id} value={album.id}>
                  {album.name}
                </option>
              ))}
            </select>
          </label>

          <button
            type="submit"
            className="memory-save-btn"
            disabled={!photo || !title.trim()}
          >
            <Heart size={17} /> Save this memory
          </button>
        </form>
      )}

      {/* MEMORY GRID */}
      {filteredMemories.length === 0 ? (
        <section className="memory-empty">
          <div className="memory-empty-icon">
            {activeFilter === "favorites" ? "♡" : "📷"}
          </div>
          <h2>
            {activeFilter === "favorites"
              ? "No favourite memories yet"
              : activeAlbum
              ? `Your ${activeAlbum.name} album is waiting`
              : "Your story starts here"}
          </h2>
          <p>
            {activeFilter === "favorites"
              ? "Tap the heart on a memory to keep it in your favourites."
              : "Add a photograph and begin collecting little moments of happiness."}
          </p>
          {activeFilter !== "favorites" && (
            <button
              className="memory-add-btn"
              onClick={() => setShowForm(true)}
            >
              <ImagePlus size={17} /> Add a memory
            </button>
          )}
        </section>
      ) : (
        <>
          <div className="memory-results-heading">
            <h2>
              {activeFilter === "favorites"
                ? "Favourite Memories ♡"
                : activeAlbum
                ? activeAlbum.name
                : "All Memories"}
            </h2>
            <span>{filteredMemories.length} memories</span>
          </div>

          <section className="memory-grid">
            {filteredMemories.map((memory) => (
              <article className="memory-card" key={memory.id}>
                <div
                  className="memory-photo"
                  onClick={() => setSelectedId(memory.id)}
                >
                  <img src={memory.photo} alt={memory.title} />
                  <span className="memory-photo-date">
                    {memory.date}
                  </span>
                  {memory.favorite && (
                    <span className="memory-favorite-mark">
                      <Heart size={15} fill="currentColor" />
                    </span>
                  )}
                </div>

                <div className="memory-card-info">
                  <h3>{memory.title}</h3>

                  {memory.caption && (
                    <p className="memory-card-caption">
                      {memory.caption}
                    </p>
                  )}

                  <p>
                    {memory.description || "A moment to remember ♡"}
                  </p>

                  {memory.location && (
                    <span className="memory-card-location">
                      <MapPin size={13} />
                      {memory.location}
                    </span>
                  )}

                  {memory.albumId && getAlbumName(memory.albumId) && (
                    <span className="memory-card-album">
                      <FolderHeart size={12} />
                      {getAlbumName(memory.albumId)}
                    </span>
                  )}

                  <div className="memory-card-actions">
                    <button
                      onClick={() => toggleFavorite(memory.id)}
                      aria-label="Toggle favorite"
                      title="Toggle favourite"
                    >
                      <Heart
                        size={18}
                        fill={memory.favorite ? "currentColor" : "none"}
                      />
                    </button>

                    <button onClick={() => setSelectedId(memory.id)}>
                      View memory
                    </button>

                    <button
                      onClick={() => deleteMemory(memory.id)}
                      aria-label="Delete memory"
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </section>
        </>
      )}

      {/* MEMORY DETAILS MODAL */}
      {selected && (
        <div
          className="memory-modal"
          onClick={() => setSelectedId(null)}
        >
          <div
            className="memory-modal-content"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              className="memory-modal-close"
              onClick={() => setSelectedId(null)}
            >
              <X size={22} />
            </button>

            <img src={selected.photo} alt={selected.title} />

            <div className="memory-modal-info">
              <span>
                <CalendarDays size={15} /> {selected.date}
              </span>

              <h2>{selected.title}</h2>

              {selected.caption && (
                <p className="memory-modal-caption">
                  {selected.caption}
                </p>
              )}

              <p>{selected.description}</p>

              {selected.location && (
                <span className="memory-modal-location">
                  <MapPin size={15} /> {selected.location}
                </span>
              )}

              {selected.albumId && getAlbumName(selected.albumId) && (
                <span className="memory-modal-location">
                  <FolderHeart size={15} />
                  {getAlbumName(selected.albumId)}
                </span>
              )}

              <button
                onClick={() => toggleFavorite(selected.id)}
                className="memory-modal-favorite"
              >
                <Heart
                  size={18}
                  fill={selected.favorite ? "currentColor" : "none"}
                />
                {selected.favorite
                  ? "Loved memory"
                  : "Add to favourites"}
              </button>

              <button
                className="memory-modal-delete"
                onClick={() => deleteMemory(selected.id)}
              >
                <Trash2 size={16} /> Delete memory
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
