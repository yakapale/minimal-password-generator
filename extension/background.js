const HISTORY_STATE_KEY = "temporaryPasswordHistoryState";
const CLEANUP_ALARM = "cleanupTemporaryPasswordHistory";
const HISTORY_RETENTION_MS = 5 * 60 * 1000;
const MAX_HISTORY_ENTRIES = 100;
const MAX_PASSWORD_CODE_POINTS = 64;
const sessionStorageArea = globalThis.chrome?.storage?.session ?? null;
let memoryState = { enabled: false, entries: [] };
let historyQueue = Promise.resolve();

function queueHistoryTask(task) {
  historyQueue = historyQueue.then(task, task);
  return historyQueue;
}

function isValidEntry(entry, now = Date.now()) {
  if (!entry || typeof entry !== "object" || Array.isArray(entry)) return false;
  if (typeof entry.id !== "string" || entry.id.length < 1 || entry.id.length > 100) return false;
  if (typeof entry.password !== "string") return false;
  const passwordLength = [...entry.password].length;
  if (passwordLength < 1 || passwordLength > MAX_PASSWORD_CODE_POINTS) return false;
  if (!Number.isFinite(entry.createdAt) || !Number.isFinite(entry.expiresAt)) return false;
  if (entry.createdAt > now + 60000 || entry.expiresAt <= entry.createdAt) return false;
  if (entry.expiresAt > entry.createdAt + HISTORY_RETENTION_MS + 1000) return false;
  return entry.expiresAt > now;
}

function normalizeState(value) {
  const now = Date.now();
  const enabled = value?.enabled === true;
  const entries = Array.isArray(value?.entries)
    ? value.entries.filter((entry) => isValidEntry(entry, now)).slice(0, MAX_HISTORY_ENTRIES)
    : [];
  return { enabled, entries };
}

async function readState() {
  if (sessionStorageArea) {
    try {
      const stored = await sessionStorageArea.get({ [HISTORY_STATE_KEY]: memoryState });
      memoryState = normalizeState(stored[HISTORY_STATE_KEY]);
      return memoryState;
    } catch {}
  }
  memoryState = normalizeState(memoryState);
  return memoryState;
}

async function writeState(state) {
  const nextState = normalizeState(state);
  if (sessionStorageArea) {
    await sessionStorageArea.set({ [HISTORY_STATE_KEY]: nextState });
  }
  memoryState = nextState;
  return memoryState;
}

async function ensureCleanupAlarm() {
  const alarm = await chrome.alarms.get(CLEANUP_ALARM);
  if (!alarm) await chrome.alarms.create(CLEANUP_ALARM, { periodInMinutes: 0.5 });
}

async function cleanupHistory() {
  const state = await readState();
  await writeState(state);
}

function newEntry(password) {
  const createdAt = Date.now();
  const randomId = new Uint32Array(2);
  crypto.getRandomValues(randomId);
  return {
    id: crypto.randomUUID?.() ?? `${createdAt}-${randomId[0].toString(16)}${randomId[1].toString(16)}`,
    password,
    createdAt,
    expiresAt: createdAt + HISTORY_RETENTION_MS
  };
}

chrome.runtime.onInstalled.addListener(() => ensureCleanupAlarm().catch(() => {}));
chrome.runtime.onStartup.addListener(() => ensureCleanupAlarm().catch(() => {}));

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === CLEANUP_ALARM) queueHistoryTask(cleanupHistory).catch(() => {});
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (sender.id !== chrome.runtime.id || !message || typeof message !== "object" || Array.isArray(message)) return false;
  const allowedTypes = new Set(["getHistoryState", "enableHistory", "disableHistory", "appendHistory", "deleteHistory", "clearHistory"]);
  if (!allowedTypes.has(message.type)) return false;

  queueHistoryTask(async () => {
    const state = await readState();

    if (message.type === "getHistoryState") return state;
    if (message.type === "enableHistory") return writeState({ enabled: true, entries: state.entries });
    if (message.type === "disableHistory") return writeState({ enabled: false, entries: [] });
    if (message.type === "clearHistory") return writeState({ enabled: state.enabled, entries: [] });

    if (message.type === "deleteHistory") {
      if (typeof message.id !== "string" || message.id.length < 1 || message.id.length > 100) throw new Error("invalid history id");
      return writeState({ enabled: state.enabled, entries: state.entries.filter((entry) => entry.id !== message.id) });
    }

    if (typeof message.password !== "string") throw new Error("invalid password");
    const passwordLength = [...message.password].length;
    if (passwordLength < 1 || passwordLength > MAX_PASSWORD_CODE_POINTS) throw new Error("invalid password length");
    if (!state.enabled) return state;
    return writeState({ enabled: true, entries: [newEntry(message.password), ...state.entries].slice(0, MAX_HISTORY_ENTRIES) });
  }).then((state) => sendResponse({ ok: true, enabled: state.enabled, entries: state.entries }))
    .catch(() => sendResponse({ ok: false, enabled: false, entries: [] }));

  return true;
});

ensureCleanupAlarm().catch(() => {});
queueHistoryTask(cleanupHistory).catch(() => {});
