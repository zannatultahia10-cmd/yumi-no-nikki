
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import {
  TrainFront,
  Plus,
  X,
  CalendarDays,
  ImagePlus,
  Trash2,
  MapPin,
  Camera,
  Heart,
  Edit3,
  Cloud,
  CloudOff,
} from "lucide-react";
import { supabase } from "./supabaseClient";
import "./MyLifeTrain.css";

const STORAGE_KEY = "yume_my_life_train";
const TABLE_NAME = "yume_life_train_milestones";

function loadMilestones() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function saveLocalMilestones(items) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch (error) {
    console.error("Life Train local save error:", error);
  }
}

function createStationSign(title, number) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 160;

  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#f7ead8";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = "#b78a68";
  ctx.lineWidth = 8;
  ctx.strokeRect(5, 5, canvas.width - 10, canvas.height - 10);

  ctx.fillStyle = "#9b536d";
  ctx.font = "bold 24px Georgia";
  ctx.textAlign = "center";
  ctx.fillText(`STATION ${String(number).padStart(2, "0")}`, 256, 42);

  ctx.fillStyle = "#493640";
  ctx.font = "bold 30px Georgia";

  let label = title || "A little memory";
  if (label.length > 26) {
    label = `${label.slice(0, 24)}…`;
  }

  ctx.fillText(label, 256, 105);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createTrain() {
  const train = new THREE.Group();

  const bodyMaterial = new THREE.MeshStandardMaterial({
    color: 0x9b536d,
    roughness: 0.42,
    metalness: 0.15,
  });

  const cream = new THREE.MeshStandardMaterial({
    color: 0xf4dfc4,
    roughness: 0.55,
  });

  const dark = new THREE.MeshStandardMaterial({
    color: 0x342b35,
    roughness: 0.7,
  });

  const gold = new THREE.MeshStandardMaterial({
    color: 0xd9ae6c,
    metalness: 0.65,
    roughness: 0.3,
  });

  const glass = new THREE.MeshStandardMaterial({
    color: 0xb8d9d8,
    metalness: 0.2,
    roughness: 0.2,
  });

  const box = (w, h, d, material, x, y, z, parent = train) => {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      material
    );

    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  const cylinder = (r1, r2, h, material, x, y, z, parent = train) => {
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(r1, r2, h, 32),
      material
    );

    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  };

  // Locomotive body
  box(2.35, 0.95, 1.15, bodyMaterial, 0, 1.05, 0);
  box(1.05, 0.9, 1.08, cream, 0.48, 1.92, 0);
  box(0.68, 0.58, 0.06, glass, 0.48, 2.02, 0.56);
  box(0.68, 0.58, 0.06, glass, 0.48, 2.02, -0.56);

  // Front face and lamp
  box(0.16, 0.5, 0.82, gold, -1.2, 1.05, 0);
  cylinder(0.18, 0.18, 0.12, cream, -1.31, 1.45, 0);
  cylinder(0.08, 0.08, 0.08, gold, -1.39, 1.45, 0);

  // Boiler and chimney
  cylinder(0.42, 0.42, 1.1, bodyMaterial, -0.48, 1.45, 0);
  cylinder(0.17, 0.21, 0.42, dark, -0.48, 2.13, 0);
  cylinder(0.24, 0.24, 0.1, gold, -0.48, 2.38, 0);

  // Front bumper
  box(0.22, 0.18, 1.3, dark, -1.3, 0.55, 0);

  // Wheels
  const wheels = [];

  [-0.78, 0.15, 0.95].forEach((x) => {
    [-0.62, 0.62].forEach((z) => {
      const wheel = cylinder(0.38, 0.38, 0.16, dark, x, 0.53, z);
      wheel.rotation.x = Math.PI / 2;
      wheels.push(wheel);

      const hub = cylinder(0.13, 0.13, 0.18, gold, x, 0.53, z);
      hub.rotation.x = Math.PI / 2;
    });
  });

  // Passenger carriage
  const carriage = new THREE.Group();

  box(2.3, 1.15, 1.25, cream, 0, 1.0, 0, carriage);
  box(2.34, 0.16, 1.3, bodyMaterial, 0, 1.62, 0, carriage);

  [-0.7, 0, 0.7].forEach((x) => {
    box(0.38, 0.48, 0.05, glass, x, 1.08, 0.64, carriage);
    box(0.38, 0.48, 0.05, glass, x, 1.08, -0.64, carriage);
  });

  [-0.72, 0.72].forEach((x) => {
    [-0.66, 0.66].forEach((z) => {
      const wheel = cylinder(0.3, 0.3, 0.15, dark, x, 0.42, z, carriage);
      wheel.rotation.x = Math.PI / 2;
      wheels.push(wheel);
    });
  });

  carriage.position.x = 2.65;
  train.add(carriage);

  // Coupling
  box(0.7, 0.12, 0.16, gold, 1.45, 0.68, 0);

  train.userData.wheels = wheels;
  train.userData.carriage = carriage;

  return train;
}

