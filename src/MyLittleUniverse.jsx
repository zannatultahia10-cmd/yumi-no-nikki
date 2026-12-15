
import { useEffect, useRef, useState } from "react";
import "./MyLittleUniverse.css";


const STORAGE = "yume_little_universe_v1";

const studios = [
  { id: "sketch", icon: "🎨", title: "Sketch Studio", desc: "Draw your little imagination", color: "#f8dce5" },
  { id: "collage", icon: "🖼️", title: "Collage Studio", desc: "Collect little pieces of life", color: "#e8def8" },
  { id: "pixel", icon: "🧩", title: "Pixel Art Studio", desc: "Create art one pixel at a time", color: "#dceee5" },
  { id: "coloring", icon: "🌸", title: "Coloring Studio", desc: "Give colors to lovely things", color: "#f8e9cf" },
  { id: "dream", icon: "✨", title: "Dream Board", desc: "Keep your dreams close", color: "#e4e3fa" },
];

const palettes = ["#302b35", "#e78da8", "#ed9c73", "#e9c65c", "#83b89b", "#82a9d6", "#a88bd2", "#ffffff"];
const coloringPages = [
  { name: "Princess", file: "set2_princess.png", emoji: "👸" },
  { name: "Fairy", file: "set2_fairy.png", emoji: "🧚" },
  { name: "Mermaid", file: "set2_mermaid.png", emoji: "🧜‍♀️" },
  { name: "Unicorn", file: "set2_unicorn.png", emoji: "🦄" },
  { name: "Castle", file: "set2_castle.png", emoji: "🏰" },
  { name: "Kitten", file: "set2_kitten.png", emoji: "🐱" },
  { name: "Butterfly", file: "set2_butterfly.png", emoji: "🦋" },
  { name: "Flower Garden", file: "set2_flower_garden.png", emoji: "🌸" },
];
const defaultDreams = [
  { id: 1, title: "Visit Japan", note: "See cherry blossoms in spring 🌸", color: "#f9e2e9" },
  { id: 2, title: "Learn something new", note: "Keep growing every day ✨", color: "#e8e3fa" },
];

const readSaved = () => {
  try {
    return JSON.parse(localStorage.getItem(STORAGE)) || {};
  } catch {
    return {};
  }
};


