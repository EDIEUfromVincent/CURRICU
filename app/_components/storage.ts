import type { ConversionResult, FrameworkId, LessonInput, ViewMode } from "./types";

const KEYS = {
  input: "lessonlens:v1:input",
  frameworks: "lessonlens:v1:frameworks",
  result: "lessonlens:v1:result",
  ui: "lessonlens:v1:ui",
} as const;

export type StoredUi = {
  disclaimerDismissed: boolean;
  viewMode: ViewMode;
  activeTab: FrameworkId | null;
};

function readJson<T>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    try {
      window.localStorage.removeItem(key);
    } catch {
      // 메모리 상태로 계속 동작한다.
    }
    return null;
  }
}

export function restoreState() {
  const input = readJson<LessonInput>(KEYS.input);
  const result = readJson<ConversionResult>(KEYS.result);
  return {
    input: input?.version === 1 ? input : null,
    frameworks: readJson<FrameworkId[]>(KEYS.frameworks),
    result: result?.version === 1 ? result : null,
    ui: readJson<StoredUi>(KEYS.ui),
  };
}

export function storeInput(input: LessonInput) {
  window.localStorage.setItem(KEYS.input, JSON.stringify(input));
}

export function storeFrameworks(frameworks: FrameworkId[]) {
  window.localStorage.setItem(KEYS.frameworks, JSON.stringify(frameworks));
}

export function storeResult(result: ConversionResult | null) {
  if (result) {
    window.localStorage.setItem(KEYS.result, JSON.stringify(result));
  } else {
    window.localStorage.removeItem(KEYS.result);
  }
}

export function storeUi(ui: StoredUi) {
  window.localStorage.setItem(KEYS.ui, JSON.stringify(ui));
}

export function clearLessonStorage() {
  window.localStorage.removeItem(KEYS.input);
  window.localStorage.removeItem(KEYS.result);
}

export function lessonHash(input: LessonInput) {
  const stable = JSON.stringify({ ...input, updatedAt: "" });
  let hash = 2166136261;
  for (let index = 0; index < stable.length; index += 1) {
    hash ^= stable.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}
