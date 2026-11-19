import { api } from "./api.js";

const ACCOUNT_OWNER_KEY = "yola-account-data-owner";
const ACCOUNT_FIELDS = {
  eco_my_reports: { localKey: "eco:my-reports", type: "json" },
  eco_report_queue: { localKey: "eco:report-queue", type: "json" },
  eco_classify_history: { localKey: "eco:classify-history", type: "json" },
  eco_waste_log: { localKey: "eco:waste-log", type: "json" },
  eco_joined_events: { localKey: "eco:joined-events", type: "json" },
  eco_pledges: { localKey: "eco:pledges", type: "json" },
  eco_carbon_last: { localKey: "eco:carbon-last", type: "json" },
  eco_carbon_history: { localKey: "eco:carbon-history", type: "json" },
  eco_quiz_history: { localKey: "eco:quiz-history", type: "json" },
  eco_zone: { localKey: "eco:zone", type: "json" },
  eco_reminder_zone: { localKey: "eco:reminder-zone", type: "json" },
  ai_chat_threads: { type: "threads" },
  ai_active_thread: { type: "active-thread" },
  ai_legacy_history: { localKey: "yola-chat-history", type: "json" },
  app_language: { localKey: "appLanguage", type: "string" },
  app_theme: { type: "theme" },
  app_email_notifications: { localKey: "notification-email", type: "string" },
  app_push_notifications: { localKey: "notification-push", type: "string" },
};

let hydrationPromise;
let accountReady = false;
const pendingSaves = new Map();
const saveTimers = new Map();

function readLocal(field, username) {
  if (field.type === "threads" || field.type === "active-thread") {
    const keyBase = field.type === "threads" ? "yola-threads-v1" : "yola-active-thread";
    const scopedKey = `${keyBase}-${username}`;
    const raw = localStorage.getItem(scopedKey) || localStorage.getItem(keyBase);
    if (!raw) return undefined;
    try {
      return field.type === "threads" ? JSON.parse(raw) : raw;
    } catch {
      return undefined;
    }
  }
  if (field.type === "theme") {
    return localStorage.getItem("yola-theme") || localStorage.getItem("theme") || undefined;
  }
  const raw = localStorage.getItem(field.localKey);
  if (raw === null) return undefined;
  if (field.type === "string") return raw;
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}

function writeLocal(field, username, value) {
  if (field.type === "threads") {
    localStorage.setItem(`yola-threads-v1-${username}`, JSON.stringify(value));
  } else if (field.type === "active-thread") {
    if (typeof value === "string") localStorage.setItem(`yola-active-thread-${username}`, value);
  } else if (field.type === "theme") {
    if (typeof value === "string") {
      localStorage.setItem("theme", value);
      localStorage.setItem("yola-theme", value);
      document.documentElement.setAttribute("data-theme", value);
    }
  } else if (field.type === "string") {
    if (typeof value === "string") localStorage.setItem(field.localKey, value);
  } else {
    localStorage.setItem(field.localKey, JSON.stringify(value));
  }
}

function removeLocal(field, username) {
  if (field.type === "threads") {
    localStorage.removeItem(`yola-threads-v1-${username}`);
  } else if (field.type === "active-thread") {
    localStorage.removeItem(`yola-active-thread-${username}`);
  } else if (field.type === "theme") {
    localStorage.removeItem("theme");
    localStorage.removeItem("yola-theme");
  } else if (field.localKey) {
    localStorage.removeItem(field.localKey);
  }
}

function mergeHistory(remoteValue, localValue, key) {
  if (!Array.isArray(remoteValue) || !Array.isArray(localValue)) return remoteValue;
  const byId = new Map();
  const timestamp = (value) => Number(new Date(
    value?.updatedAt || value?.resolvedAt || value?.createdAt || value?.at || 0,
  ));
  for (const entry of [...remoteValue, ...localValue]) {
    const id = entry && typeof entry === "object"
      ? entry.id || entry.code || entry.at || JSON.stringify(entry)
      : JSON.stringify(entry);
    const previous = byId.get(String(id));
    if (!previous || timestamp(entry) >= timestamp(previous)) byId.set(String(id), entry);
  }
  const merged = [...byId.values()];
  if (key === "ai_chat_threads") {
    return merged.sort((a, b) => timestamp(b) - timestamp(a)).slice(0, 100);
  }
  if (merged.every((entry) => entry && typeof entry === "object")) {
    merged.sort((a, b) => timestamp(b) - timestamp(a));
  }
  if (key === "eco_report_queue" || key === "eco_waste_log") return merged.slice(0, 200);
  return merged.slice(0, 1000);
}

function reportSyncError(error) {
  console.error("Could not sync account data:", error);
  window.dispatchEvent(new CustomEvent("yola-account-data-sync-error", {
    detail: { message: error.message || "Account data could not be saved." },
  }));
}