function ColoringCanvas({ imageUrl, imageName, selectedColor }) {
  const canvasRef = useRef(null);
  const imageRef = useRef(null);

  useEffect(() => {
    const img = new Image();

    img.onload = () => {
      imageRef.current = img;

      const canvas = canvasRef.current;
      if (!canvas) return;

      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;

      const ctx = canvas.getContext("2d", {
        willReadFrequently: true,
      });

      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0);
    };

    img.onerror = () => {
      console.error("Could not load coloring page:", imageUrl);
    };

    img.src = imageUrl;

    return () => {
      img.onload = null;
      img.onerror = null;
    };
  }, [imageUrl]);

  const fillArea = (event) => {
    const canvas = canvasRef.current;
    if (!canvas || !imageRef.current) return;

    const ctx = canvas.getContext("2d", {
      willReadFrequently: true,
    });

    const rect = canvas.getBoundingClientRect();

    const x = Math.floor(
      (event.clientX - rect.left) * canvas.width / rect.width
    );

    const y = Math.floor(
      (event.clientY - rect.top) * canvas.height / rect.height
    );

    if (
      x < 0 || y < 0 ||
      x >= canvas.width || y >= canvas.height
    ) return;

    const width = canvas.width;
    const height = canvas.height;
    const imageData = ctx.getImageData(0, 0, width, height);
    const pixels = imageData.data;

    const start = (y * width + x) * 4;

    const brightness = (i) =>
      (pixels[i] + pixels[i + 1] + pixels[i + 2]) / 3;

    // Do not fill dark outline areas.
    if (brightness(start) < 185) return;

    const target = [
      pixels[start],
      pixels[start + 1],
      pixels[start + 2],
    ];

    const hex = selectedColor.replace("#", "");
    const paint = [
      parseInt(hex.slice(0, 2), 16),
      parseInt(hex.slice(2, 4), 16),
      parseInt(hex.slice(4, 6), 16),
    ];

    const visited = new Uint8Array(width * height);
    const queue = new Int32Array(width * height);

    let head = 0;
    let tail = 0;

    const startPixel = y * width + x;
    queue[tail++] = startPixel;
    visited[startPixel] = 1;

    const tolerance = 42;

    while (head < tail) {
      const pos = queue[head++];
      const px = pos % width;
      const py = Math.floor(pos / width);
      const i = pos * 4;

      const brightnessNow = brightness(i);

      if (
        Math.abs(pixels[i] - target[0]) > tolerance ||
        Math.abs(pixels[i + 1] - target[1]) > tolerance ||
        Math.abs(pixels[i + 2] - target[2]) > tolerance ||
        brightnessNow < 185
      ) continue;

      pixels[i] = paint[0];
      pixels[i + 1] = paint[1];
      pixels[i + 2] = paint[2];
      pixels[i + 3] = 255;

      const neighbors = [
        py > 0 ? pos - width : -1,
        py < height - 1 ? pos + width : -1,
        px > 0 ? pos - 1 : -1,
        px < width - 1 ? pos + 1 : -1,
      ];

      for (const next of neighbors) {
        if (next >= 0 && !visited[next]) {
          visited[next] = 1;
          queue[tail++] = next;
        }
      }
    }

    ctx.putImageData(imageData, 0, 0);
  };

  const resetPicture = () => {
    const canvas = canvasRef.current;
    const img = imageRef.current;

    if (!canvas || !img) return;

    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0);
  };

  const downloadColoredPNG = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    canvas.toBlob((blob) => {
      if (!blob) return;

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = `${imageName.replace(/\.png$/i, "")}-colored.png`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      URL.revokeObjectURL(url);
    }, "image/png");
  };

  return (
    <div className="mlu-coloring-editor">
      <canvas
        ref={canvasRef}
        className="mlu-coloring-canvas"
        onClick={fillArea}
        title="Choose a color and click inside a picture area"
      />

      <div className="mlu-coloring-actions">
        <button className="mlu-btn" onClick={resetPicture}>
          ↻ Reset picture
        </button>

        <button
          className="mlu-btn primary"
          onClick={downloadColoredPNG}
        >
          ↓ Download Colored PNG
        </button>
      </div>
    </div>
  );
}


export default function MyLittleUniverse() {
  const [active, setActive] = useState("home");
  const [color, setColor] = useState("#302b35");
  const [brush, setBrush] = useState(5);
  const [drawingTool, setDrawingTool] = useState("brush");
const [brushOpacity, setBrushOpacity] = useState(1);
  const [drawings, setDrawings] = useState(() => readSaved().drawings || []);
  const [collageItems, setCollageItems] = useState(() => readSaved().collage || []);
  const [pixelArt, setPixelArt] = useState(() => readSaved().pixels || Array(256).fill("#ffffff"));
  const [dreams, setDreams] = useState(() => readSaved().dreams || defaultDreams);
  const [dreamTitle, setDreamTitle] = useState("");
  const [dreamNote, setDreamNote] = useState("");
  const [collageText, setCollageText] = useState("");
  const [selectedCollageId, setSelectedCollageId] = useState(null);
const [draggingCollage, setDraggingCollage] = useState(null);
const [selectedColoring, setSelectedColoring] = useState("#e78da8");
const [selectedColoringPage, setSelectedColoringPage] = useState(0);
const [coloringFills, setColoringFills] = useState({});



const fillColoringPart = (part) => {
  setColoringFills((old) => ({
    ...old,
    [selectedColoringPage]: {
      ...(old[selectedColoringPage] || {}),
      [part]: selectedColoring,
    },
  }));
};

const getColoringFill = (part) =>
  coloringFills[selectedColoringPage]?.[part] || "#fffdfb";
  const [notice, setNotice] = useState("");

  const canvasRef = useRef(null);
  const drawingRef = useRef(false);
  const lastPoint = useRef(null);
  const collageInput = useRef(null);
  const undoStackRef = useRef([]);
const redoStackRef = useRef([]);

  useEffect(() => {
    localStorage.setItem(
      STORAGE,
      JSON.stringify({ drawings, collage: collageItems, pixels: pixelArt, dreams })
    );
  }, [drawings, collageItems, pixelArt, dreams]);

  useEffect(() => {
  if (active !== "sketch") return;

  const canvas = canvasRef.current;
  if (!canvas) return;

  const ctx = canvas.getContext("2d");
  const rect = canvas.getBoundingClientRect();
  const ratio = window.devicePixelRatio || 1;

  canvas.width = rect.width * ratio;
  canvas.height = rect.height * ratio;

  ctx.scale(ratio, ratio);
  ctx.fillStyle = "#fffdfb";
  ctx.fillRect(0, 0, rect.width, rect.height);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  undoStackRef.current = [
    ctx.getImageData(0, 0, canvas.width, canvas.height),
  ];

  redoStackRef.current = [];
}, [active]);

  const showNotice = (message) => {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 2200);
  };

  const getPoint = (event) => {
    const rect = canvasRef.current.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  };



   
  const startDrawing = (event) => {
  const canvas = canvasRef.current;
  if (!canvas) return;

  const ctx = canvas.getContext("2d");

  undoStackRef.current.push(
    ctx.getImageData(0, 0, canvas.width, canvas.height)
  );

  if (undoStackRef.current.length > 50) {
    undoStackRef.current.shift();
  }

  redoStackRef.current = [];

  drawingRef.current = true;
  lastPoint.current = getPoint(event);

  canvas.setPointerCapture(event.pointerId);
};

