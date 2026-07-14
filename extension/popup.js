import { createCapsuleSwitch } from "./capsule-switch.js";

function t(key, fallback) {
  return globalThis.chrome?.i18n?.getMessage(key) || fallback;
}

function applyTranslations() {
  document.documentElement.lang = globalThis.chrome?.i18n?.getUILanguage() || "zh-CN";
  document.title = t("popupTitle", "密码生成器");
  document.querySelectorAll("[data-i18n]").forEach((element) => {
    element.textContent = t(element.dataset.i18n, element.textContent);
  });
  document.querySelectorAll("[data-i18n-aria-label]").forEach((element) => {
    element.setAttribute("aria-label", t(element.dataset.i18nAriaLabel, element.getAttribute("aria-label")));
  });
  document.querySelectorAll("[data-i18n-title]").forEach((element) => {
    element.title = t(element.dataset.i18nTitle, element.title);
  });
}

applyTranslations();

const ALLOWED_SYMBOLS = "!@#$%*_-";
const SAFE_REQUIRED_CHARACTER = /^[\p{L}\p{N}\p{P}\p{S}]$/u;
const switchControls = {};

[
  { id: "uppercase", labelKey: "uppercaseLetters", fallback: "大写字母", checked: true },
  { id: "lowercase", labelKey: "lowercaseLetters", fallback: "小写字母", checked: true },
  { id: "numbers", labelKey: "numbers", fallback: "数字字符", checked: true },
  { id: "symbols", labelKey: "symbols", fallback: "特殊符号", checked: true }
].forEach(({ id, labelKey, fallback, checked }) => {
  const label = t(labelKey, fallback);
  const capsule = createCapsuleSwitch({
    checked,
    ariaLabel: label,
    onLabel: t("enabled", "已开启"),
    offLabel: t("disabled", "已关闭"),
    onChange: () => generate()
  });
  capsule.element.id = id;
  document.querySelector(`#${id}-switch`).append(capsule.element);
  switchControls[id] = capsule.element;
});

const baseGroups = {
  uppercase: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  lowercase: "abcdefghijklmnopqrstuvwxyz",
  numbers: "0123456789",
  symbols: ALLOWED_SYMBOLS
};

const password = document.querySelector("#password");
const length = document.querySelector("#length");
const lengthValue = document.querySelector("#length-value");
const message = document.querySelector("#message");
const typeOptions = [switchControls.uppercase, switchControls.lowercase, switchControls.numbers, switchControls.symbols];
const numberCount = document.querySelector("#number-count");
const symbolCount = document.querySelector("#symbol-count");
const numberCountValue = document.querySelector("#number-count-value");
const symbolCountValue = document.querySelector("#symbol-count-value");
const lengthWarning = document.querySelector("#length-warning");
const requiredSymbol = document.querySelector("#required-symbol");
const generatorView = document.querySelector("#generator-view");
const historyView = document.querySelector("#history-view");
const historyList = document.querySelector("#history-list");
const historyEmpty = document.querySelector("#history-empty");
const historyConsent = document.querySelector("#history-consent");
const historyMessage = document.querySelector("#history-message");
const historyConsentError = document.querySelector("#history-consent-error");
let messageTimer;
let historyMessageTimer;
let historyEnabled = false;
let consentReturnFocus = null;

function secureIndex(max) {
  const limit = Math.floor(0x100000000 / max) * max;
  const value = new Uint32Array(1);
  do crypto.getRandomValues(value); while (value[0] >= limit);
  return value[0] % max;
}

function randomChar(characters) {
  return characters[secureIndex(characters.length)];
}

