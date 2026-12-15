
import { useEffect, useRef, useState } from "react";
import {
  Sparkles, Plus, Heart, Trash2, Gift,
  Shuffle, CheckCircle2, Star, X, Flower2
} from "lucide-react";
import "./WishJar.css";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

const STORAGE_KEY = "yume_wish_jar";

export default function WishJar() {
  const [wishes, setWishes] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });

  const [wishText, setWishText] = useState("");
  const [category, setCategory] = useState("Little Dreams");
  const [pickedWish, setPickedWish] = useState(null);
  const [flyingWish, setFlyingWish] = useState(null);
  const [jarSparkle, setJarSparkle] = useState(false);
  const [celebrationWish, setCelebrationWish] = useState(null);

  const timerRef = useRef(null);
  const celebrationTimerRef = useRef(null);
  const jarMountRef = useRef(null);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(wishes));
  }, [wishes]);

  useEffect(() => {
    return () => {
      clearTimeout(timerRef.current);
      clearTimeout(celebrationTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const mount = jarMountRef.current;
    if (!mount) return;

    let active = true;
    let animationFrame;
    let jarModel = null;

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(
      35,
      mount.clientWidth / mount.clientHeight,
      0.1,
      100
    );
    camera.position.set(0, 2.3, 8);
    camera.lookAt(0, 2, 0);

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
    });

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;

    mount.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 2));

    const blueLight = new THREE.PointLight(0x65aaff, 18, 12);
    blueLight.position.set(-3, 2.5, 3);
    scene.add(blueLight);

    const pinkLight = new THREE.PointLight(0xff72cf, 16, 12);
    pinkLight.position.set(3, 2, 2);
    scene.add(pinkLight);

    const frontLight = new THREE.PointLight(0xffffff, 8, 10);
    frontLight.position.set(0, 3, 5);
    scene.add(frontLight);

    const loader = new GLTFLoader();

    loader.load(
      "/models/jar-of-fairy-lights.glb",
      (gltf) => {
        if (!active) return;

        jarModel = gltf.scene;

        const box = new THREE.Box3().setFromObject(jarModel);
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());

        const scale = 4.2 / size.y;
        jarModel.scale.setScalar(scale);

        jarModel.position.set(
          -center.x * scale,
          -box.min.y * scale,
          -center.z * scale
        );

        scene.add(jarModel);

        const jarWidth = Math.max(size.x, size.z) * scale;
        const jarRadius = jarWidth * 0.48;

        loader.load(
          "/models/warm-fairy-light.glb",
          (lightGltf) => {
            if (!active) return;

            const originalLight = lightGltf.scene;
            const lightBox = new THREE.Box3().setFromObject(originalLight);
            const lightSize = lightBox.getSize(new THREE.Vector3());
            const maxDimension = Math.max(
              lightSize.x,
              lightSize.y,
              lightSize.z
            );

            const lightScale = 0.28 / maxDimension;

            for (let i = 0; i < 16; i++) {
              const light = originalLight.clone(true);
              const angle = (i / 16) * Math.PI * 2;

              light.scale.setScalar(lightScale);

              light.position.set(
                Math.cos(angle) * jarRadius,
                0.45 + (i % 4) * 0.85,
                Math.sin(angle) * jarRadius
              );

              light.rotation.y = -angle;
              scene.add(light);
            }
          }
        );
      }
    );

    const resizeObserver = new ResizeObserver(() => {
      if (!active) return;

      const width = mount.clientWidth;
      const height = mount.clientHeight;

      if (!width || !height) return;

      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    });

    resizeObserver.observe(mount);

    const animate = () => {
      if (!active) return;

      animationFrame = requestAnimationFrame(animate);

      if (jarModel) {
        jarModel.rotation.y = Math.sin(Date.now() * 0.00035) * 0.06;
      }

      blueLight.intensity = 16 + Math.sin(Date.now() * 0.0015) * 4;
      pinkLight.intensity = 15 + Math.cos(Date.now() * 0.0012) * 4;

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      active = false;
      cancelAnimationFrame(animationFrame);
      resizeObserver.disconnect();

      if (mount.contains(renderer.domElement)) {
        mount.removeChild(renderer.domElement);
      }

      renderer.dispose();
    };
  }, []);

  const addWish = (e) => {
    e.preventDefault();
    if (!wishText.trim() || flyingWish) return;

    const newWish = {
      id: Date.now(),
      text: wishText.trim(),
      category,
      fulfilled: false,
      date: new Date().toLocaleDateString(),
    };

    setWishes((current) => [newWish, ...current]);
    setFlyingWish(newWish);
    setWishText("");
    setJarSparkle(true);

    timerRef.current = setTimeout(() => {
      setFlyingWish(null);
      setJarSparkle(false);
    }, 1900);
  };

  const pickRandomWish = () => {
    const pending = wishes.filter((wish) => !wish.fulfilled);

    if (!pending.length) {
      setPickedWish(null);
      return;
    }

    setPickedWish(
      pending[Math.floor(Math.random() * pending.length)]
    );
  };

  const toggleFulfilled = (id) => {
    const targetWish = wishes.find((wish) => wish.id === id);

    if (!targetWish) return;

    if (!targetWish.fulfilled) {
      const completedWish = {
        ...targetWish,
        fulfilled: true,
        fulfilledDate: new Date().toLocaleDateString(),
      };

      setWishes((current) =>
        current.map((wish) =>
          wish.id === id ? completedWish : wish
        )
      );

      setCelebrationWish(completedWish);
      setJarSparkle(true);

      clearTimeout(celebrationTimerRef.current);

      celebrationTimerRef.current = setTimeout(() => {
        setCelebrationWish(null);
        setJarSparkle(false);
      }, 4200);
    } else {
      setWishes((current) =>
        current.map((wish) =>
          wish.id === id
            ? {
                ...wish,
                fulfilled: false,
                fulfilledDate: null,
              }
            : wish
        )
      );
    }

    setPickedWish(null);
  };

  const deleteWish = (id) => {
    setWishes((current) =>
      current.filter((wish) => wish.id !== id)
    );

    setPickedWish(null);
  };

  const fulfilledWishes = wishes.filter((wish) => wish.fulfilled);
  const pendingWishes = wishes.filter((wish) => !wish.fulfilled);

  const fulfilledCount = fulfilledWishes.length;
  const pendingCount = pendingWishes.length;

  return (
    <section className="wish-jar-page">
      <header className="wish-jar-heading">
        <span className="wish-jar-eyebrow">
          <Sparkles size={14} /> A LITTLE JAR FULL OF DREAMS
        </span>
        <h2>My Wish Jar</h2>
        <p>Every little wish deserves a place in the universe ♡</p>
      </header>

      <div className="wish-jar-stats">
        <div>
          <Star size={17} />
          <strong>{wishes.length}</strong>
          <span>Total wishes</span>
        </div>
        <div>
          <Heart size={17} />
          <strong>{pendingCount}</strong>
          <span>Still dreaming</span>
        </div>
        <div>
          <CheckCircle2 size={17} />
          <strong>{fulfilledCount}</strong>
          <span>Dreams come true</span>
        </div>
      </div>

      <div className="wish-jar-main">
        <div className="wish-jar-visual">
          <div className="wish-jar-glitter glitter-one">✦</div>
          <div className="wish-jar-glitter glitter-two">✧</div>
          <div className="wish-jar-glitter glitter-three">✦</div>
          <div className="wish-jar-glitter glitter-four">♡</div>

          <div
            ref={jarMountRef}
            className={`wish-glass-jar wish-jar-3d ${
              jarSparkle ? "jar-sparkling" : ""
            }`}
          />

          {flyingWish && (
            <div className="wish-flight-path" key={flyingWish.id}>
              <div className="flying-paper-plane">
                <span>♡</span>
                <div className="plane-fold" />
              </div>
              <div className="flight-sparkle">✧</div>
            </div>
          )}

          <p className="wish-jar-caption">
            Tie a wish, let it sparkle ✨
          </p>

          <button className="wish-random-button" onClick={pickRandomWish}>
            <Shuffle size={16} /> Pick a random wish
          </button>
        </div>

        <div className="wish-jar-form-area">
          <div className="wish-jar-card">
            <h3><Gift size={19} /> Write your little wish</h3>
            <p>Your wish will become a tiny paper plane ♡</p>

            <form onSubmit={addWish}>
              <textarea
                value={wishText}
                onChange={(e) => setWishText(e.target.value)}
                placeholder="I wish to..."
                rows={4}
                maxLength={250}
              />

              <label>Wish category</label>

              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option>Little Dreams</option>
                <option>Travel & Adventure</option>
                <option>Love & Friendship</option>
                <option>Study & Career</option>
                <option>Personal Growth</option>
                <option>Happy Moments</option>
              </select>

              <button
                type="submit"
                disabled={!wishText.trim() || !!flyingWish}
              >
                <Plus size={17} /> Send wish to the jar ♡
              </button>
            </form>
          </div>

          <div className="wish-jar-note">
            <span>♡</span>
            <p>
              “Somewhere, something wonderful is waiting to happen.”
            </p>
          </div>
        </div>
      </div>

      {pickedWish && (
        <div className="wish-picked-overlay">
          <div className="wish-picked-card">
            <button
              className="wish-picked-close"
              onClick={() => setPickedWish(null)}
            >
              <X size={18} />
            </button>

            <Sparkles size={28} />
            <span>A LITTLE WISH FROM YOUR JAR</span>
            <h3>{pickedWish.text}</h3>
            <p>{pickedWish.category}</p>

            <button onClick={() => toggleFulfilled(pickedWish.id)}>
              <CheckCircle2 size={16} /> Mark as fulfilled
            </button>
          </div>
        </div>
      )}

      {celebrationWish && (
        <div className="wish-celebration-overlay">
          <div className="wish-celebration-confetti" aria-hidden="true">
            {Array.from({ length: 24 }, (_, index) => (
              <span
                key={index}
                style={{ "--confetti-index": index }}
              >
                {["✦", "♡", "✧", "🌸", "✨"][index % 5]}
              </span>
            ))}
          </div>

          <div className="wish-celebration-card">
            <button
              className="wish-celebration-close"
              onClick={() => {
                clearTimeout(celebrationTimerRef.current);
                setCelebrationWish(null);
                setJarSparkle(false);
              }}
              aria-label="Close celebration"
            >
              <X size={19} />
            </button>

            <div className="wish-celebration-icon">
              <Gift size={38} />
              <Sparkles size={20} />
            </div>

            <span className="wish-celebration-eyebrow">
              A DREAM CAME TRUE
            </span>

            <h3>Your wish bloomed! ♡</h3>
            <p className="wish-celebration-message">
              One little dream has become a beautiful memory.
            </p>

            <div className="wish-celebration-memory">
              <Flower2 size={19} />
              <p>{celebrationWish.text}</p>
            </div>

            <p className="wish-celebration-footer">
              Keep believing in your little dreams ✨
            </p>
          </div>
        </div>
      )}

      <div className="wish-list-section">
        <div className="wish-list-heading">
          <div>
            <span>YOUR COLLECTION</span>
            <h3>Little wishes, big dreams ♡</h3>
          </div>
          <span>{wishes.length} wishes</span>
        </div>

        {wishes.length === 0 ? (
          <div className="wish-list-empty">
            <Heart size={30} />
            <strong>Your jar is waiting!</strong>
            <p>Add your very first wish above ♡</p>
          </div>
        ) : (
          <div className="wish-list-grid">
            {wishes.map((wish) => (
              <article
                key={wish.id}
                className={`wish-card ${
                  wish.fulfilled ? "wish-card-done" : ""
                }`}
              >
                <div className="wish-card-top">
                  <span>{wish.fulfilled ? "🌸" : "💌"}</span>
                  <button
                    onClick={() => deleteWish(wish.id)}
                    title="Delete wish"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>

                <p>{wish.text}</p>
                <span className="wish-card-category">
                  {wish.category}
                </span>
                <small>{wish.date}</small>

                <button
                  className="wish-card-complete"
                  onClick={() => toggleFulfilled(wish.id)}
                >
                  <CheckCircle2 size={14} />
                  {wish.fulfilled
                    ? "Dream fulfilled ♡"
                    : "Mark as fulfilled"}
                </button>
              </article>
            ))}
          </div>
        )}
      </div>

      <section className="fulfilled-memory-section">
        <div className="fulfilled-memory-heading">
          <div>
            <span><Sparkles size={14} /> YOUR LITTLE MIRACLES</span>
            <h3>Fulfilled Wishes Memory Collection ♡</h3>
            <p>Every fulfilled wish is a memory worth keeping.</p>
          </div>

          <div className="fulfilled-memory-count">
            <Flower2 size={17} />
            {fulfilledCount} memories
          </div>
        </div>

        {fulfilledWishes.length === 0 ? (
          <div className="fulfilled-memory-empty">
            <div className="fulfilled-empty-icon">🌷</div>
            <strong>Your memory collection is waiting to bloom</strong>
            <p>
              When a wish comes true, it will be saved here as a
              little memory.
            </p>
          </div>
        ) : (
          <div className="fulfilled-memory-grid">
            {fulfilledWishes.map((wish) => (
              <article
                className="fulfilled-memory-card"
                key={wish.id}
              >
                <div className="fulfilled-memory-card-top">
                  <span>🌸</span>
                  <span className="fulfilled-memory-label">
                    <CheckCircle2 size={13} /> Fulfilled
                  </span>
                </div>

                <p className="fulfilled-memory-text">
                  {wish.text}
                </p>

                <span className="fulfilled-memory-category">
                  {wish.category}
                </span>

                <div className="fulfilled-memory-dates">
                  <span>Wish saved: {wish.date}</span>
                  <span>
                    Came true: {wish.fulfilledDate || "Previously fulfilled"}
                  </span>
                </div>

                <button
                  className="fulfilled-memory-undo"
                  onClick={() => toggleFulfilled(wish.id)}
                >
                  <Heart size={14} /> Move back to wishes
                </button>
              </article>
            ))}
          </div>
        )}
      </section>
    </section>
  );
}