function addTree(scene, x, z, scale = 1) {
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(
      0.12 * scale,
      0.2 * scale,
      1.5 * scale,
      16
    ),
    new THREE.MeshStandardMaterial({ color: 0x72513e })
  );

  trunk.position.set(x, 0.75 * scale, z);
  trunk.castShadow = true;
  scene.add(trunk);

  const leaves = new THREE.Mesh(
    new THREE.SphereGeometry(0.85 * scale, 24, 20),
    new THREE.MeshStandardMaterial({
      color: 0x789b78,
      roughness: 0.9,
    })
  );

  leaves.position.set(x, 1.85 * scale, z);
  leaves.scale.set(1, 1.15, 0.9);
  leaves.castShadow = true;
  scene.add(leaves);
}

function TrainScene({ milestones = [] }) {
  const mountRef = useRef(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const stationCount = milestones.length;
    const spacing = 6.2;
    const worldWidth = Math.max(20, (stationCount - 1) * spacing + 12);
    const halfWidth = worldWidth / 2;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xd9e7e3);
    scene.fog = new THREE.Fog(0xd9e7e3, worldWidth * 0.65, worldWidth * 1.8);

    const camera = new THREE.PerspectiveCamera(
      42,
      mount.clientWidth / mount.clientHeight,
      0.1,
      200
    );

    camera.position.set(0, Math.max(7.5, worldWidth * 0.22), Math.max(17, worldWidth * 0.72));
    camera.lookAt(0, 1.1, 1);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
    });

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    mount.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xffffff, 0x84917d, 2));

    const sun = new THREE.DirectionalLight(0xfff0d9, 2.4);
    sun.position.set(-5, 12, 8);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    scene.add(sun);

    // Ground
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(worldWidth + 12, 32),
      new THREE.MeshStandardMaterial({
        color: 0xa8bd9d,
        roughness: 1,
      })
    );

    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.08;
    ground.receiveShadow = true;
    scene.add(ground);

    // Distant rolling hills
    for (let i = 0; i < Math.max(7, stationCount + 4); i++) {
      const hill = new THREE.Mesh(
        new THREE.SphereGeometry(1, 24, 18),
        new THREE.MeshStandardMaterial({
          color: i % 2 ? 0x9eb8a0 : 0xb3c5a6,
          roughness: 1,
        })
      );

      hill.scale.set(
        4 + (i % 3),
        1.7 + (i % 2),
        2.2
      );

      hill.position.set(
        -halfWidth - 5 + i * (worldWidth / Math.max(7, stationCount + 4)),
        0.3,
        -9 - (i % 2) * 2
      );

      scene.add(hill);
    }

    // Railway sleepers
    for (let x = -halfWidth; x <= halfWidth; x += 0.8) {
      const sleeper = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.12, 2.2),
        new THREE.MeshStandardMaterial({ color: 0x705744 })
      );

      sleeper.position.set(x, 0.08, 0);
      sleeper.castShadow = true;
      scene.add(sleeper);
    }

    // Railway rails
    [-0.72, 0.72].forEach((z) => {
      const rail = new THREE.Mesh(
        new THREE.BoxGeometry(worldWidth + 1, 0.13, 0.13),
        new THREE.MeshStandardMaterial({
          color: 0x737b7b,
          metalness: 0.75,
          roughness: 0.28,
        })
      );

      rail.position.set(0, 0.18, z);
      scene.add(rail);
    });

    // Dynamic stations: one platform for every milestone
    const stationPositions = milestones.map((item, index) => ({
      x: (index - (stationCount - 1) / 2) * spacing,
      item,
      index,
    }));

    stationPositions.forEach(({ x, item, index }) => {
      const platform = new THREE.Mesh(
        new THREE.BoxGeometry(4.1, 0.32, 2.6),
        new THREE.MeshStandardMaterial({ color: 0xd7c6a9 })
      );

      platform.position.set(x, 0.2, 2.6);
      platform.castShadow = true;
      platform.receiveShadow = true;
      scene.add(platform);

      // Platform roof
      const roof = new THREE.Mesh(
        new THREE.BoxGeometry(3.4, 0.18, 1.7),
        new THREE.MeshStandardMaterial({ color: 0x9c6474 })
      );

      roof.position.set(x, 2.65, 2.8);
      roof.castShadow = true;
      scene.add(roof);

      // Platform support posts
      [-1.45, 1.45].forEach((dx) => {
        const post = new THREE.Mesh(
          new THREE.BoxGeometry(0.13, 2.35, 0.13),
          new THREE.MeshStandardMaterial({ color: 0x785b4d })
        );

        post.position.set(x + dx, 1.35, 2.8);
        scene.add(post);
      });

      // Memory name signboard
      const signTexture = createStationSign(item.title, index + 1);

      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(2.8, 0.88),
        new THREE.MeshStandardMaterial({
          map: signTexture,
          roughness: 0.8,
          side: THREE.DoubleSide,
        })
      );

      sign.position.set(x, 2.05, 1.25);
      scene.add(sign);

      addTree(scene, x - 2.7, 4.3, 0.8);
      addTree(scene, x + 2.7, 4.6, 0.72);
    });

    // Flowers along the meadow
    for (let i = 0; i < Math.max(55, stationCount * 16); i++) {
      const flower = new THREE.Mesh(
        new THREE.SphereGeometry(0.07, 8, 8),
        new THREE.MeshStandardMaterial({
          color: [0xe9a7b7, 0xf2d58a, 0xf5eee0][i % 3],
        })
      );

      flower.position.set(
        -halfWidth + Math.random() * worldWidth,
        0.12,
        4.8 + Math.random() * 4
      );

      scene.add(flower);
    }

    const train = createTrain();
    scene.add(train);

    const clock = new THREE.Clock();
    let frame;
    let running = true;

    const travelDistance = Math.max(8, halfWidth - 2);
    const travelDuration = Math.max(12, stationCount * 3.2);

    const animate = () => {
      if (!running) return;

      frame = requestAnimationFrame(animate);

      const t = clock.getElapsedTime();
      const progress = (t % travelDuration) / travelDuration;
      const easedProgress = 0.5 - Math.cos(progress * Math.PI * 2) / 2;

      train.position.set(
        -travelDistance + easedProgress * travelDistance * 2,
        0,
        0
      );

      train.userData.wheels.forEach((wheel) => {
        wheel.rotation.z = -t * 3;
      });

      train.userData.carriage.position.y = 0.02 * Math.sin(t * 3);

      renderer.render(scene, camera);
    };

    animate();

    const resize = () => {
      if (!mount.clientWidth || !mount.clientHeight) return;

      camera.aspect = mount.clientWidth / mount.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(mount.clientWidth, mount.clientHeight);
    };

    const observer = new ResizeObserver(resize);
    observer.observe(mount);

    return () => {
      running = false;
      cancelAnimationFrame(frame);
      observer.disconnect();

      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();

        if (obj.material) {
          const materials = Array.isArray(obj.material)
            ? obj.material
            : [obj.material];

          materials.forEach((material) => {
            if (material.map) material.map.dispose();
            material.dispose();
          });
        }
      });

      renderer.dispose();

      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, [milestones]);

  return <div className="life-train-scene" ref={mountRef} />;
}

