
import { useEffect, useRef, useState } from "react";
import {
  ImagePlus, Type, Heart, Flower2, Sparkles, Trash2,
  Save, Plus, Palette, Sticker, RotateCcw,
  Download, FileImage, FileText, Layers
} from "lucide-react";
import "./Scrapbook.css";

const TEXT_STYLES = [
  { name: "Dreamy Handwriting", font: "'Comic Sans MS', cursive", weight: 400, italic: true },
  { name: "Elegant Cursive", font: "cursive", weight: 400, italic: true },
  { name: "Vintage Serif", font: "Georgia, serif", weight: 400, italic: false },
  { name: "Typewriter", font: "'Courier New', monospace", weight: 400, italic: false },
  { name: "Cute Bubble", font: "'Trebuchet MS', sans-serif", weight: 900, italic: false },
  { name: "Japanese Minimal", font: "'Yu Mincho', 'Noto Serif', serif", weight: 400, italic: false },
  { name: "Retro 70s", font: "Impact, sans-serif", weight: 400, italic: false },
  { name: "Bold Magazine", font: "Arial, sans-serif", weight: 900, italic: false },
  { name: "Romantic Script", font: "cursive", weight: 400, italic: true },
  { name: "Newspaper", font: "'Times New Roman', serif", weight: 700, italic: false },
  { name: "Chalkboard", font: "'Comic Sans MS', cursive", weight: 700, italic: true },
  { name: "Monospace", font: "monospace", weight: 400, italic: false },
  { name: "Cottagecore", font: "Georgia, serif", weight: 400, italic: true },
  { name: "Aesthetic Thin", font: "'Helvetica Neue', sans-serif", weight: 300, italic: false },
  { name: "Sticker Lettering", font: "'Trebuchet MS', sans-serif", weight: 900, italic: false },
];

const PAPERS = [
  { name: "Blush", color: "#f8e9e8" },
  { name: "Cream", color: "#f5eddd" },
  { name: "Sage", color: "#e7eee2" },
  { name: "Lavender", color: "#eee8f5" },
  { name: "Sky", color: "#e7eff5" },
  { name: "Vintage", color: "#e8d8bd" },
  { name: "Rose", color: "#f2dce3" },
  { name: "White", color: "#fffdf8" },
];

const STICKERS = ["♡", "✿", "🌷", "🦋", "⭐", "☁️", "🎀", "🍓", "🌼", "🌙", "✨", "🍒", "🧸", "𓍢ִ໋🌷͙֒", "☀️", "🕊️"];
const WASHI_TAPES = [
  { name: "Rose Floral", color: "#e9b9c7", pattern: "🌸" },
  { name: "Lavender", color: "#c9b9df", pattern: "✿" },
  { name: "Sakura", color: "#f3c9d5", pattern: "🌸" },
  { name: "Mint Garden", color: "#b9d7c6", pattern: "❀" },
  { name: "Vintage", color: "#d7bd91", pattern: "✧" },
  { name: "Peach", color: "#f2c4a9", pattern: "♡" },
];

const PAPER_TEXTURES = [
  { name: "Dotted", value: "dots" },
  { name: "Grid", value: "grid" },
  { name: "Lined", value: "lines" },
  { name: "Vintage Paper", value: "vintage" },
  { name: "Plain", value: "plain" },
];
const makeId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const initialPage = {
  paper: "#f8e9e8",
  elements: [],
};

export default function Scrapbook() {
  const boardRef = useRef(null);
  const fileRef = useRef(null);
  const [pages, setPages] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("yume_scrapbook_pages"));
      return Array.isArray(saved) && saved.length ? saved : [initialPage];
    } catch {
      return [initialPage];
    }
  });
  const [pageIndex, setPageIndex] = useState(0);
  const [selectedId, setSelectedId] = useState(null);
  const [activeTab, setActiveTab] = useState("text");
  const [drag, setDrag] = useState(null);
  const [savedMessage, setSavedMessage] = useState(false);
