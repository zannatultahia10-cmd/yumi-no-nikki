
import { useEffect, useRef } from "react";
import * as THREE from "three";

export default function Duckling3D({ action = "idle" }) {
  const mountRef = useRef(null);
  const actionRef = useRef(action);

  useEffect(() => {
    actionRef.current = action;
  }, [action]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
camera.position.set(0, 2.5, 6.2);
camera.lookAt(0, 1.15, 0);

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
    });

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;

    container.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 1.8));

    const sun = new THREE.DirectionalLight(0xffffff, 2.5);
    sun.position.set(-3, 6, 5);
    sun.castShadow = true;
    scene.add(sun);

    const fill = new THREE.PointLight(0xffdca0, 10, 12);
    fill.position.set(3, 3, 3);
    scene.add(fill);

    const duck = new THREE.Group();
    scene.add(duck);
duck.scale.setScalar(0.85);


    const yellow = new THREE.MeshStandardMaterial({
      color: 0xffdc55,
      roughness: 0.82,
    });

    const lightYellow = new THREE.MeshStandardMaterial({
      color: 0xffe986,
      roughness: 0.85,
    });

    const orange = new THREE.MeshStandardMaterial({
      color: 0xff8c35,
      roughness: 0.65,
    });

    const white = new THREE.MeshStandardMaterial({ color: 0xffffff });
    const black = new THREE.MeshStandardMaterial({ color: 0x241d19 });
    const pink = new THREE.MeshStandardMaterial({ color: 0xffa5b5 });

    function sphere(parent, material, position, scale) {
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(1, 36, 28),
        material
      );
      mesh.position.set(...position);
      mesh.scale.set(...scale);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    }

    // Duck body and head
    sphere(duck, yellow, [0, 0.85, 0], [0.85, 0.9, 0.68]);

    const head = sphere(
      duck,
      lightYellow,
      [0, 1.85, 0.05],
      [0.72, 0.72, 0.67]
    );

    // Eyes
    sphere(duck, white, [-0.27, 1.94, 0.62], [0.16, 0.19, 0.07]);
    sphere(duck, white, [0.27, 1.94, 0.62], [0.16, 0.19, 0.07]);

    sphere(duck, black, [-0.25, 1.93, 0.685], [0.09, 0.12, 0.045]);
    sphere(duck, black, [0.29, 1.93, 0.685], [0.09, 0.12, 0.045]);

    const shine = new THREE.MeshBasicMaterial({ color: 0xffffff });
    sphere(duck, shine, [-0.28, 1.99, 0.73], [0.035, 0.04, 0.018]);
    sphere(duck, shine, [0.26, 1.99, 0.73], [0.035, 0.04, 0.018]);

    // Beak
    const beak = sphere(
      duck,
      orange,
      [0, 1.65, 0.72],
      [0.28, 0.14, 0.28]
    );

    // Cheeks
    sphere(duck, pink, [-0.48, 1.72, 0.51], [0.12, 0.07, 0.035]);
    sphere(duck, pink, [0.48, 1.72, 0.51], [0.12, 0.07, 0.035]);

    // Wings
    const leftWing = new THREE.Group();
    leftWing.position.set(-0.72, 1.05, 0);
    duck.add(leftWing);
    sphere(leftWing, lightYellow, [-0.08, 0, 0.02], [0.27, 0.42, 0.22]);

    const rightWing = new THREE.Group();
    rightWing.position.set(0.72, 1.05, 0);
    duck.add(rightWing);
    sphere(rightWing, lightYellow, [0.08, 0, 0.02], [0.27, 0.42, 0.22]);

    // Tail
    sphere(duck, yellow, [0, 1.12, -0.63], [0.25, 0.28, 0.28]);

    // Feet
    const feet = [];
    [-0.36, 0.36].forEach((x) => {
      const foot = new THREE.Group();
      foot.position.set(x, 0.13, 0.12);
      duck.add(foot);
      sphere(foot, orange, [0, 0, 0], [0.17, 0.09, 0.3]);
      feet.push(foot);
    });

    // Pond surface
    const waterMaterial = new THREE.MeshStandardMaterial({
      color: 0x9edbd7,
      roughness: 0.22,
      metalness: 0.08,
      transparent: true,
      opacity: 0.8,
    });

    const water = new THREE.Mesh(
      new THREE.CircleGeometry(2.8, 64),
      waterMaterial
    );
    water.rotation.x = -Math.PI / 2;
    water.position.y = -0.02;
    water.scale.set(1.25, 0.55, 1);
    scene.add(water);

    // Lily pads
    const lilyMaterial = new THREE.MeshStandardMaterial({
      color: 0x79b99a,
      roughness: 0.8,
      side: THREE.DoubleSide,
    });

    const lilyPositions = [
      [-1.9, 0, -0.5],
      [1.9, 0, -0.8],
      [-1.5, 0, 1.0],
      [1.5, 0, 1.1],
    ];

    const lilies = [];

    lilyPositions.forEach(([x, y, z], i) => {
      const lily = new THREE.Group();
      lily.position.set(x, 0.02, z);
      lily.rotation.y = i * 1.4;
      scene.add(lily);

      const pad = new THREE.Mesh(
        new THREE.CircleGeometry(0.48, 48, 0.25, Math.PI * 1.65),
        lilyMaterial
      );
      pad.rotation.x = -Math.PI / 2;
      pad.rotation.z = -0.3;
      lily.add(pad);

      // Pink water lily flower
      if (i === 0 || i === 3) {
        const flower = new THREE.Group();
        flower.position.set(0.1, 0.06, 0.05);
        lily.add(flower);

        for (let j = 0; j < 6; j++) {
          const petal = sphere(
            flower,
            pink,
            [Math.cos(j * Math.PI / 3) * 0.13, 0.04, Math.sin(j * Math.PI / 3) * 0.13],
            [0.1, 0.045, 0.19]
          );
          petal.rotation.y = j * Math.PI / 3;
        }
      }

      lilies.push(lily);
    });

    // Small pond plants
    const plantMaterial = new THREE.MeshStandardMaterial({
      color: 0x679e78,
      roughness: 0.8,
    });

    const plants = [];
    [-2.3, 2.3].forEach((x) => {
      for (let i = 0; i < 3; i++) {
        const plant = sphere(
          scene,
          plantMaterial,
          [x + (i - 1) * 0.15, 0.2, 0.5 + i * 0.25],
          [0.09, 0.42, 0.08]
        );
        plant.rotation.z = (i - 1) * 0.3;
        plants.push(plant);
      }
    });

    // Water ripple rings
    const rippleMaterial = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.32,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    const ripples = [];

    for (let i = 0; i < 3; i++) {
      const ripple = new THREE.Mesh(
        new THREE.RingGeometry(0.12, 0.15, 48),
        rippleMaterial.clone()
      );
      ripple.rotation.x = -Math.PI / 2;
      ripple.position.set(0, 0.035 + i * 0.002, 0.4);
      scene.add(ripple);
      ripples.push(ripple);
    }

    // Floating bubbles
    const bubbleMaterial = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.48,
    });

    const bubbles = [];

    for (let i = 0; i < 7; i++) {
      const bubble = new THREE.Mesh(
        new THREE.SphereGeometry(0.045 + (i % 3) * 0.018, 16, 16),
        bubbleMaterial.clone()
      );

      bubble.position.set(
        Math.sin(i * 2.2) * 2.4,
        0.3 + (i % 3) * 0.2,
        Math.cos(i * 1.8) * 1.5
      );

      scene.add(bubble);
      bubbles.push(bubble);
    }

    // Splash particles
    const splashMaterial = new THREE.MeshBasicMaterial({
      color: 0xc5f4f0,
      transparent: true,
      opacity: 0.8,
    });

    const splashes = [];

    for (let i = 0; i < 12; i++) {
      const splash = new THREE.Mesh(
        new THREE.SphereGeometry(0.045, 12, 12),
        splashMaterial.clone()
      );
      splash.visible = false;
      scene.add(splash);
      splashes.push(splash);
    }

    // Water shadow
    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.9, 48),
      new THREE.MeshBasicMaterial({
        color: 0x5a9f9c,
        transparent: true,
        opacity: 0.18,
        depthWrite: false,
      })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.045;
    shadow.scale.set(1.2, 0.65, 1);
    scene.add(shadow);

    const clock = new THREE.Clock();
    let frame;
    let splashStart = -10;

    function animate() {
      frame = requestAnimationFrame(animate);

      const t = clock.getElapsedTime();
      const currentAction = actionRef.current;

      duck.position.y = 0.04 + Math.sin(t * 2.2) * 0.045;
      duck.rotation.z = Math.sin(t * 1.2) * 0.025;

      leftWing.rotation.z = Math.sin(t * 2) * 0.08;
      rightWing.rotation.z = -Math.sin(t * 2) * 0.08;

      // Blink
      const blink = Math.pow(Math.max(0, Math.cos(t * 1.8)), 45);
      head.scale.y = 0.72 * (1 - blink * 0.12);

      // Actions
      if (currentAction === "play") {
        duck.position.y += Math.abs(Math.sin(t * 7)) * 0.35;
        duck.rotation.z = Math.sin(t * 7) * 0.12;
        leftWing.rotation.z = Math.sin(t * 10) * 0.65;
        rightWing.rotation.z = -Math.sin(t * 10) * 0.65;
        feet.forEach((foot, i) => {
          foot.rotation.x = Math.sin(t * 9 + i * Math.PI) * 0.35;
        });

        if (t - splashStart > 0.65) {
          splashStart = t;
          splashes.forEach((splash, i) => {
            const angle = (i / splashes.length) * Math.PI * 2;
            splash.position.set(
              Math.cos(angle) * 0.7,
              0.1,
              Math.sin(angle) * 0.55
            );
            splash.userData.start = t;
            splash.visible = true;
          });
        }
      } else if (currentAction === "cuddle") {
        duck.rotation.z = Math.sin(t * 5) * 0.16;
        duck.position.y += Math.abs(Math.sin(t * 5)) * 0.13;
        leftWing.rotation.z = 0.45;
        rightWing.rotation.z = -0.45;
      } else if (currentAction === "feed") {
        duck.rotation.x = Math.sin(t * 5) * 0.13;
        head.position.y = 1.85 - Math.abs(Math.sin(t * 5)) * 0.16;
      } else {
        head.position.y = 1.85;
        feet.forEach((foot) => {
          foot.rotation.x = 0;
        });
      }

      // Splash particle motion
      splashes.forEach((splash) => {
        if (!splash.visible) return;
        const age = t - splash.userData.start;
        if (age > 0.55) {
          splash.visible = false;
          return;
        }
        splash.position.y = 0.1 + age * 1.4;
        splash.scale.setScalar(1 - age);
      });

      // Ripple animation
      ripples.forEach((ripple, i) => {
        const phase = (t * 0.5 + i / 3) % 1;
        ripple.scale.setScalar(0.6 + phase * 3);
        ripple.material.opacity = (1 - phase) * 0.32;
      });

      // Bubbles floating
      bubbles.forEach((bubble, i) => {
        bubble.position.y =
          0.3 + (i % 3) * 0.2 + Math.sin(t * 1.4 + i) * 0.1;
        bubble.position.x += Math.sin(t + i) * 0.0008;
      });

      // Lily pad movement
      lilies.forEach((lily, i) => {
        lily.rotation.z = Math.sin(t * 0.7 + i) * 0.035;
        lily.position.y = 0.02 + Math.sin(t + i) * 0.018;
      });

      plants.forEach((plant, i) => {
        plant.rotation.z = (i % 3 - 1) * 0.3 + Math.sin(t + i) * 0.04;
      });

      shadow.scale.x = 1.2 + duck.position.y * 0.15;

      renderer.render(scene, camera);
    }

    animate();

    const resizeObserver = new ResizeObserver(() => {
      const width = container.clientWidth;
      const height = container.clientHeight;
      if (!width || !height) return;

      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    });

    resizeObserver.observe(container);

    return () => {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();

      scene.traverse((object) => {
        if (object.geometry) object.geometry.dispose();

        if (object.material) {
          const materials = Array.isArray(object.material)
            ? object.material
            : [object.material];

          materials.forEach((material) => material.dispose());
        }
      });

      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return (
    <div
      ref={mountRef}
      className="mochi-duckling-3d"
      style={{
        width: "100%",
        height: "320px",
        overflow: "hidden",
        cursor: "pointer",
      }}
    />
  );
}