export default function MyLifeTrain({ user }) {
  const [milestones, setMilestones] = useState(loadMilestones);
  const [showForm, setShowForm] = useState(false);
  const [selected, setSelected] = useState(null);

  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [story, setStory] = useState("");
  const [photo, setPhoto] = useState("");

  const [editingId, setEditingId] = useState(null);
  const [cloudReady, setCloudReady] = useState(false);
  const [cloudUserId, setCloudUserId] = useState(null);
  const [syncing, setSyncing] = useState(false);
  const [cloudError, setCloudError] = useState("");

  const savingRef = useRef(false);

  // Load cloud memories and migrate old local memories once
// Load cloud memories and migrate old local memories once
useEffect(() => {
  let active = true;

  const loadCloudMilestones = async () => {
    setCloudReady(false);
    setCloudUserId(null);
    setCloudError("");

    const {
      data: { session },
      error: sessionError,
    } = await supabase.auth.getSession();

    if (sessionError) {
      console.error("Life Train session error:", sessionError);

      if (active) {
        setCloudError("Could not verify your login session.");
        setMilestones(loadMilestones());
      }
      return;
    }

    const authUserId = session?.user?.id;

    console.log("Life Train prop user ID:", user?.id);
    console.log("Life Train authenticated session ID:", authUserId);

    if (!authUserId) {
      if (active) {
        setCloudReady(false);
        setCloudUserId(null);
        setMilestones(loadMilestones());
        setCloudError("Please sign in to enable cloud sync.");
      }
      return;
    }

    if (!active) return;

    setCloudUserId(authUserId);

    const { data, error } = await supabase
      .from(TABLE_NAME)
      .select("*")
      .eq("user_id", authUserId)
      .order("date", { ascending: true });

    if (error) {
      console.error("Life Train cloud load error:", error);

      if (active) {
        setCloudError(error.message);
        setMilestones(loadMilestones());
      }
      return;
    }

    if (!active) return;

    if (data && data.length > 0) {
      const cloudItems = data.map((item) => ({
        id: String(item.id),
        title: item.title,
        date: item.date,
        story: item.story,
        photo: item.photo || "",
        createdAt: item.created_at,
      }));

      setMilestones(cloudItems);
      saveLocalMilestones(cloudItems);
      setCloudReady(true);
      return;
    }

    // Migrate old localStorage memories to this authenticated account
    const localItems = loadMilestones();

    if (localItems.length > 0) {
      const rows = localItems.map((item) => ({
        id: String(item.id),
        user_id: authUserId,
        title: item.title,
        date: item.date,
        story: item.story,
        photo: item.photo || null,
      }));

      const { error: migrationError } = await supabase
        .from(TABLE_NAME)
        .upsert(rows, { onConflict: "user_id,id" });

      if (migrationError) {
        console.error("Life Train migration error:", migrationError);

        if (active) {
          setCloudError(migrationError.message);
        }
        return;
      }

      if (!active) return;

      const migratedItems = localItems.map((item) => ({
        ...item,
        id: String(item.id),
      }));

      setMilestones(migratedItems);
      saveLocalMilestones(migratedItems);
    } else {
      setMilestones([]);
      saveLocalMilestones([]);
    }

    if (active) {
      setCloudReady(true);
      setCloudError("");
    }
  };

  loadCloudMilestones();

  return () => {
    active = false;
  };
}, [user?.id]);

  // Keep local backup and sync changes to Supabase
// Keep local backup and sync changes to Supabase
useEffect(() => {
  saveLocalMilestones(milestones);

  if (!cloudUserId || !cloudReady || savingRef.current) return;

  let active = true;

  const syncMilestones = async () => {
    setSyncing(true);

    if (milestones.length > 0) {
      const rows = milestones.map((item) => ({
        id: String(item.id),
        user_id: cloudUserId,
        title: item.title,
        date: item.date,
        story: item.story,
        photo: item.photo || null,
        updated_at: new Date().toISOString(),
      }));

      const { error } = await supabase
        .from(TABLE_NAME)
        .upsert(rows, { onConflict: "user_id,id" });

      if (error) {
        console.error("Life Train cloud sync error:", error);

        if (active) {
          setCloudError(error.message);
        }
      } else if (active) {
        setCloudError("");
      }
    }

    if (active) setSyncing(false);
  };

  syncMilestones();

  return () => {
    active = false;
  };
}, [milestones, cloudReady, cloudUserId]);

  const resetForm = () => {
    setTitle("");
    setDate("");
    setStory("");
    setPhoto("");
    setEditingId(null);
  };

  const closeForm = () => {
    setShowForm(false);
    resetForm();
  };

  const saveMilestone = () => {
    if (!title.trim() || !date || !story.trim()) return;

    if (editingId !== null) {
      setMilestones((prev) =>
        prev
          .map((item) =>
            String(item.id) === String(editingId)
              ? {
                  ...item,
                  title: title.trim(),
                  date,
                  story: story.trim(),
                  photo,
                }
              : item
          )
          .sort((a, b) => new Date(a.date) - new Date(b.date))
      );

      setSelected((prev) =>
        prev && String(prev.id) === String(editingId)
          ? {
              ...prev,
              title: title.trim(),
              date,
              story: story.trim(),
              photo,
            }
          : prev
      );
    } else {
      const item = {
        id: String(Date.now()),
        title: title.trim(),
        date,
        story: story.trim(),
        photo,
        createdAt: new Date().toISOString(),
      };

      setMilestones((prev) =>
        [...prev, item].sort((a, b) => new Date(a.date) - new Date(b.date))
      );
    }

    closeForm();
  };

  const editMilestone = (item) => {
    setEditingId(String(item.id));
    setTitle(item.title || "");
    setDate(item.date || "");
    setStory(item.story || "");
    setPhoto(item.photo || "");
    setSelected(null);
    setShowForm(true);
  };

  const deleteMilestone = async (id) => {
if (cloudUserId && cloudReady) {
    const { error } = await supabase
        .from(TABLE_NAME)
        .delete()
        .eq("id", String(id))
.eq("user_id", cloudUserId);
      if (error) {
        console.error("Life Train delete error:", error);
        alert("Could not delete this memory from cloud. Please try again.");
        return;
      }
    }

    setMilestones((prev) =>
      prev.filter((item) => String(item.id) !== String(id))
    );

    setSelected(null);
  };

  const handlePhoto = (file) => {
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Please select an image file.");
      return;
    }

    if (file.size > 4 * 1024 * 1024) {
      alert("ছবির size 4MB-এর মধ্যে রাখো।");
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      setPhoto(reader.result);
    };

    reader.readAsDataURL(file);
  };

  const formatDate = (value) => {
    if (!value) return "";

    return new Date(value + "T00:00:00").toLocaleDateString(
      undefined,
      {
        day: "numeric",
        month: "long",
        year: "numeric",
      }
    );
  };

  return (
    <div className="life-train-page">
      <header className="life-train-heading">
        <span className="life-train-eyebrow">
          A JOURNEY THROUGH MY LIFE
        </span>

        <h1>My Life Train</h1>

        <p>
          Every little moment is a station. Every memory is part of my journey.
        </p>

        <div className="life-train-sync-status">
          {user?.id ? (
            <>
              <Cloud size={15} />
              {syncing ? "Syncing memories..." : cloudError || "Cloud sync enabled"}
            </>
          ) : (
            <>
              <CloudOff size={15} />
              Saved on this device
            </>
          )}
        </div>
      </header>

      <div className="life-train-scene-wrap">
        <TrainScene milestones={milestones} />

        <div className="life-train-scene-caption">
          <span>YOUR MEMORY EXPRESS</span>
          <span>
            {milestones.length} STATION{milestones.length === 1 ? "" : "S"}
          </span>
        </div>
      </div>

      <section className="life-train-timeline">
        <div className="life-train-section-title">
          <div>
            <span className="life-train-eyebrow">
              THE STOPS ALONG THE WAY
            </span>

            <h2>My Life Stations</h2>
          </div>

          <button
            className="life-train-add-btn"
            onClick={() => {
              resetForm();
              setShowForm(true);
            }}
          >
            <Plus size={17} /> Add a memory
          </button>
        </div>

        {milestones.length === 0 ? (
          <div className="life-train-empty">
            <div className="life-train-empty-icon">
              <TrainFront size={32} />
            </div>

            <h3>Your journey is waiting to begin</h3>

            <p>
              Add your first life milestone and give your train a new station.
            </p>

            <button
              className="life-train-add-btn"
              onClick={() => {
                resetForm();
                setShowForm(true);
              }}
            >
              <Plus size={17} /> Create first station
            </button>
          </div>
        ) : (
          <div className="life-train-stations">
            {milestones.map((item, index) => (
              <button
                className="life-train-station-card"
                key={item.id}
                onClick={() => setSelected(item)}
              >
                <div className="life-train-station-number">
                  <MapPin size={16} />
                  <span>
                    STATION {String(index + 1).padStart(2, "0")}
                  </span>
                </div>

                {item.photo ? (
                  <img src={item.photo} alt={item.title} />
                ) : (
                  <div className="life-train-station-placeholder">
                    <Camera size={28} />
                  </div>
                )}

                <h3>{item.title}</h3>

                <span className="life-train-station-date">
                  <CalendarDays size={14} />
                  {formatDate(item.date)}
                </span>

                <span className="life-train-view">
                  View memory →
                </span>
              </button>
            ))}
          </div>
        )}
      </section>

      {showForm && (
        <div
          className="life-train-modal-backdrop"
          onClick={closeForm}
        >
          <div
            className="life-train-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="life-train-close"
              onClick={closeForm}
              aria-label="Close"
            >
              <X size={20} />
            </button>

            <span className="life-train-eyebrow">
              {editingId ? "UPDATE YOUR JOURNEY" : "A NEW STOP ON YOUR JOURNEY"}
            </span>

            <h2>
              {editingId ? "Edit Life Station" : "Create a Life Station"}
            </h2>

            <label>Station name</label>

            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. My first day at university"
            />

            <label>When did it happen?</label>

            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />

            <label>Your memory</label>

            <textarea
              value={story}
              onChange={(e) => setStory(e.target.value)}
              placeholder="Write about this special moment..."
              rows={5}
            />

            <label className="life-train-photo-label">
              <ImagePlus size={18} />
              {photo ? "Change photo" : "Add a photo (optional)"}

              <input
                type="file"
                accept="image/*"
                onChange={(e) => handlePhoto(e.target.files?.[0])}
                hidden
              />
            </label>

            {photo && (
              <img
                className="life-train-photo-preview"
                src={photo}
                alt="Memory preview"
              />
            )}

            <button
              className="life-train-save-btn"
              onClick={saveMilestone}
              disabled={!title.trim() || !date || !story.trim()}
            >
              {editingId ? "Update this station" : "Save this station"}
            </button>
          </div>
        </div>
      )}

      {selected && (
        <div
          className="life-train-modal-backdrop"
          onClick={() => setSelected(null)}
        >
          <article
            className="life-train-memory-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="life-train-close"
              onClick={() => setSelected(null)}
              aria-label="Close"
            >
              <X size={20} />
            </button>

            {selected.photo && (
              <img src={selected.photo} alt={selected.title} />
            )}

            <span className="life-train-eyebrow">
              A MOMENT TO REMEMBER
            </span>

            <h2>{selected.title}</h2>

            <span className="life-train-station-date">
              <CalendarDays size={14} />
              {formatDate(selected.date)}
            </span>

            <p>{selected.story}</p>

            <div className="life-train-memory-actions">
              <span>
                <Heart size={15} /> Saved in your journey
              </span>

              <button onClick={() => editMilestone(selected)}>
                <Edit3 size={15} /> Edit memory
              </button>

              <button onClick={() => deleteMilestone(selected.id)}>
                <Trash2 size={15} /> Delete station
              </button>
            </div>
          </article>
        </div>
      )}
    </div>
  );
}
