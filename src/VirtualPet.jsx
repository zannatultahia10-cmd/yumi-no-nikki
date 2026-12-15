
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Heart, Apple, Gamepad2, HandHeart, Sparkles } from "lucide-react";
import Duckling3D from "./Duckling3D";

const DEFAULT_PET = {
  happiness: 75,
  hunger: 25,
  energy: 80,
  petName: "Mochi",
};

export default function VirtualPet() {
  const [pet, setPet] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("yume_virtual_pet"));
      return saved ? { ...DEFAULT_PET, ...saved } : DEFAULT_PET;
    } catch {
      return DEFAULT_PET;
    }
  });

  const [message, setMessage] = useState("Hello! I'm waiting for you ♡");
  const [reaction, setReaction] = useState("");
  const [actionCount, setActionCount] = useState(0);
  const [duckAction, setDuckAction] = useState("idle");

  useEffect(() => {
    localStorage.setItem("yume_virtual_pet", JSON.stringify(pet));
  }, [pet]);

  const updatePet = (changes, text, emoji, animation) => {
    setPet((current) => ({
      ...current,
      ...changes,
    }));

    setMessage(text);
    setReaction(emoji);
    setDuckAction(animation);
    setActionCount((count) => count + 1);

    window.setTimeout(() => {
      setReaction("");
      setDuckAction("idle");
    }, 1300);
  };

  const petBunny = () => {
    updatePet(
      { happiness: Math.min(100, pet.happiness + 8) },
      "Hehe! I love your gentle hugs!",
      "♡",
      "cuddle"
    );
  };

  const feedBunny = () => {
    if (pet.hunger <= 0) {
      setMessage("My tummy is already full! Thank you ♡");
      return;
    }

    updatePet(
      {
        hunger: Math.max(0, pet.hunger - 25),
        happiness: Math.min(100, pet.happiness + 5),
      },
      "Yummy! Thank you for my little treat!",
      "🍓",
      "feed"
    );
  };

  const playWithBunny = () => {
    if (pet.energy < 15) {
      setMessage("I'm a little sleepy. Let me rest first!");
      return;
    }

    updatePet(
      {
        happiness: Math.min(100, pet.happiness + 12),
        energy: Math.max(0, pet.energy - 15),
      },
      "Wheee! That was so much fun!",
      "✨",
      "play"
    );
  };

  const happinessText =
    pet.happiness >= 80
      ? "Super happy"
      : pet.happiness >= 50
        ? "Feeling lovely"
        : pet.happiness >= 25
          ? "A little lonely"
          : "Needs some love";

  return (
    <section className="virtual-pet-section">
      <div className="virtual-pet-heading">
        <div>
          <span className="pet-eyebrow">
            <Sparkles size={13} /> YOUR LITTLE COMPANION
          </span>
          <h2>Little moments with Mochi</h2>
          <p>A tiny friend who makes your days a little sweeter.</p>
        </div>
        <span className="pet-heading-heart">♡</span>
      </div>

      <div className="virtual-pet-card">
        <div className="pet-decoration pet-decoration-one">✿</div>
        <div className="pet-decoration pet-decoration-two">✧</div>

        <div className="pet-character-area">
          <AnimatePresence mode="wait">
            {reaction && (
              <motion.div
                key={reaction}
                className="pet-reaction"
                initial={{ opacity: 0, y: 8, scale: 0.6 }}
                animate={{ opacity: 1, y: -18, scale: 1 }}
                exit={{ opacity: 0, y: -28 }}
              >
                {reaction}
              </motion.div>
            )}
          </AnimatePresence>

          <motion.div
            className="pet-duckling-wrapper"
            onClick={petBunny}
            role="button"
            tabIndex={0}
            aria-label="Give Mochi a cuddle"
            whileTap={{ scale: 0.94 }}
          >
            <Duckling3D action={duckAction} />
          </motion.div>

          <span className="pet-name">{pet.petName}</span>
          <span className="pet-mood">{happinessText} ♡</span>
        </div>

        <div className="pet-info-area">
          <div className="pet-message">
            <span>“</span>
            {message}
            <span>”</span>
          </div>

          <div className="pet-stats">
            <div className="pet-stat">
              <div>
                <span><Heart size={13} /> Happiness</span>
                <strong>{pet.happiness}%</strong>
              </div>
              <div className="pet-meter">
                <i style={{ width: `${pet.happiness}%` }} />
              </div>
            </div>

            <div className="pet-stat">
              <div>
                <span><Apple size={13} /> Full tummy</span>
                <strong>{100 - pet.hunger}%</strong>
              </div>
              <div className="pet-meter food-meter">
                <i style={{ width: `${100 - pet.hunger}%` }} />
              </div>
            </div>

            <div className="pet-stat">
              <div>
                <span>☾ Energy</span>
                <strong>{pet.energy}%</strong>
              </div>
              <div className="pet-meter energy-meter">
                <i style={{ width: `${pet.energy}%` }} />
              </div>
            </div>
          </div>

          <div className="pet-actions">
            <button type="button" onClick={petBunny}>
              <HandHeart size={16} />
              Cuddle
            </button>

            <button type="button" onClick={feedBunny}>
              <Apple size={16} />
              Feed
            </button>

            <button type="button" onClick={playWithBunny}>
              <Gamepad2 size={16} />
              Play
            </button>
          </div>

          <div className="pet-footer">
            <span>♡ Little friend, big love</span>
            <span>{actionCount} happy moments</span>
          </div>
        </div>
      </div>
    </section>
  );
}