async function flushPendingSaves() {
  if (!accountReady || !pendingSaves.size) return;
  for (const [key, value] of [...pendingSaves]) {
    try {
      await api.saveAccountData(key, value);
      if (pendingSaves.get(key) === value) pendingSaves.delete(key);
    } catch (error) {
      reportSyncError(error);
      return;
    }
  }
}

export function saveAccountData(key, value) {
  if (!ACCOUNT_FIELDS[key]) throw new Error(`Unsupported account data key: ${key}`);
  const owner = localStorage.getItem(ACCOUNT_OWNER_KEY);
  let username = "";
  try {
    username = JSON.parse(localStorage.getItem("currentUser") || "null")?.username || "";
  } catch {
    username = "";
  }
  if (owner && username.toLowerCase() !== owner.toLowerCase()) {
    accountReady = false;
    pendingSaves.clear();
    hydrateAccountData();
  }
  if (!accountReady) return;
  pendingSaves.set(key, value);
  clearTimeout(saveTimers.get(key));
  saveTimers.set(key, setTimeout(() => {
    saveTimers.delete(key);
    flushPendingSaves();
  }, 350));
}

export function deleteAccountData(key) {
  if (!ACCOUNT_FIELDS[key] || !accountReady) return;
  pendingSaves.delete(key);
  api.deleteAccountData(key).catch(reportSyncError);
}

export function hydrateAccountData() {
  if (hydrationPromise) return hydrationPromise;
  hydrationPromise = (async () => {
    try {
      const { username, data } = await api.accountData();
      if (!username || !data || typeof data !== "object") return false;
      const owner = localStorage.getItem(ACCOUNT_OWNER_KEY);
      let localUsername = "";
      try {
        localUsername = JSON.parse(localStorage.getItem("currentUser") || "null")?.username || "";
      } catch {
        localUsername = "";
      }
      const canMigrateLocalData = owner
        ? owner.toLowerCase() === username.toLowerCase()
        : localUsername.toLowerCase() === username.toLowerCase();

      for (const [key, field] of Object.entries(ACCOUNT_FIELDS)) {
        if (pendingSaves.has(key)) {
          writeLocal(field, username, pendingSaves.get(key));
          continue;
        }
        const localValue = canMigrateLocalData ? readLocal(field, username) : undefined;
        if (Object.hasOwn(data, key)) {
          const value = canMigrateLocalData
            ? mergeHistory(data[key], localValue, key)
            : data[key];
          writeLocal(field, username, value);
          if (JSON.stringify(value) !== JSON.stringify(data[key])) {
            pendingSaves.set(key, value);
          }
        } else if (localValue !== undefined) {
          pendingSaves.set(key, localValue);
          writeLocal(field, username, localValue);
        } else if (!canMigrateLocalData) {
          removeLocal(field, username);
        }
      }

      const restoredLanguage = pendingSaves.has("app_language")
        ? pendingSaves.get("app_language")
        : data.app_language;
      localStorage.setItem(ACCOUNT_OWNER_KEY, username);
      accountReady = true;
      await flushPendingSaves();
      if (restoredLanguage && typeof window.setAppLanguage === "function") {
        window.setAppLanguage(restoredLanguage);
      }
      window.dispatchEvent(new CustomEvent("yola-account-data-restored"));
      return true;
    } catch (error) {
      if (error.status !== 401) reportSyncError(error);
      return false;
    }
  })().finally(() => {
    hydrationPromise = null;
  });
  return hydrationPromise;
}

window.addEventListener("online", () => {
  if (localStorage.getItem("currentUser")) {
    hydrateAccountData().catch(reportSyncError);
  }
});
window.saveYolaAccountPreference = (key, value) => {
  if (!ACCOUNT_FIELDS[key]) {
    reportSyncError(new Error(`Unsupported account data key: ${key}`));
    return;
  }
  if (accountReady) {
    saveAccountData(key, value);
    return;
  }
  if (!localStorage.getItem("currentUser")) return;
  pendingSaves.set(key, value);
  hydrateAccountData().catch(reportSyncError);
};
window.addEventListener("yola-auth-state-changed", (event) => {
  const username = event.detail?.user?.username || "";
  const owner = localStorage.getItem(ACCOUNT_OWNER_KEY) || "";
  if (!username && owner) {
    for (const field of Object.values(ACCOUNT_FIELDS)) removeLocal(field, owner);
  }
  if (!username || owner.toLowerCase() !== username.toLowerCase()) {
    accountReady = false;
    pendingSaves.clear();
    for (const timer of saveTimers.values()) clearTimeout(timer);
    saveTimers.clear();
  }
  if (username) hydrateAccountData();
});