const draw = (event) => {
  if (!drawingRef.current || !lastPoint.current) return;

  const ctx = canvasRef.current.getContext("2d");
  const point = getPoint(event);

  ctx.save();

  ctx.globalAlpha = brushOpacity;
  ctx.globalCompositeOperation =
    drawingTool === "eraser" ? "destination-out" : "source-over";

  ctx.strokeStyle = color;
  ctx.lineWidth = brush;

  ctx.beginPath();
  ctx.moveTo(lastPoint.current.x, lastPoint.current.y);
  ctx.lineTo(point.x, point.y);
  ctx.stroke();

  ctx.restore();

  lastPoint.current = point;
};

const stopDrawing = () => {
  drawingRef.current = false;
  lastPoint.current = null;
};

const undoDrawing = () => {
  const canvas = canvasRef.current;
  if (!canvas || undoStackRef.current.length <= 1) return;

  const ctx = canvas.getContext("2d");

  redoStackRef.current.push(
    ctx.getImageData(0, 0, canvas.width, canvas.height)
  );

  undoStackRef.current.pop();

  ctx.putImageData(
    undoStackRef.current[undoStackRef.current.length - 1],
    0,
    0
  );
};

const redoDrawing = () => {
  const canvas = canvasRef.current;
  if (!canvas || redoStackRef.current.length === 0) return;

  const ctx = canvas.getContext("2d");

  undoStackRef.current.push(
    ctx.getImageData(0, 0, canvas.width, canvas.height)
  );

  const nextState = redoStackRef.current.pop();

  ctx.putImageData(nextState, 0, 0);
};

const clearCanvas = () => {
  const canvas = canvasRef.current;
  if (!canvas) return;

  const ctx = canvas.getContext("2d");

  undoStackRef.current.push(
    ctx.getImageData(0, 0, canvas.width, canvas.height)
  );

  redoStackRef.current = [];

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = "#fffdfb";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.restore();
};

  const saveDrawing = () => {
    const canvas = canvasRef.current;
    const image = canvas.toDataURL("image/png");

    setDrawings((current) => [
      { id: Date.now(), image, date: new Date().toLocaleDateString() },
      ...current,
    ]);

    showNotice("Your little artwork is saved! ♡");
  };

  const uploadCollageImage = (event) => {
    const files = Array.from(event.target.files || []);

    files.forEach((file) => {
      if (!file.type.startsWith("image/")) return;

      const reader = new FileReader();
      reader.onload = () => {
        setCollageItems((current) => [
          ...current,
      {
  id: Date.now() + Math.random(),
  type: "image",
  content: reader.result,
  x: 50,
  y: 45,
  width: 220,
  rotation: 0,
}  ]);
      };
      reader.readAsDataURL(file);
    });

    event.target.value = "";
  };

  const addCollageText = () => {
    if (!collageText.trim()) return;

    setCollageItems((current) => [
      ...current,

   {
  id: Date.now(),
  type: "text",
  content: collageText.trim(),
  x: 50,
  y: 50,
  width: 180,
  rotation: 0,
} ]);

    setCollageText("");
  };

  const addSticker = (sticker) => {
    setCollageItems((current) => [
      ...current,
  {
  id: Date.now() + Math.random(),
  type: "sticker",
  content: sticker,
  x: 50,
  y: 50,
  width: 75,
  rotation: 0,
}  ]);
  };

  const removeCollageItem = (id) => {
    setCollageItems((current) => current.filter((item) => item.id !== id));
  };


