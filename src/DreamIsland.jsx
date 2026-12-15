
import { useEffect, useMemo, useState } from "react";
import {
  Globe2, Search, Heart, Plane, MapPin, ArrowLeft,
  LoaderCircle, Sparkles, History, Utensils, Camera,
  ChevronRight, X
} from "lucide-react";
import "./DreamIsland.css";

const MAP_URL =
  "https://raw.githubusercontent.com/datasets/geo-countries/master/data/countries.geojson";

const STORAGE_KEY = "yume_dream_island_v3";

const EMPTY_STATUS = {
  status: "none",
  note: "",
};

function getCode(feature) {
  const p = feature.properties || {};
  const code =
    p["ISO3166-1-Alpha-3"] ||
    p.ISO_A3 ||
    p.ADM0_A3 ||
    p.SOV_A3 ||
    "";

  return code && code !== "-99"
    ? code
    : (p.name || "unknown").toUpperCase().replace(/[^A-Z]/g, "_");
}

function getName(feature) {
  return (
    feature.properties?.name ||
    feature.properties?.ADMIN ||
    feature.properties?.NAME ||
    "Unknown country"
  );
}

function getAlpha2(feature) {
  const p = feature.properties || {};
  const code = p["ISO3166-1-Alpha-2"] || p.ISO_A2 || "";
  return code && code !== "-99" ? code : "";
}

function flagEmoji(code) {
  if (!code || code.length !== 2) return "🌍";
  return [...code.toUpperCase()]
    .map((char) => String.fromCodePoint(127397 + char.charCodeAt(0)))
    .join("");
}

function readSaved() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
  } catch {
    return {};
  }
}

function polygonPath(rings, project) {
  return rings
    .map((ring) =>
      ring
        .map((point, index) => {
          const [x, y] = project(point[0], point[1]);
          return `${index === 0 ? "M" : "L"}${x.toFixed(2)},${y.toFixed(2)}`;
        })
        .join(" ") + " Z"
    )
    .join(" ");
}

function geometryPath(geometry, project) {
  if (!geometry) return "";
  if (geometry.type === "Polygon") {
    return polygonPath(geometry.coordinates, project);
  }
  if (geometry.type === "MultiPolygon") {
    return geometry.coordinates
      .map((polygon) => polygonPath(polygon, project))
      .join(" ");
  }
  return "";
}

function getWikipediaTitle(name) {
  const aliases = {
    "United States of America": "United States",
    "Russian Federation": "Russia",
    "Republic of Korea": "South Korea",
    "Democratic People's Republic of Korea": "North Korea",
    "Czechia": "Czech Republic",
    "Türkiye": "Turkey",
    "Côte d'Ivoire": "Ivory Coast",
    "Congo": "Republic of the Congo",
    "Democratic Republic of the Congo": "Democratic Republic of the Congo",
    "The Gambia": "Gambia",
    "North Macedonia": "North Macedonia",
    "Timor-Leste": "East Timor",
    "Cabo Verde": "Cape Verde",
    "Eswatini": "Eswatini",
    "Myanmar": "Myanmar",
    "Palestine": "State of Palestine",
  };

  return aliases[name] || name;
}

const GUIDE_CATEGORIES = [
  {
    key: "places",
    title: "Famous Places",
    subtitle: "Beautiful places to explore",
    icon: Camera,
    emoji: "🏯",
    patterns: /tourism|tourist|attraction|landmark|monument|architecture|heritage|world heritage|places|sightseeing/i,
  },
  {
    key: "food",
    title: "Famous Food",
    subtitle: "A taste of the country",
    icon: Utensils,
    emoji: "🍜",
    patterns: /cuisine|food|gastronomy|dish|drink|culinary|cooking|national dish/i,
  },
  {
    key: "history",
    title: "Short History",
    subtitle: "Stories from the past",
    icon: History,
    emoji: "📜",
    patterns: /history|historical|early history|ancient|independence|colonial|timeline/i,
  },
];

