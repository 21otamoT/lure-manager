import type { Lure } from "../screen/AddLure";

const STORAGE_KEY = "lures";

export function loadLures(): Lure[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]") as Lure[];
  } catch {
    return [];
  }
}

export function saveLures(lures: Lure[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(lures));
  } catch {
    /* 保存できない環境では無視 */
  }
}

export function addLure(lure: Lure) {
  saveLures([lure, ...loadLures()]);
}