const updateCollageItem = (id, changes) => {
  setCollageItems((items) =>
    items.map((item) =>
      item.id === id ? { ...item, ...changes } : item
    )
  );
};

const startCollageDrag = (event, item) => {
  if (event.target.closest("button")) return;

  event.preventDefault();
  setSelectedCollageId(item.id);

  setDraggingCollage({
    id: item.id,
    startX: event.clientX,
    startY: event.clientY,
    originalX: item.x ?? 50,
    originalY: item.y ?? 50,
  });

  event.currentTarget.setPointerCapture(event.pointerId);
};

const moveCollageItem = (event) => {
  if (!draggingCollage) return;

  const board = event.currentTarget;
  const rect = board.getBoundingClientRect();

  const dx = ((event.clientX - draggingCollage.startX) / rect.width) * 100;
  const dy = ((event.clientY - draggingCollage.startY) / rect.height) * 100;

  updateCollageItem(draggingCollage.id, {
    x: Math.max(0, Math.min(100, draggingCollage.originalX + dx)),
    y: Math.max(0, Math.min(100, draggingCollage.originalY + dy)),
  });
};

const stopCollageDrag = () => {
  setDraggingCollage(null);
};

const selectedCollageItem = collageItems.find(
  (item) => item.id === selectedCollageId
);


  const changePixel = (index) => {
    setPixelArt((current) => {
      const updated = [...current];
      updated[index] = color;
      return updated;
    });
  };

  const clearPixels = () => setPixelArt(Array(256).fill("#ffffff"));

  const addDream = () => {
    if (!dreamTitle.trim()) return;

    setDreams((current) => [
      {
        id: Date.now(),
        title: dreamTitle.trim(),
        note: dreamNote.trim(),
        color: ["#f9e2e9", "#e8e3fa", "#e0eee4", "#f8edcf"][current.length % 4],
      },
      ...current,
    ]);

    setDreamTitle("");
    setDreamNote("");
    showNotice("A new dream has been added ✨");
  };

  const deleteDream = (id) => {
    setDreams((current) => current.filter((dream) => dream.id !== id));
  };

  const backHome = () => setActive("home");

  const studioTitle = studios.find((studio) => studio.id === active)?.title;

  return (
    <div className="mlu-page">
      <div className="mlu-top">
        <button className="mlu-back" onClick={active === "home" ? () => window.history.back() : backHome}>
          ← {active === "home" ? "Back" : "All Studios"}
        </button>

        {active === "home" ? (
          <>
            <header className="mlu-hero">
              <div className="mlu-eyebrow">A LITTLE PLACE FOR YOUR IMAGINATION</div>
              <h1>My Little Universe</h1>
              <p>
                A tiny creative corner where your thoughts become art,
                <br /> and every little idea finds a home.
              </p>
              <div className="mlu-divider" />
              <div style={{ fontSize: 23 }}>✿　♡　✧</div>
            </header>

            <h2 className="mlu-section-title">Choose your little studio</h2>
            <p className="mlu-subtitle">There are no rules here. Just create what you love.</p>

            <div className="mlu-grid">
              {studios.map((studio) => (
                <button
                  key={studio.id}
                  className="mlu-card"
                  style={{ background: studio.color }}
                  onClick={() => setActive(studio.id)}
                >
                  <span className="mlu-card-icon">{studio.icon}</span>
                  <h3>{studio.title}</h3>
                  <p>{studio.desc}</p>
                  <span className="mlu-arrow">Explore studio ↗</span>
                </button>
              ))}
            </div>
          </>
        ) : (
          <div className="mlu-workspace">
            <div className="mlu-work-head">
              <div>
                <h2>{studios.find((studio) => studio.id === active)?.icon} {studioTitle}</h2>
                <p>A little space to make something lovely.</p>
              </div>
              <button className="mlu-btn" onClick={backHome}>← All studios</button>
            </div>

            {active === "sketch" && (
              <div className="mlu-panel">
                <div className="mlu-tools">
                  <div className="mlu-colors">
                    {palettes.map((c) => (
                      <button
                        key={c}
                        className={`mlu-color ${color === c ? "selected" : ""}`}
                        style={{ background: c }}
                        onClick={() => setColor(c)}
                        aria-label={`Choose ${c}`}
                      />
                    ))}
                    <input type="color" value={color} onChange={(e) => setColor(e.target.value)} />
                  </div>
                  <label style={{ font: "12px Arial", color: "#927d8c" }}>
  Brush size
  <input
    className="mlu-range"
    type="range"
    min="1"
    max="30"
    value={brush}
    onChange={(e) => setBrush(Number(e.target.value))}
  />
  {brush}px
</label>

<label style={{ font: "12px Arial", color: "#927d8c" }}>
  Brush size
  <input
    className="mlu-range"
    type="range"
    min="1"
    max="30"
    value={brush}
    onChange={(e) => setBrush(Number(e.target.value))}
  />
  {brush}px
</label>

<label style={{ font: "12px Arial", color: "#927d8c" }}>
  Brush opacity
  <input
    className="mlu-range"
    type="range"
    min="0.1"
    max="1"
    step="0.05"
    value={brushOpacity}
    onChange={(e) => setBrushOpacity(Number(e.target.value))}
  />
  {Math.round(brushOpacity * 100)}%
</label>

<button
  className={`mlu-btn ${drawingTool === "brush" ? "mlu-tool-active" : ""}`}
  onClick={() => setDrawingTool("brush")}
>
  🖌 Brush
</button>

<button
  className={`mlu-btn ${drawingTool === "eraser" ? "mlu-tool-active" : ""}`}
  onClick={() => setDrawingTool("eraser")}
>
  ◇ Eraser
</button>

<button
  className="mlu-btn"
  onClick={undoDrawing}
  disabled={undoStackRef.current.length <= 1}
>
  ↶ Undo
</button>

<button
  className="mlu-btn"
  onClick={redoDrawing}
  disabled={redoStackRef.current.length === 0}
>
  ↷ Redo
</button>

<button className="mlu-btn" onClick={clearCanvas}>
  Clear
</button>

<button className="mlu-btn primary" onClick={saveDrawing}>
  ♡ Save drawing
</button>
                </div>

                <canvas
                  ref={canvasRef}
                  className="mlu-canvas"
                  onPointerDown={startDrawing}
                  onPointerMove={draw}
                  onPointerUp={stopDrawing}
                  onPointerCancel={stopDrawing}
                  onPointerLeave={stopDrawing}
                />

                <h3 style={{ fontWeight: 400, color: "#927d8c", marginTop: 30 }}>Your little gallery</h3>
                {drawings.length === 0 ? (
                  <div className="mlu-empty">Your artwork will appear here after you save it ♡</div>
                ) : (
                  <div className="mlu-gallery">
                    {drawings.map((art) => (
                      <div className="mlu-art" key={art.id}>
                        <img src={art.image} alt="Saved drawing" />
                        <small>{art.date}</small>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

           
{active === "collage" && (
  <div className="mlu-panel">
    <div className="mlu-tools">
      <button
        className="mlu-btn primary"
        onClick={() => collageInput.current?.click()}
      >
        ＋ Add photos
      </button>

      <input
        ref={collageInput}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={uploadCollageImage}
      />

      <input
        className="mlu-input"
        style={{ maxWidth: 220 }}
        placeholder="Write a little note..."
        value={collageText}
        onChange={(e) => setCollageText(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && addCollageText()}
      />

      <button className="mlu-btn" onClick={addCollageText}>
        Add note
      </button>
    </div>

    <div className="mlu-tools">
      <span style={{ font: "12px Arial", color: "#9b8997" }}>
        Little stickers:
      </span>

      {["🌸", "🦋", "♡", "⭐", "🍓", "🌷", "☁️", "🎀", "🧸", "🌙"].map((sticker) => (
        <button
          className="mlu-btn"
          key={sticker}
          onClick={() => addSticker(sticker)}
        >
          {sticker}
        </button>
      ))}
    </div>

    {selectedCollageItem && (
      <div className="mlu-collage-controls">
        <div className="mlu-collage-control">
          <label>
            <span>↔ Resize</span>
            <strong>{selectedCollageItem.width || 180}px</strong>
          </label>

          <input
            type="range"
            min="45"
            max="420"
            value={selectedCollageItem.width || 180}
            onChange={(e) =>
              updateCollageItem(selectedCollageId, {
                width: Number(e.target.value),
              })
            }
          />
        </div>

        <div className="mlu-collage-control">
          <label>
            <span>⤾ Rotate</span>
            <strong>{selectedCollageItem.rotation || 0}°</strong>
          </label>

          <input
            type="range"
            min="-180"
            max="180"
            value={selectedCollageItem.rotation || 0}
            onChange={(e) =>
              updateCollageItem(selectedCollageId, {
                rotation: Number(e.target.value),
              })
            }
          />
        </div>

        <button
          className="mlu-btn"
          onClick={() => setSelectedCollageId(null)}
        >
          Deselect
        </button>
      </div>
    )}

    <div
      className="mlu-collage-board mlu-collage-edit-board"
      onPointerMove={moveCollageItem}
      onPointerUp={stopCollageDrag}
      onPointerCancel={stopCollageDrag}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          setSelectedCollageId(null);
        }
      }}
    >
      {collageItems.length === 0 && (
        <div className="mlu-empty" style={{ width: "100%" }}>
          Add photos, notes and stickers to make your own collage ♡
        </div>
      )}

      {collageItems.map((item) => (
        <div
          key={item.id}
          className={`mlu-collage-object ${
            selectedCollageId === item.id ? "selected" : ""
          }`}
          style={{
            left: `${item.x ?? 50}%`,
            top: `${item.y ?? 50}%`,
            width: item.type === "sticker"
              ? `${item.width || 75}px`
              : `${item.width || 180}px`,
            transform: `translate(-50%, -50%) rotate(${item.rotation || 0}deg)`,
          }}
          onPointerDown={(e) => startCollageDrag(e, item)}
          onClick={() => setSelectedCollageId(item.id)}
        >
          {item.type === "image" ? (
            <div className="mlu-polaroid">
              <img src={item.content} alt="Collage memory" />
              <button
                onClick={() => {
                  removeCollageItem(item.id);
                  setSelectedCollageId(null);
                }}
              >
                ×
              </button>
            </div>
          ) : item.type === "text" ? (
            <div className="mlu-note">
              {item.content}
              <button
                onClick={() => {
                  removeCollageItem(item.id);
                  setSelectedCollageId(null);
                }}
              >
                ×
              </button>
            </div>
          ) : (
            <div className="mlu-sticker">
              {item.content}
              <button
                onClick={() => {
                  removeCollageItem(item.id);
                  setSelectedCollageId(null);
                }}
              >
                ×
              </button>
            </div>
          )}
        </div>
      ))}
    </div>

    <p style={{
      font: "11px Arial",
      color: "#a894a2",
      textAlign: "center",
      marginTop: 17
    }}>
      Select an item to resize or rotate. Drag it anywhere on your board ♡
    </p>
  </div>
)}







            {active === "pixel" && (
              <div className="mlu-panel">
                <div className="mlu-tools">
                  <div className="mlu-colors">
                    {palettes.map((c) => (
                      <button
                        key={c}
                        className={`mlu-color ${color === c ? "selected" : ""}`}
                        style={{ background: c }}
                        onClick={() => setColor(c)}
                      />
                    ))}
                    <input type="color" value={color} onChange={(e) => setColor(e.target.value)} />
                  </div>
                  <button className="mlu-btn" onClick={clearPixels}>Clear pixels</button>
                </div>
                <div className="mlu-pixel-grid">
                  {pixelArt.map((pixel, index) => (
                    <button
                      key={index}
                      className="mlu-pixel"
                      style={{ background: pixel }}
                      onClick={() => changePixel(index)}
                      aria-label={`Pixel ${index + 1}`}
                    />
                  ))}
                </div>
                <p style={{ textAlign: "center", font: "12px Arial", color: "#a894a2" }}>
                  Choose a color, then tap the little squares to create pixel art.
                  <br />Your work is saved automatically.
                </p>
              </div>
            )}

           
            {active === "coloring" && (
  <div className="mlu-panel">

    <div className="mlu-coloring-heading">
      <h2>🌸 My Coloring Book</h2>
      <p>Choose a picture and make it beautiful!</p>
    </div>

    <div className="mlu-coloring-gallery">
      {coloringPages.map((page, index) => (
        <button
          key={page.file}
          className={`mlu-coloring-card ${
            selectedColoringPage === index ? "active" : ""
          }`}
          onClick={() => setSelectedColoringPage(index)}
        >
          <img
            src={`/coloring-pages/${page.file}`}
            alt={page.name}
          />
          <span>{page.emoji} {page.name}</span>
        </button>
      ))}
    </div>

<div className="mlu-coloring-palette">
  <span>Choose your color ♡</span>

  {palettes.map((c) => (
    <button
      key={c}
      type="button"
      className={`mlu-color ${
        selectedColoring === c ? "selected" : ""
      }`}
      style={{ background: c }}
      onClick={() => setSelectedColoring(c)}
      aria-label={`Choose ${c}`}
    />
  ))}

  <input
    type="color"
    value={selectedColoring}
    onChange={(e) => setSelectedColoring(e.target.value)}
    aria-label="Custom color"
  />
</div>


    <div className="mlu-coloring-book">
      <div className="mlu-coloring-book-title">
        <span>
          {coloringPages[selectedColoringPage].emoji}
          {" "}{coloringPages[selectedColoringPage].name}
        </span>
        <small>
          Page {selectedColoringPage + 1} of {coloringPages.length}
        </small>
      </div>

      
<ColoringCanvas
  key={coloringPages[selectedColoringPage].file}
  imageUrl={`/coloring-pages/${coloringPages[selectedColoringPage].file}`}
  imageName={coloringPages[selectedColoringPage].file}
  selectedColor={selectedColoring}
/>


      <div className="mlu-coloring-actions">
        <button
          className="mlu-btn"
          disabled={selectedColoringPage === 0}
          onClick={() =>
            setSelectedColoringPage((p) => p - 1)
          }
        >
          ← Previous
        </button>

        <a
          className="mlu-btn primary"
          href={`/coloring-pages/${coloringPages[selectedColoringPage].file}`}
          download={coloringPages[selectedColoringPage].file}
        >
          ↓ Download PNG
        </a>

        <button
          className="mlu-btn"
          disabled={selectedColoringPage === coloringPages.length - 1}
          onClick={() =>
            setSelectedColoringPage((p) => p + 1)
          }
        >
          Next →
        </button>
      </div>
    </div>

  </div>
)}         





            {active === "dream" && (
              <div className="mlu-panel">
                <div className="mlu-dream-form">
                  <input className="mlu-input" placeholder="Your dream..." value={dreamTitle} onChange={(e) => setDreamTitle(e.target.value)} />
                  <input className="mlu-input" placeholder="A little note about it..." value={dreamNote} onChange={(e) => setDreamNote(e.target.value)} />
                  <button className="mlu-btn primary" onClick={addDream}>＋ Add dream</button>
                </div>
                <div className="mlu-dream-grid">
                  {dreams.map((dream) => (
                    <div className="mlu-dream-card" key={dream.id} style={{ background: dream.color }}>
                      <button onClick={() => deleteDream(dream.id)} aria-label="Delete dream">×</button>
                      <span>✧　♡　✧</span>
                      <h3>{dream.title}</h3>
                      <p>{dream.note}</p>
                    </div>
                  ))}
                </div>
                {dreams.length === 0 && <div className="mlu-empty">Your dream board is waiting for your dreams ✨</div>}
              </div>
            )}
          </div>
        )}

        {notice && <div className="mlu-toast">{notice}</div>}
      </div>
    </div>
  );
}