function shuffle(result) {
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = secureIndex(i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function requiredCharacterGroup() {
  if (!requiredSymbol.value) return null;
  return Object.keys(baseGroups).find((id) => baseGroups[id].includes(requiredSymbol.value)) ?? null;
}

function safeRequiredCharacter(value) {
  const normalized = value.normalize("NFC");
  return [...normalized].length === 1 && SAFE_REQUIRED_CHARACTER.test(normalized) ? normalized : "";
}

function setCountAvailability(id, range, setting) {
  const enabled = switchControls[id].dataset.checked === "true";
  range.disabled = !enabled;
  setting.classList.toggle("is-disabled", !enabled);
}

function updateCountLimits(changedRange = null) {
  const totalLength = Number(length.value);
  const uppercaseEnabled = switchControls.uppercase.dataset.checked === "true";
  const lowercaseEnabled = switchControls.lowercase.dataset.checked === "true";
  const numbersEnabled = switchControls.numbers.dataset.checked === "true";
  const symbolsEnabled = switchControls.symbols.dataset.checked === "true";
  const requiredGroup = requiredCharacterGroup();
  const requiredBase = requiredSymbol.value ? 1 : 0;
  const uppercaseNeed = uppercaseEnabled ? Number(requiredGroup !== "uppercase") : 0;
  const lowercaseNeed = lowercaseEnabled ? Number(requiredGroup !== "lowercase") : 0;
  const numberCredit = numbersEnabled && requiredGroup === "numbers" ? 1 : 0;
  const symbolCredit = symbolsEnabled && requiredGroup === "symbols" ? 1 : 0;

  setCountAvailability("numbers", numberCount, document.querySelector("#number-count-setting"));
  setCountAvailability("symbols", symbolCount, document.querySelector("#symbol-count-setting"));

  const symbolNeed = symbolsEnabled ? Math.max(0, Number(symbolCount.value) - symbolCredit) : 0;
  numberCount.max = Math.max(1, totalLength - requiredBase - uppercaseNeed - lowercaseNeed - symbolNeed + numberCredit);
  if (Number(numberCount.value) > Number(numberCount.max)) numberCount.value = numberCount.max;

  const numberNeed = numbersEnabled ? Math.max(0, Number(numberCount.value) - numberCredit) : 0;
  symbolCount.max = Math.max(1, totalLength - requiredBase - uppercaseNeed - lowercaseNeed - numberNeed + symbolCredit);
  if (Number(symbolCount.value) > Number(symbolCount.max)) symbolCount.value = symbolCount.max;

  if (changedRange === symbolCount) {
    const changedSymbolNeed = symbolsEnabled ? Math.max(0, Number(symbolCount.value) - symbolCredit) : 0;
    numberCount.max = Math.max(1, totalLength - requiredBase - uppercaseNeed - lowercaseNeed - changedSymbolNeed + numberCredit);
    if (Number(numberCount.value) > Number(numberCount.max)) numberCount.value = numberCount.max;
  }

  const finalNumberNeed = numbersEnabled ? Math.max(0, Number(numberCount.value) - numberCredit) : 0;
  const finalSymbolNeed = symbolsEnabled ? Math.max(0, Number(symbolCount.value) - symbolCredit) : 0;
  const requiredTotal = requiredBase + uppercaseNeed + lowercaseNeed + finalNumberNeed + finalSymbolNeed;
  if (requiredTotal > totalLength && requiredTotal <= Number(length.max)) {
    length.value = String(requiredTotal);
    updateLengthControl();
  }

  numberCountValue.textContent = numberCount.value;
  symbolCountValue.textContent = symbolCount.value;
}

function generate() {
  updateCountLimits();
  password.classList.toggle("is-long", Number(length.value) > 20);
  const selectedIds = typeOptions.filter((option) => option.dataset.checked === "true").map((option) => option.id);
  message.textContent = "";
  message.className = "";
  if (!selectedIds.length) {
    password.textContent = "—";
    message.textContent = t("selectCharacterType", "请选择字符");
    return;
  }

  const requiredGroup = requiredCharacterGroup();
  const result = requiredSymbol.value ? [requiredSymbol.value] : [];
  selectedIds.forEach((id) => {
    const minimum = id === "numbers" ? Number(numberCount.value) : id === "symbols" ? Number(symbolCount.value) : 1;
    const remainingMinimum = Math.max(0, minimum - Number(requiredGroup === id));
    for (let i = 0; i < remainingMinimum; i += 1) result.push(randomChar(baseGroups[id]));
  });

  const characters = selectedIds.map((id) => baseGroups[id]).join("");
  while (result.length < Number(length.value)) result.push(randomChar(characters));
  password.textContent = shuffle(result).join("");
}

function showMessage(text, success = false) {
  clearTimeout(messageTimer);
  message.textContent = text;
  message.className = success ? "success" : "";
  messageTimer = setTimeout(() => {
    message.textContent = "";
    message.className = "";
  }, 1800);
}

function showHistoryMessage(text) {
  clearTimeout(historyMessageTimer);
  historyMessage.textContent = text;
  historyMessageTimer = setTimeout(() => {
    historyMessage.textContent = "";
  }, 3000);
}

async function sendHistoryMessage(messageData) {
  if (!globalThis.chrome?.runtime?.sendMessage) return null;
  try {
    return await chrome.runtime.sendMessage(messageData);
  } catch {
    return null;
  }
}

async function recordHistory() {
  if (!historyEnabled || !password.textContent || password.textContent === "—") return;
  const response = await sendHistoryMessage({ type: "appendHistory", password: password.textContent });
  if (!response?.ok) showMessage(t("historyFailed", "历史记录失败"));
}

function formatTime(timestamp) {
  return new Intl.DateTimeFormat(globalThis.chrome?.i18n?.getUILanguage() || "zh-CN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false
  }).format(timestamp);
}

function createHistoryItem(entry) {
  const item = document.createElement("li");
  item.className = "history-item";
  const time = document.createElement("time");
  time.className = "history-time";
  time.dateTime = new Date(entry.createdAt).toISOString();
  time.textContent = formatTime(entry.createdAt);
  const remove = document.createElement("button");
  remove.className = "history-delete";
  remove.type = "button";
  remove.textContent = t("clearItem", "清除");
  remove.addEventListener("click", async () => {
    const response = await sendHistoryMessage({ type: "deleteHistory", id: entry.id });
    if (!response?.ok) {
      showHistoryMessage(t("historyFailed", "历史记录失败"));
      return;
    }
    await renderHistory();
  });
  const value = document.createElement("code");
  value.className = "history-password";
  value.textContent = entry.password;
  item.append(time, remove, value);
  return item;
}

async function renderHistory() {
  const response = await sendHistoryMessage({ type: "getHistoryState" });
  if (!response?.ok) {
    showHistoryMessage(t("historyFailed", "历史记录失败"));
    return false;
  }
  historyEnabled = response?.ok === true && response.enabled === true;
  const entries = Array.isArray(response?.entries) ? response.entries : [];
  historyList.replaceChildren(...entries.map(createHistoryItem));
  historyEmpty.hidden = entries.length > 0;
  return true;
}

function updateLengthControl() {
  const value = Number(length.value);
  const minimum = Number(length.min);
  const maximum = Number(length.max);
  const ratio = (value - minimum) / (maximum - minimum);
  const thumbCorrection = (0.5 - ratio) * 16;
  lengthValue.textContent = length.value;
  lengthValue.style.left = `calc(${ratio * 100}% + ${thumbCorrection}px)`;
  document.querySelector("#length-decrease").disabled = value <= minimum;
  document.querySelector("#length-increase").disabled = value >= maximum;
  lengthWarning.textContent = value <= 7
    ? t("temporaryLengthWarning", "建议用于 PIN 或临时用途")
    : value <= 12
      ? t("weakLengthWarning", "通用场景建议使用更长密码")
      : "";
}

function stepLength(delta) {
  length.value = String(Math.min(Number(length.max), Math.max(Number(length.min), Number(length.value) + delta)));
  updateLengthControl();
  generate();
}

async function copy() {
  if (!password.textContent || password.textContent === "—") return;
  const copyPromise = navigator.clipboard.writeText(password.textContent);
  const historyPromise = recordHistory();
  try {
    await copyPromise;
    showMessage(t("copied", "已复制"), true);
  } catch {
    showMessage(t("copyFailed", "复制失败"));
  }
  await historyPromise;
}

length.addEventListener("input", () => {
  updateLengthControl();
  generate();
});
[numberCount, symbolCount].forEach((range) => range.addEventListener("input", () => {
  updateCountLimits(range);
  generate();
}));
requiredSymbol.addEventListener("input", () => {
  const rawValue = requiredSymbol.value;
  const firstCharacter = safeRequiredCharacter(rawValue);
  if (rawValue && !firstCharacter) {
    requiredSymbol.value = "";
    showMessage(t("invalidRequiredCharacter", "仅支持单个可见字符"));
  } else {
    requiredSymbol.value = firstCharacter;
  }
  generate();
});
document.querySelector("#length-decrease").addEventListener("click", () => stepLength(-1));
document.querySelector("#length-increase").addEventListener("click", () => stepLength(1));
document.querySelector("#generate").addEventListener("click", async () => {
  generate();
  showMessage(t("refreshed", "已刷新"), true);
  await recordHistory();
});
document.querySelector("#copy").addEventListener("click", copy);
document.querySelector("#manage").addEventListener("click", async () => {
  try {
    const scheme = navigator.userAgent.includes("Edg/") ? "edge" : "chrome";
    await chrome.tabs.create({ url: `${scheme}://extensions/?id=${chrome.runtime.id}` });
  } catch {
    showMessage(t("openManagementFailed", "无法打开管理页"));
  }
});
document.querySelector("#history").addEventListener("click", async () => {
  const response = await sendHistoryMessage({ type: "getHistoryState" });
  if (!response?.ok) {
    showMessage(t("historyFailed", "历史记录失败"));
    return;
  }
  historyEnabled = response?.ok === true && response.enabled === true;
  if (!historyEnabled) {
    consentReturnFocus = document.activeElement;
    historyConsentError.textContent = "";
    historyConsentError.hidden = true;
    generatorView.inert = true;
    historyConsent.hidden = false;
    document.querySelector("#history-consent-enable").focus();
    return;
  }
  generatorView.hidden = true;
  historyView.hidden = false;
  await renderHistory();
});
document.querySelector("#history-back").addEventListener("click", () => {
  historyView.hidden = true;
  generatorView.hidden = false;
  document.querySelector("#history").focus();
});
document.querySelector("#history-clear-all").addEventListener("click", async () => {
  const response = await sendHistoryMessage({ type: "clearHistory" });
  if (!response?.ok) {
    showHistoryMessage(t("historyFailed", "历史记录失败"));
    return;
  }
  await renderHistory();
});
document.querySelector("#history-disable").addEventListener("click", async () => {
  const response = await sendHistoryMessage({ type: "disableHistory" });
  if (!response?.ok || response.enabled !== false) {
    showHistoryMessage(t("historyFailed", "历史记录失败"));
    return;
  }
  historyEnabled = false;
  historyView.hidden = true;
  generatorView.hidden = false;
  document.querySelector("#history").focus();
});
function closeHistoryConsent() {
  historyConsent.hidden = true;
  generatorView.inert = false;
  const focusTarget = consentReturnFocus instanceof HTMLElement ? consentReturnFocus : document.querySelector("#history");
  consentReturnFocus = null;
  focusTarget.focus();
}

document.querySelector("#history-consent-cancel").addEventListener("click", closeHistoryConsent);
historyConsent.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    event.preventDefault();
    closeHistoryConsent();
    return;
  }
  if (event.key !== "Tab") return;
  const buttons = [...historyConsent.querySelectorAll("button:not([disabled])")];
  const first = buttons[0];
  const last = buttons.at(-1);
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
});
document.querySelector("#history-consent-enable").addEventListener("click", async () => {
  const response = await sendHistoryMessage({ type: "enableHistory" });
  if (!response?.ok || response.enabled !== true) {
    historyConsentError.textContent = t("historyFailed", "历史记录失败");
    historyConsentError.hidden = false;
    return;
  }
  historyEnabled = true;
  historyConsent.hidden = true;
  generatorView.inert = false;
  consentReturnFocus = null;
  generatorView.hidden = true;
  historyView.hidden = false;
  await renderHistory();
  document.querySelector("#history-back").focus();
});

setInterval(() => {
  if (!historyView.hidden) renderHistory();
}, 1000);

async function initialize() {
  const response = await sendHistoryMessage({ type: "getHistoryState" });
  historyEnabled = response?.ok === true && response.enabled === true;
  updateLengthControl();
  generate();
}

initialize();
