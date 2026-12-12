import { FISH, TYPES } from "../constants/lureOptions";
import type { Lure } from "../types/lure";

type BackupFile = {
  app: "lure-box";
  version: 1;
  exportedAt: string;
  lures: Lure[];
};

/** 現在のルアーをJSONファイルとしてダウンロード */
export function downloadBackup(lures: Lure[]) {
  const data: BackupFile = {
    app: "lure-box",
    version: 1,
    exportedAt: new Date().toISOString(),
    lures,
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `lure-backup-${new Date().toISOString()}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

const str = (v: unknown) => (typeof v === "string" ? v : "");

/** 1件分を検証して Lure に整形。不正なら null */
function toLure(row: unknown): Lure | null {
  if (typeof row !== "object" || row === null) return null;
  const r = row as Record<string, unknown>;
  const id = str(r.id);
  const name = str(r.name);
  if (!id || !name) return null;
  const type = (TYPES as readonly string[]).includes(str(r.type))
    ? (str(r.type) as Lure["type"])
    : "";
  const fish = Array.isArray(r.fish)
    ? r.fish.filter(
        (f): f is string =>
          typeof f === "string" && (FISH as readonly string[]).includes(f),
      )
    : [];
  return {
    id,
    name,
    maker: str(r.maker),
    type,
    weight: str(r.weight),
    colorName: str(r.colorName),
    fish,
    memo: str(r.memo),
    favorite: Boolean(r.favorite),
  };
}

/** ファイルを読み込んでルアー配列にする。失敗時は Error を投げる */
export async function readBackup(file: File): Promise<Lure[]> {
  let json: unknown;
  try {
    json = JSON.parse(await file.text());
  } catch {
    throw new Error("JSONとして読み込めませんでした。");
  }

  // { lures: [...] } 形式と、配列そのままの形式の両方を許可
  const list = Array.isArray(json)
    ? json
    : (json as { lures?: unknown })?.lures;
  if (!Array.isArray(list)) {
    throw new Error("バックアップファイルの形式が正しくありません。");
  }

  const lures = list.map(toLure).filter((l): l is Lure => l !== null);
  if (lures.length === 0) {
    throw new Error("読み込めるルアーが見つかりませんでした。");
  }

  return lures;
}

/** 同じIDは上書き、新しいIDは追加（既存データは消さない） */
export function mergeLures(current: Lure[], imported: Lure[]): Lure[] {
  const importedMap = new Map(imported.map((l) => [l.id, l]));
  const currentIds = new Set(current.map((l) => l.id));
  const updated = current.map((l) => importedMap.get(l.id) ?? l);
  const added = imported.filter((l) => !currentIds.has(l.id));

  return [...added, ...updated];
}
