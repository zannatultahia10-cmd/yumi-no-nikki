
import { supabase } from "./supabaseClient";

const BUCKET = "yume-user-media";

export const APP_STORAGE_KEYS = [
  "yume_entries",
  "yume_theme",
  "yume_calendar_moments",
  "yume_time_capsules",
  "yume_virtual_pet",
  "yume_scrapbook_pages",
  "yume_dream_island_v3",
  "yume_little_post_office",
  "yume_secret_pages",
  "yume_secret_pin",
  "yume_memory_gallery",
  "yume_memory_albums",
  "yume_wish_jar",
  "yume_my_story_library",
  "yume_little_universe_v1",
  "yume_my_life_train",
  "yume_mood_garden_v1",
  "yume_emotion_bottles",
];

function isImageData(value) {
  return (
    typeof value === "string" &&
    /^data:image\/[a-zA-Z0-9.+-]+;base64,/.test(value)
  );
}

function getExistingStoragePath(value) {
  if (typeof value !== "string") return null;

  const marker = value.match(
    /^__YUME_STORAGE_PATH__:(.+)$/
  );

  if (marker) return marker[1];

  try {
    const url = new URL(value);
    const prefix = `/storage/v1/object/sign/${BUCKET}/`;

    if (!url.pathname.includes(prefix)) return null;

    return decodeURIComponent(
      url.pathname.split(prefix)[1]
    );
  } catch {
    return null;
  }
}

async function getImageHash(dataUri) {
  const response = await fetch(dataUri);
  const blob = await response.blob();

  const buffer = await blob.arrayBuffer();
  const digest = await crypto.subtle.digest("SHA-256", buffer);

  const hash = Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");

  return { blob, hash };
}

async function prepareForCloud(value, userId, key) {
  if (isImageData(value)) {
    const { blob, hash } = await getImageHash(value);

    const extension =
      blob.type.split("/")[1]?.replace("jpeg", "jpg") || "png";

    const path = `${userId}/${key}/${hash}.${extension}`;

    const { error } = await supabase.storage
      .from(BUCKET)
      .upload(path, blob, {
        upsert: true,
        contentType: blob.type,
      });

    if (error) throw error;

    return {
      __yumeStoragePath: path,
    };
  }

  const existingPath = getExistingStoragePath(value);

  if (existingPath) {
    return {
      __yumeStoragePath: existingPath,
    };
  }

  if (Array.isArray(value)) {
    return Promise.all(
      value.map((item) => prepareForCloud(item, userId, key))
    );
  }

  if (value && typeof value === "object") {
    const result = {};

    for (const [childKey, childValue] of Object.entries(value)) {
      result[childKey] = await prepareForCloud(
        childValue,
        userId,
        key
      );
    }

    return result;
  }

  return value;
}


async function restoreFromCloud(value) {
  if (
    value &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    value.__yumeStoragePath
  ) {
    const { data, error } = await supabase.storage
      .from(BUCKET)
      .createSignedUrl(value.__yumeStoragePath, 60 * 60 * 24 * 7);

    if (error) throw error;

    return data.signedUrl;
  }

  if (Array.isArray(value)) {
    return Promise.all(value.map(restoreFromCloud));
  }

  if (value && typeof value === "object") {
    const result = {};

    for (const [key, childValue] of Object.entries(value)) {
      result[key] = await restoreFromCloud(childValue);
    }

    return result;
  }

  return value;
}


export function readLocalAppData() {
  const result = {};

  for (const key of APP_STORAGE_KEYS) {
    const value = localStorage.getItem(key);

    if (value === null) continue;

    try {
      result[key] = JSON.parse(value);
    } catch {
      result[key] = value;
    }
  }

  return result;
}

export function writeLocalAppData(data) {
  if (!data || typeof data !== "object") return;

  for (const key of APP_STORAGE_KEYS) {
    if (!Object.prototype.hasOwnProperty.call(data, key)) {
      continue;
    }

    const value = data[key];

    localStorage.setItem(
      key,
      typeof value === "string"
        ? value
        : JSON.stringify(value)
    );
  }
}


const LOCAL_BACKUP_PREFIX = "yume_local_backup:";

export function saveLocalSnapshot(namespace) {
  const snapshot = readLocalAppData();

  localStorage.setItem(
    `${LOCAL_BACKUP_PREFIX}${namespace}`,
    JSON.stringify(snapshot)
  );
}

export function loadLocalSnapshot(namespace) {
  const saved = localStorage.getItem(
    `${LOCAL_BACKUP_PREFIX}${namespace}`
  );

  if (!saved) return null;

  try {
    return JSON.parse(saved);
  } catch {
    return null;
  }
}

export function clearActiveAppData() {
  for (const key of APP_STORAGE_KEYS) {
    localStorage.removeItem(key);
  }
}



export async function loadCloudData(userId) {
  if (!userId) {
    throw new Error("A signed-in user is required.");
  }

  const { data, error } = await supabase
    .from("user_app_data")
    .select("data")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) throw error;

  if (!data || !data.data) {
    return null;
  }

  const restored = {};

  for (const [key, value] of Object.entries(data.data)) {
    if (!APP_STORAGE_KEYS.includes(key)) continue;

    restored[key] = await restoreFromCloud(value);
  }

  return restored;
}



export async function saveCloudData(userId, appData) {
  if (!userId) {
    throw new Error("A signed-in user is required.");
  }

  // Keep existing cloud data so missing keys are not deleted.
  const { data: existingRow, error: readError } = await supabase
    .from("user_app_data")
    .select("data")
    .eq("user_id", userId)
    .maybeSingle();

  if (readError) throw readError;

  const existingData = existingRow?.data || {};
  const prepared = {};

  for (const [key, value] of Object.entries(appData || {})) {
    if (!APP_STORAGE_KEYS.includes(key)) continue;

    prepared[key] = await prepareForCloud(value, userId, key);
  }

  const mergedData = {
    ...existingData,
    ...prepared,
  };

  const { error } = await supabase
    .from("user_app_data")
    .upsert(
      {
        user_id: userId,
        data: mergedData,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" }
    );

  if (error) throw error;
}