const [pageTurning, setPageTurning] = useState(false);
  const page = pages[pageIndex] || initialPage;
  const selected = page.elements.find((item) => item.id === selectedId);

  useEffect(() => {
    try {
      localStorage.setItem("yume_scrapbook_pages", JSON.stringify(pages));
      setSavedMessage(true);
      const timer = setTimeout(() => setSavedMessage(false), 1600);
      return () => clearTimeout(timer);
    } catch {
      setSavedMessage(false);
    }
  }, [pages]);

  const updatePage = (updater) => {
    setPages((current) =>
      current.map((item, index) =>
        index === pageIndex ? updater(item) : item
      )
    );
  };

  const addElement = (element) => {
    const item = { id: makeId(), x: 42, y: 38, ...element };
    updatePage((current) => ({
      ...current,
      elements: [...current.elements, item],
    }));
    setSelectedId(item.id);
  };

  const addText = () => {
    addElement({
      type: "text",
      text: "Write your little memory...",
      styleIndex: 0,
      color: "#805d68",
      size: 25,
      bold: false,
      italic: true,
      align: "center",
      highlight: false,
      rotation: -2,
    });
    setActiveTab("text");
  };

  const addSticker = (sticker) => {
    addElement({
      type: "sticker",
      text: sticker,
      size: 48,
      rotation: Math.random() * 16 - 8,
    });
  };

  const addPhoto = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) return;

    const reader = new FileReader();
    reader.onload = () => {
      addElement({
        type: "image",
        src: reader.result,
        size: 180,
        rotation: Math.random() * 8 - 4,
        caption: "",
      });
    };
    reader.readAsDataURL(file);
    event.target.value = "";
  };

  const updateElement = (id, changes) => {
    updatePage((current) => ({
      ...current,
      elements: current.elements.map((item) =>
        item.id === id ? { ...item, ...changes } : item
      ),
    }));
  };

  const deleteSelected = () => {
    if (!selectedId) return;
    updatePage((current) => ({
      ...current,
      elements: current.elements.filter((item) => item.id !== selectedId),
    }));
    setSelectedId(null);
  };

  const startDrag = (event, item) => {
    if (event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    const rect = boardRef.current.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width * 100;
    const y = (event.clientY - rect.top) / rect.height * 100;
    setSelectedId(item.id);
    setDrag({ id: item.id, offsetX: x - item.x, offsetY: y - item.y });
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };

  const moveElement = (event) => {
    if (!drag || !boardRef.current) return;
    const rect = boardRef.current.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width * 100 - drag.offsetX;
    const y = (event.clientY - rect.top) / rect.height * 100 - drag.offsetY;
    updateElement(drag.id, {
      x: Math.max(0, Math.min(90, x)),
      y: Math.max(0, Math.min(90, y)),
    });
  };

  const addPage = () => {
    setPages((current) => [...current, initialPage]);
    setPageIndex(pages.length);
    setSelectedId(null);
  };

  const changePaper = (color) => {
    updatePage((current) => ({ ...current, paper: color }));
  };

  const changeTexture = (texture) => {
  updatePage((current) => ({ ...current, texture }));
};

const addTape = (tape) => {
  addElement({
    type: "tape",
    color: tape.color,
    pattern: tape.pattern,
    size: 125,
    rotation: Math.random() * 12 - 6,
  });
};

const turnToPage = (nextIndex) => {
  if (
    nextIndex < 0 ||
    nextIndex >= pages.length ||
    nextIndex === pageIndex ||
    pageTurning
  ) return;

  setPageTurning(true);
  setSelectedId(null);

  setTimeout(() => {
    setPageIndex(nextIndex);
    setPageTurning(false);
  }, 420);
};

const resetPage = () => {
    if (!window.confirm("Clear everything on this scrapbook page?")) return;
    updatePage((current) => ({ ...current, elements: [] }));
    setSelectedId(null);
  };

  const exportPageImage = async () => {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");

  canvas.width = 1600;
  canvas.height = 1280;

  const currentPage = pages[pageIndex];
  const paperColors = currentPage.paper || "#fffdf8";

  ctx.fillStyle = paperColors;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Paper texture
  if (currentPage.texture === "dots") {
    ctx.fillStyle = "rgba(120,90,90,.12)";
    for (let x = 15; x < 1600; x += 26) {
      for (let y = 15; y < 1280; y += 26) {
        ctx.beginPath();
        ctx.arc(x, y, 1.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  if (currentPage.texture === "grid") {
    ctx.strokeStyle = "rgba(120,100,130,.13)";
    ctx.lineWidth = 1;
    for (let x = 0; x < 1600; x += 35) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 1280);
      ctx.stroke();
    }
    for (let y = 0; y < 1280; y += 35) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(1600, y);
      ctx.stroke();
    }
  }

  if (currentPage.texture === "lines") {
    ctx.strokeStyle = "rgba(120,100,130,.16)";
    ctx.lineWidth = 1;
    for (let y = 35; y < 1280; y += 38) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(1600, y);
      ctx.stroke();
    }
  }

  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(143,105,115,.7)";
  ctx.font = "italic 28px Georgia";
  ctx.fillText("✿  little moments  ✿", 800, 55);

  for (const item of currentPage.elements) {
    const x = (item.x / 100) * canvas.width;
    const y = (item.y / 100) * canvas.height;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(((item.rotation || 0) * Math.PI) / 180);

    if (item.type === "text") {
      const style = TEXT_STYLES[item.styleIndex || 0];

      ctx.font = `${item.italic ? "italic " : ""}${item.bold ? "bold " : ""}${item.size * 1.35}px ${style.font}`;
      ctx.fillStyle = item.color || "#805d68";
      ctx.textAlign = item.align || "center";

      if (item.highlight) {
        ctx.fillStyle = "rgba(255,226,150,.55)";
        ctx.fillRect(-150, -item.size, 300, item.size * 1.8);
        ctx.fillStyle = item.color || "#805d68";
      }

      const lines = String(item.text || "").split("\n");
      lines.forEach((line, index) => {
        ctx.fillText(line, 0, index * item.size * 1.6);
      });
    }

    if (item.type === "sticker") {
      ctx.font = `${item.size * 1.5}px serif`;
      ctx.textAlign = "center";
      ctx.fillText(item.text, 0, 0);
    }

    if (item.type === "tape") {
      ctx.fillStyle = item.color;
      ctx.globalAlpha = 0.8;
      ctx.fillRect(-item.size * 1.2, -16, item.size * 2.4, 32);
      ctx.globalAlpha = 1;
      ctx.font = "18px serif";
      ctx.textAlign = "center";
      ctx.fillText(item.pattern, 0, 7);
    }

    if (item.type === "image") {
      const image = new Image();
      image.src = item.src;

      await new Promise((resolve) => {
        image.onload = resolve;
        image.onerror = resolve;
      });

      if (image.complete && image.naturalWidth) {
        const width = item.size * 2;
        const height = width;

        ctx.fillStyle = "#fffdf9";
        ctx.shadowColor = "rgba(70,50,50,.2)";
        ctx.shadowBlur = 12;
        ctx.fillRect(-width / 2, -height / 2, width, height + 45);
        ctx.shadowBlur = 0;

        ctx.drawImage(
          image,
          -width / 2 + 10,
          -height / 2 + 10,
          width - 20,
          height - 20
        );

        ctx.fillStyle = "#866c68";
        ctx.font = "20px cursive";
        ctx.textAlign = "center";
        ctx.fillText(
          item.caption || "a lovely day ♡",
          0,
          height / 2 + 30
        );
      }
    }

    ctx.restore();
  }

  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(143,105,115,.7)";
  ctx.font = "italic 22px Georgia";
  ctx.fillText("made with love ♡", 800, 1245);

  const link = document.createElement("a");
  link.download = `yume-scrapbook-page-${pageIndex + 1}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
};

const exportScrapbookPDF = () => {
  const printWindow = window.open("", "_blank");

  if (!printWindow) {
    alert("Please allow pop-ups to export your scrapbook PDF.");
    return;
  }

  const pagesHTML = pages.map((item, index) => {
    const elementsHTML = item.elements.map((element) => {
      const commonStyle = `
        position:absolute;
        left:${element.x}%;
        top:${element.y}%;
        transform:rotate(${element.rotation || 0}deg);
      `;

      if (element.type === "image") {
        return `
          <div style="${commonStyle}width:${element.size}px;padding:9px 9px 27px;background:#fffdf9;text-align:center;box-shadow:0 3px 12px #0002">
            <img src="${element.src}" style="width:100%;display:block;"/>
            <div style="font:12px cursive;color:#866c68;margin-top:7px">${String(element.caption || "a lovely day ♡").replace(/[<>&"]/g, "")}</div>
          </div>`;
      }

      if (element.type === "sticker") {
        return `<div style="${commonStyle}font-size:${element.size}px">${element.text}</div>`;
      }

      if (element.type === "tape") {
        return `<div style="${commonStyle}width:${element.size * 2}px;padding:8px 0;text-align:center;background:${element.color};opacity:.85">${element.pattern}</div>`;
      }

      const style = TEXT_STYLES[element.styleIndex || 0];

      return `<div style="${commonStyle}font-family:${style.font};font-size:${element.size}px;color:${element.color};font-weight:${element.bold ? "bold" : "normal"};font-style:${element.italic ? "italic" : "normal"};text-align:${element.align || "center"};white-space:pre-wrap">${String(element.text || "").replace(/[<>&"]/g, "")}</div>`;
    }).join("");

    return `
      <section class="print-page" style="background-color:${item.paper || "#fffdf8"}">
        <div class="print-decoration">✿ &nbsp; little moments &nbsp; ✿</div>
        ${elementsHTML}
        <div class="print-footer">made with love ♡</div>
      </section>`;
  }).join("");

  printWindow.document.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>Yume no Nikki - Scrapbook</title>
        <style>
          * { box-sizing:border-box; }
          body { margin:0; font-family:Georgia,serif; }
          .print-page {
            position:relative;
            width:100%;
            height:265mm;
            overflow:hidden;
            page-break-after:always;
            background-image:radial-gradient(#80606018 .7px,transparent .7px);
            background-size:13px 13px;
          }
          .print-decoration,.print-footer {
            position:absolute;
            left:0;
            width:100%;
            text-align:center;
            color:#987b83;
            font-style:italic;
          }
          .print-decoration { top:15px; }
          .print-footer { bottom:15px; }
          @page { size:A4 landscape; margin:10mm; }
          @media print { body { -webkit-print-color-adjust:exact; print-color-adjust:exact; } }
        </style>
      </head>
      <body>${pagesHTML}</body>
    </html>
  `);

  printWindow.document.close();

  printWindow.onload = () => {
    printWindow.focus();
    printWindow.print();
  };
};

  return (
    <section className="scrapbook-studio">
      <header className="scrapbook-heading">
        <div>
          <span className="scrapbook-eyebrow"><Sparkles size={14} /> LITTLE MEMORIES, BEAUTIFULLY KEPT</span>
          <h2>My Scrapbook Studio</h2>
          <p>A little place for all the things you want to remember ♡</p>
        </div>
        <div className="scrapbook-save-status">
          <Save size={15} /> {savedMessage ? "Saved ♡" : "Auto save"}
        </div>
      </header>

      <div className="scrapbook-layout">
        <aside className="scrapbook-tools">
          <div className="scrapbook-tabs">
            <button className={activeTab === "text" ? "active" : ""} onClick={() => setActiveTab("text")}><Type size={16} /> Text</button>
            <button className={activeTab === "photos" ? "active" : ""} onClick={() => setActiveTab("photos")}><ImagePlus size={16} /> Photos</button>
            <button className={activeTab === "stickers" ? "active" : ""} onClick={() => setActiveTab("stickers")}><Sticker size={16} /> Stickers</button>
            <button className={activeTab === "paper" ? "active" : ""} onClick={() => setActiveTab("paper")}><Palette size={16} /> Paper</button>
            <button
  className={activeTab === "tape" ? "active" : ""}
  onClick={() => setActiveTab("tape")}
>
  <Heart size={16} /> Washi
</button>
          </div>

          {activeTab === "text" && (
            <div className="scrapbook-panel-content">
              <button className="scrapbook-add-button" onClick={addText}><Plus size={16} /> Add text</button>
              <h4>Choose a text style</h4>
              <div className="scrapbook-style-list">
                {TEXT_STYLES.map((style, index) => (
                  <button
                    key={style.name}
                    className={`scrapbook-style-option ${selected?.type === "text" && selected.styleIndex === index ? "chosen" : ""}`}
                    onClick={() => {
                      if (selected?.type === "text") updateElement(selected.id, { styleIndex: index });
                      else {
                        addElement({
                          type: "text", text: "A little lovely memory ♡",
                          styleIndex: index, color: "#805d68", size: 25,
                          bold: style.weight >= 700, italic: style.italic,
                          align: "center", highlight: false, rotation: -2,
                        });
                      }
                    }}
                  >
                    <span style={{ fontFamily: style.font, fontWeight: style.weight, fontStyle: style.italic ? "italic" : "normal" }}>
                      {style.name === "Sticker Lettering" ? "Lovely ♡" : style.name === "Japanese Minimal" ? "小さな思い出" : "My little memories"}
                    </span>
                    <small>{style.name}</small>
                  </button>
                ))}
              </div>

              {selected?.type === "text" && (
                <div className="scrapbook-edit-controls">
                  <h4>Edit selected text</h4>
                  <textarea value={selected.text} onChange={(e) => updateElement(selected.id, { text: e.target.value })} rows={3} />
                  <label>Font size: {selected.size}px</label>
                  <input type="range" min="12" max="64" value={selected.size} onChange={(e) => updateElement(selected.id, { size: Number(e.target.value) })} />
                  <label>Text color</label>
                  <input type="color" value={selected.color} onChange={(e) => updateElement(selected.id, { color: e.target.value })} />
                  <div className="scrapbook-control-row">
                    <button onClick={() => updateElement(selected.id, { bold: !selected.bold })}>B</button>
                    <button onClick={() => updateElement(selected.id, { italic: !selected.italic })}><i>I</i></button>
                    <button onClick={() => updateElement(selected.id, { highlight: !selected.highlight })}>Highlight</button>
                  </div>
                  <label>Alignment</label>
                  <select value={selected.align} onChange={(e) => updateElement(selected.id, { align: e.target.value })}>
                    <option value="left">Left</option><option value="center">Center</option><option value="right">Right</option>
                  </select>
                </div>
              )}
            </div>
          )}

          {activeTab === "photos" && (
            <div className="scrapbook-panel-content">
              <button className="scrapbook-add-button" onClick={() => fileRef.current?.click()}><ImagePlus size={16} /> Upload a photo</button>
              <input ref={fileRef} type="file" accept="image/*" hidden onChange={addPhoto} />
              <p className="scrapbook-hint">Your photos will appear in a little Polaroid frame. Drag them anywhere on your page.</p>
              {selected?.type === "image" && (
                <div className="scrapbook-edit-controls">
                  <h4>Edit photo</h4>
                  <label>Photo size: {selected.size}px</label>
                  <input type="range" min="90" max="300" value={selected.size} onChange={(e) => updateElement(selected.id, { size: Number(e.target.value) })} />
                  <label>Caption</label>
                  <input value={selected.caption || ""} placeholder="Write a tiny caption..." onChange={(e) => updateElement(selected.id, { caption: e.target.value })} />
                </div>
              )}
            </div>
          )}

          {activeTab === "stickers" && (
            <div className="scrapbook-panel-content">
              <h4>Little decorations</h4>
              <div className="scrapbook-sticker-grid">
                {STICKERS.map((sticker, index) => <button key={index} onClick={() => addSticker(sticker)}>{sticker}</button>)}
              </div>
              {selected?.type === "sticker" && (
                <div className="scrapbook-edit-controls">
                  <label>Sticker size: {selected.size}px</label>
                  <input type="range" min="20" max="100" value={selected.size} onChange={(e) => updateElement(selected.id, { size: Number(e.target.value) })} />
                </div>
              )}
            </div>
          )}

          {activeTab === "paper" && (
            <div className="scrapbook-panel-content">
              <h4>Choose your paper</h4>
              <div className="scrapbook-paper-grid">
                {PAPERS.map((paper) => (
                  <button key={paper.name} onClick={() => changePaper(paper.color)} className={page.paper === paper.color ? "chosen" : ""}>
                    <span style={{ background: paper.color }} />{paper.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {activeTab === "tape" && (
  <div className="scrapbook-panel-content">
    <h4>Little washi tapes</h4>

    <div className="scrapbook-tape-list">
      {WASHI_TAPES.map((tape) => (
        <button
          key={tape.name}
          onClick={() => addTape(tape)}
          style={{ background: tape.color }}
        >
          <span>{tape.pattern}</span>
          {tape.name}
        </button>
      ))}
    </div>

    <h4>Paper textures</h4>

    <div className="scrapbook-texture-list">
      {PAPER_TEXTURES.map((texture) => (
        <button
          key={texture.value}
          className={(page.texture || "dots") === texture.value ? "chosen" : ""}
          onClick={() => changeTexture(texture.value)}
        >
          {texture.name}
        </button>
      ))}
    </div>

    {selected?.type === "tape" && (
      <div className="scrapbook-edit-controls">
        <h4>Edit selected tape</h4>
        <label>Width: {selected.size}px</label>
        <input
          type="range"
          min="50"
          max="220"
          value={selected.size}
          onChange={(e) =>
            updateElement(selected.id, { size: Number(e.target.value) })
          }
        />
      </div>
    )}
  </div>
)}

          {selected && (
            <button className="scrapbook-delete-button" onClick={deleteSelected}><Trash2 size={15} /> Delete selected item</button>
          )}
        </aside>

        <main className="scrapbook-workspace">
          <div className="scrapbook-page-topbar">
            <span>MY MEMORY PAGE · {String(pageIndex + 1).padStart(2, "0")}</span>
            <button onClick={resetPage}><RotateCcw size={14} /> Clear page</button>
            <button onClick={exportPageImage}>
  <FileImage size={14} /> Export PNG
</button>

<button onClick={exportScrapbookPDF}>
  <FileText size={14} /> Export PDF
</button>
          </div>

          <div
className={`scrapbook-board scrapbook-texture-${page.texture || "dots"} ${
  pageTurning ? "scrapbook-page-turning" : ""
}`}
ref={boardRef}
            style={{ backgroundColor: page.paper }}
            onPointerMove={moveElement}
            onPointerUp={() => setDrag(null)}
            onPointerCancel={() => setDrag(null)}
            onPointerDown={() => setSelectedId(null)}
          >
            <div className="scrapbook-board-decoration scrapbook-board-top">✿ &nbsp; little moments &nbsp; ✿</div>
            {page.elements.map((item) => {
              const style = TEXT_STYLES[item.styleIndex || 0];
              return (
                <div
                  key={item.id}
                  className={`scrapbook-item ${selectedId === item.id ? "selected" : ""} ${item.type === "image" ? "polaroid-item" : ""}`}
                  style={{
                    left: `${item.x}%`,
                    top: `${item.y}%`,
                    transform: `rotate(${item.rotation || 0}deg)`,
                    zIndex: selectedId === item.id ? 20 : 2,
                  }}
                  onPointerDown={(e) => startDrag(e, item)}
                  onClick={(e) => { e.stopPropagation(); setSelectedId(item.id); }}
                >
                  {item.type === "text" && (
                    <div
                      className="scrapbook-text-item"
                      style={{
                        fontFamily: style.font,
                        fontSize: `${item.size}px`,
                        color: item.color,
                        fontWeight: item.bold ? 800 : style.weight,
                        fontStyle: item.italic ? "italic" : style.italic ? "italic" : "normal",
                        textAlign: item.align,
                        background: item.highlight ? "rgba(255, 226, 150, .55)" : "transparent",
                      }}
                    >{item.text}</div>
                  )}
                  {item.type === "sticker" && <div className="scrapbook-sticker-item" style={{ fontSize: `${item.size}px` }}>{item.text}</div>}
                  {item.type === "tape" && (
  <div
    className="scrapbook-tape-item"
    style={{
      width: `${item.size * 2}px`,
      background: item.color,
    }}
  >
    {item.pattern}
  </div>
)}
                  {item.type === "image" && (
                    <div className="scrapbook-polaroid" style={{ width: `${item.size}px` }}>
                      <img src={item.src} alt="Scrapbook memory" draggable="false" />
                      <div>{item.caption || "a lovely day ♡"}</div>
                    </div>
                  )}
                </div>
              );
            })}
            {page.elements.length === 0 && (
              <div className="scrapbook-empty-message">
                <Flower2 size={34} />
                <strong>Your page is waiting for memories...</strong>
                <span>Add a photo, write something sweet, or decorate it ♡</span>
              </div>
            )}
            <div className="scrapbook-board-decoration scrapbook-board-bottom">made with love ♡</div>
          </div>

          <div className="scrapbook-page-navigation">
            <button disabled={pageIndex === 0} onClick={() => turnToPage(pageIndex - 1)}>
  ← Previous
</button>
            <span>Page {pageIndex + 1} of {pages.length}</span>
            <button onClick={addPage}><Plus size={15} /> New page</button>
<button
  disabled={pageIndex >= pages.length - 1}
  onClick={() => turnToPage(pageIndex + 1)}
>
  Next →
</button>
          </div>
        </main>
      </div>
    </section>
  );
}