export default function DreamIsland() {
  const [features, setFeatures] = useState([]);
  const [saved, setSaved] = useState(readSaved);
  const [selected, setSelected] = useState(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [guide, setGuide] = useState(null);
  const [guideLoading, setGuideLoading] = useState(false);
  const [guideError, setGuideError] = useState("");

  useEffect(() => {
    let alive = true;

    async function loadMap() {
      try {
        const response = await fetch(MAP_URL);
        if (!response.ok) throw new Error("World map could not be loaded.");

        const data = await response.json();

        if (!data.features || !Array.isArray(data.features)) {
          throw new Error("Invalid world map data.");
        }

        if (alive) setFeatures(data.features);
      } catch (err) {
        if (alive) setError(err.message || "Could not load the world map.");
      } finally {
        if (alive) setLoading(false);
      }
    }

    loadMap();

    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
  }, [saved]);

  const countries = useMemo(() => {
    const unique = new Map();

    features.forEach((feature) => {
      const name = getName(feature);
      const code = getCode(feature);

      if (!name || code === "UNKNOWN") return;
      if (!unique.has(code)) {
        unique.set(code, {
          code,
          name,
          alpha2: getAlpha2(feature),
          feature,
        });
      }
    });

    return [...unique.values()].sort((a, b) =>
      a.name.localeCompare(b.name)
    );
  }, [features]);

  const filteredCountries = useMemo(() => {
    return countries.filter((country) => {
      const matchesSearch = country.name
        .toLowerCase()
        .includes(search.toLowerCase());

      const status = saved[country.code]?.status || "none";

      const matchesFilter =
        filter === "all" ||
        (filter === "visited" && status === "visited") ||
        (filter === "dream" && status === "dream");

      return matchesSearch && matchesFilter;
    });
  }, [countries, search, filter, saved]);

  const visitedCount = countries.filter(
    (country) => saved[country.code]?.status === "visited"
  ).length;

  const dreamCount = countries.filter(
    (country) => saved[country.code]?.status === "dream"
  ).length;

  function updateStatus(code, status) {
    setSaved((current) => ({
      ...current,
      [code]: {
        ...EMPTY_STATUS,
        ...current[code],
        status: current[code]?.status === status ? "none" : status,
      },
    }));
  }

  function updateNote(code, note) {
    setSaved((current) => ({
      ...current,
      [code]: {
        ...EMPTY_STATUS,
        ...current[code],
        note,
      },
    }));
  }

  function updateBudget(code, field, value) {
  setSaved((current) => ({
    ...current,
    [code]: {
      ...EMPTY_STATUS,
      ...current[code],
      budget: {
        amount: "",
        currency: "USD",
        details: "",
        ...current[code]?.budget,
        [field]: value,
      },
    },
  }));
}

  function countryColor(feature) {
    const code = getCode(feature);

    if (selected?.code === code) return "#a78bc9";

    const status = saved[code]?.status;

    if (status === "visited") return "#e6a9bb";
    if (status === "dream") return "#9acfc2";

    return "#e8dff2";
  }

  function selectCountry(country) {
    setSelected(country);
    setGuide(null);
    setGuideError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  useEffect(() => {
    if (!selected) return;

    let alive = true;

    async function loadGuide() {
      setGuideLoading(true);
      setGuideError("");
      setGuide(null);

      const pageName = getWikipediaTitle(selected.name);

      try {
        const params = new URLSearchParams({
          action: "parse",
          page: pageName,
          prop: "sections",
          format: "json",
          origin: "*",
        });

        const response = await fetch(
          `https://en.wikipedia.org/w/api.php?${params}`
        );

        if (!response.ok) throw new Error("Could not reach the country guide.");

        const sectionData = await response.json();

        if (sectionData.error) {
          throw new Error("Country guide is not available for this country.");
        }

        const sections = (sectionData.parse?.sections || [])
          .filter((item) => Number(item.level) === 2);

        const introParams = new URLSearchParams({
          action: "query",
          prop: "extracts",
          exintro: "1",
          explaintext: "1",
          redirects: "1",
          titles: pageName,
          format: "json",
          origin: "*",
        });

        const introResponse = await fetch(
          `https://en.wikipedia.org/w/api.php?${introParams}`
        );

        const introData = await introResponse.json();
        const pages = introData.query?.pages || {};
        const intro = Object.values(pages)[0]?.extract || "";

        const results = await Promise.all(
          GUIDE_CATEGORIES.map(async (category) => {
            const matching = sections.filter((section) =>
              category.patterns.test(section.line)
            );

            const texts = await Promise.all(
              matching.slice(0, 3).map(async (section) => {
                try {
                  const sectionParams = new URLSearchParams({
                    action: "parse",
                    page: pageName,
                    section: String(section.index),
                    prop: "text",
                    format: "json",
                    origin: "*",
                  });

                  const sectionResponse = await fetch(
                    `https://en.wikipedia.org/w/api.php?${sectionParams}`
                  );

                  const sectionJson = await sectionResponse.json();
                  const html = sectionJson.parse?.text?.["*"] || "";
                  const doc = new DOMParser().parseFromString(html, "text/html");

                  doc.querySelectorAll(
                    "sup, style, script, table, .reference, .mw-editsection"
                  ).forEach((el) => el.remove());

                  return {
                    title: section.line,
                    text: (doc.body.textContent || "")
                      .replace(/\s+/g, " ")
                      .trim()
                      .slice(0, 1600),
                  };
                } catch {
                  return null;
                }
              })
            );

            return {
              ...category,
              articles: texts.filter((item) => item?.text),
            };
          })
        );

        if (!alive) return;

        setGuide({
          intro,
          categories: results,
          source: `https://en.wikipedia.org/wiki/${encodeURIComponent(
            pageName.replaceAll(" ", "_")
          )}`,
        });
      } catch (err) {
        if (alive) {
          setGuideError(err.message || "Country information is unavailable.");
        }
      } finally {
        if (alive) setGuideLoading(false);
      }
    }

    loadGuide();

    return () => {
      alive = false;
    };
  }, [selected]);

  const selectedStatus = selected
    ? saved[selected.code]?.status || "none"
    : "none";

  const selectedNote = selected
    ? saved[selected.code]?.note || ""
    : "";

    const selectedBudget = selected
  ? {
      amount: "",
      currency: "USD",
      details: "",
      ...saved[selected.code]?.budget,
    }
  : {
      amount: "",
      currency: "USD",
      details: "",
    };

  if (loading) {
    return (
      <div className="di-loading">
        <LoaderCircle className="di-spin" size={35} />
        <p>Preparing your little world...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="di-loading">
        <Globe2 size={38} />
        <h2>We couldn't open the world map.</h2>
        <p>{error}</p>
        <button onClick={() => window.location.reload()}>Try again</button>
      </div>
    );
  }

  return (
    <main className="dream-island">
      <header className="di-header">
        <div className="di-brand">
          <span className="di-brand-icon"><Globe2 size={23} /></span>
          <div>
            <span>YUME NO NIKKI</span>
            <h1>Dream Island</h1>
          </div>
        </div>

        <div className="di-header-note">
          <Sparkles size={16} />
          <span>the world is waiting for you</span>
        </div>
      </header>

      {!selected ? (
        <>
          <section className="di-welcome">
            <div className="di-welcome-copy">
              <span className="di-eyebrow">YOUR PERSONAL WORLD ATLAS</span>
              <h2>Somewhere, there is<br />a place you <em>dream of.</em></h2>
              <p>
                Mark the places you have visited and collect the countries
                you wish to explore someday.
              </p>
            </div>

            <div className="di-globe-art">
              <div className="di-globe-orbit orbit-one" />
              <div className="di-globe-orbit orbit-two" />
              <span>🌍</span>
              <i>✦</i>
            </div>
          </section>

          <section className="di-stats">
            <div className="di-stat-card">
              <span className="di-stat-icon lavender"><Globe2 /></span>
              <div><strong>{countries.length}</strong><small>Places on the map</small></div>
            </div>

            <div className="di-stat-card">
              <span className="di-stat-icon pink"><Heart /></span>
              <div><strong>{visitedCount}</strong><small>Visited countries</small></div>
            </div>

            <div className="di-stat-card">
              <span className="di-stat-icon mint"><Plane /></span>
              <div><strong>{dreamCount}</strong><small>Dream destinations</small></div>
            </div>
          </section>

          <section className="di-map-section">
            <div className="di-section-heading">
              <div>
                <span className="di-eyebrow">EXPLORE THE PLANET</span>
                <h2>Your world map</h2>
              </div>

              <div className="di-legend">
                <span><i className="visited-dot" /> Visited</span>
                <span><i className="dream-dot" /> Dream</span>
                <span><i className="empty-dot" /> Unmarked</span>
              </div>
            </div>

            <div className="di-map-card">
              <svg
                className="di-world-map"
                viewBox="0 0 1000 500"
                role="img"
                aria-label="Interactive world map"
              >
                <defs>
                  <pattern
                    id="di-map-pattern"
                    width="18"
                    height="18"
                    patternUnits="userSpaceOnUse"
                  >
                    <circle cx="2" cy="2" r="1" fill="#cfc0df" opacity=".5" />
                  </pattern>
                </defs>

                <rect width="1000" height="500" fill="url(#di-map-pattern)" />

                {features.map((feature, index) => {
                  const code = getCode(feature);
                  const country = countries.find((item) => item.code === code);

                  return (
                    <path
                      key={`${code}-${index}`}
                      d={geometryPath(feature.geometry, (lon, lat) => [
                        ((lon + 180) / 360) * 1000,
                        ((90 - lat) / 180) * 500,
                      ])}
                      fill={countryColor(feature)}
                      className="di-map-country"
                      onClick={() => country && selectCountry(country)}
                    >
                      <title>{getName(feature)}</title>
                    </path>
                  );
                })}
              </svg>

              <div className="di-map-caption">
                <MapPin size={15} />
                <span>Click any country to explore it and mark your journey</span>
              </div>
            </div>
          </section>

          <section className="di-explorer">
            <div className="di-section-heading">
              <div>
                <span className="di-eyebrow">FIND YOUR NEXT ADVENTURE</span>
                <h2>Explore countries</h2>
              </div>
              <span className="di-result-count">
                {filteredCountries.length} results
              </span>
            </div>

            <label className="di-search">
              <Search size={18} />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search for a country..."
              />
              {search && (
                <button onClick={() => setSearch("")} aria-label="Clear search">
                  <X size={16} />
                </button>
              )}
            </label>

            <div className="di-filter-tabs">
              {[
                ["all", "All countries"],
                ["visited", "♥ Visited"],
                ["dream", "✧ Dream destinations"],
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

            <div className="di-country-grid">
              {filteredCountries.map((country) => {
                const status = saved[country.code]?.status || "none";

                return (
                  <button
                    className="di-country-card"
                    key={country.code}
                    onClick={() => selectCountry(country)}
                  >
                    <span className="di-country-flag">
                      {flagEmoji(country.alpha2)}
                    </span>

                    <span className="di-country-card-text">
                      <strong>{country.name}</strong>
                      <small>{country.code}</small>
                    </span>

                    {status === "visited" && <span className="di-card-mark visited">♥</span>}
                    {status === "dream" && <span className="di-card-mark dream">✧</span>}

                    <ChevronRight size={17} className="di-card-arrow" />
                  </button>
                );
              })}

              {filteredCountries.length === 0 && (
                <div className="di-empty">
                  <span>🧭</span>
                  <p>No countries found. Try another search.</p>
                </div>
              )}
            </div>
          </section>
        </>
      ) : (
        <section className="di-detail">
          <button className="di-back-button" onClick={() => setSelected(null)}>
            <ArrowLeft size={17} /> Back to world map
          </button>

          <div className="di-country-hero">
            <div>
              <span className="di-eyebrow">YOUR COUNTRY GUIDE</span>
              <h2>{flagEmoji(selected.alpha2)} {selected.name}</h2>
              <p>A little introduction to this part of the world.</p>
            </div>

            <div className="di-hero-decoration">✧</div>
          </div>

          <div className="di-status-panel">
            <div>
              <span className="di-eyebrow">YOUR TRAVEL COLLECTION</span>
              <h3>Have you been here?</h3>
              <p>Keep track of your memories and future plans.</p>
            </div>

            <div className="di-status-buttons">
              <button
                className={selectedStatus === "visited" ? "chosen visited" : ""}
                onClick={() => updateStatus(selected.code, "visited")}
              >
                <Heart size={16} /> I've been here
              </button>

              <button
                className={selectedStatus === "dream" ? "chosen dream" : ""}
                onClick={() => updateStatus(selected.code, "dream")}
              >
                <Plane size={16} /> I want to go
              </button>
            </div>
          </div>

          <section className="di-guide">
            <div className="di-section-heading">
              <div>
                <span className="di-eyebrow">A LITTLE COUNTRY DISCOVERY</span>
                <h2>Discover {selected.name}</h2>
              </div>
              <Sparkles size={24} className="di-heading-sparkle" />
            </div>

            {guideLoading && (
              <div className="di-guide-loading">
                <LoaderCircle className="di-spin" />
                <span>Collecting stories about {selected.name}...</span>
              </div>
            )}

            {guideError && (
              <div className="di-guide-error">
                <p>{guideError}</p>
                <button onClick={() => setSelected({ ...selected })}>
                  Try again
                </button>
              </div>
            )}

            {guide && (
              <>
                <article className="di-intro-card">
                  <span>🌍 A little introduction</span>
                  <p>
                    {guide.intro ||
                      `Discover the places, food and history of ${selected.name}.`}
                  </p>
                </article>

                <div className="di-guide-grid">
                  {guide.categories.map((category) => {
                    const Icon = category.icon;

                    return (
                      <article className="di-guide-card" key={category.key}>
                        <div className="di-guide-card-heading">
                          <span className="di-guide-emoji">{category.emoji}</span>
                          <div>
                            <h3>{category.title}</h3>
                            <p>{category.subtitle}</p>
                          </div>
                          <Icon size={19} />
                        </div>

                        {category.articles.length > 0 ? (
                          category.articles.map((article, index) => (
                            <div className="di-guide-article" key={`${article.title}-${index}`}>
                              <h4>{article.title}</h4>
                              <p>{article.text}</p>
                            </div>
                          ))
                        ) : (
                          <p className="di-no-info">
                            A separate section is not available in the source article.
                          </p>
                        )}
                      </article>
                    );
                  })}
                </div>

                <p className="di-source">
                  Country information source:{" "}
                  <a href={guide.source} target="_blank" rel="noreferrer">
                    Wikipedia
                  </a>
                </p>
              </>
            )}
          </section>

          <section className="di-memory-card">
            <div>
              <span className="di-eyebrow">YOUR LITTLE TRAVEL NOTE</span>
              <h3>Leave a memory or a dream</h3>
              <p>Write what you loved or what you hope to see someday.</p>
            </div>

            <textarea
              value={selectedNote}
              onChange={(event) => updateNote(selected.code, event.target.value)}
              placeholder="One day, I hope to..."
              rows={4}
            />

            <span className="di-auto-save">
              <Sparkles size={13} /> Your note is saved automatically.
            </span>
          </section>

{/* TRAVEL BUDGET NOTE */}
<section className="di-budget-card">
  <div className="di-budget-heading">
    <div>
      <span className="di-eyebrow">PLAN YOUR LITTLE ADVENTURE</span>
      <h3>Travel Budget Note</h3>
      <p>Dream about the journey, and plan what it might cost.</p>
    </div>

    <span className="di-budget-decoration">✈</span>
  </div>

  <div className="di-budget-form">
    <label className="di-budget-field">
      <span>Estimated budget</span>

      <input
        type="number"
        min="0"
        step="0.01"
        value={selectedBudget.amount}
        onChange={(event) =>
          updateBudget(selected.code, "amount", event.target.value)
        }
        placeholder="Enter your budget"
      />
    </label>

    <label className="di-budget-field">
      <span>Currency</span>

      <select
        value={selectedBudget.currency}
        onChange={(event) =>
          updateBudget(selected.code, "currency", event.target.value)
        }
      >
        <option value="BDT">BDT — Bangladeshi Taka</option>
        <option value="USD">USD — US Dollar</option>
        <option value="EUR">EUR — Euro</option>
        <option value="GBP">GBP — British Pound</option>
        <option value="JPY">JPY — Japanese Yen</option>
        <option value="INR">INR — Indian Rupee</option>
        <option value="THB">THB — Thai Baht</option>
        <option value="MYR">MYR — Malaysian Ringgit</option>
        <option value="SGD">SGD — Singapore Dollar</option>
      </select>
    </label>
  </div>

  <label className="di-budget-field di-budget-details">
    <span>Budget breakdown & travel expenses</span>

    <textarea
      rows={5}
      value={selectedBudget.details}
      onChange={(event) =>
        updateBudget(selected.code, "details", event.target.value)
      }
      placeholder={`Flight tickets:
Hotel accommodation:
Food:
Transportation:
Shopping:
Other expenses:
`}
    />
  </label>

  {selectedBudget.amount && Number(selectedBudget.amount) > 0 && (
    <div className="di-budget-total">
      <span>✧ Your estimated travel budget</span>

      <strong>
        {selectedBudget.currency}{" "}
        {Number(selectedBudget.amount).toLocaleString()}
      </strong>
    </div>
  )}

  <span className="di-auto-save">
    <Sparkles size={13} />
    Your travel budget is saved automatically for {selected.name}.
  </span>
</section>


        </section>
      )}

      <footer className="di-footer">
        <span>✦</span>
        <p>Somewhere in the world, a new memory is waiting.</p>
        <span>✦</span>
      </footer>
    </main>
  );
}
