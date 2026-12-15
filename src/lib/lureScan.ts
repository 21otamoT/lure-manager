import { TYPES } from "../constants/lureOptions";
import type { Lure } from "../types/lure";

export type ScanResult = {
  name: string;
  maker: string;
  colorName: string;
  weight: string;
  type: Lure["type"];
};

const API_URL = import.meta.env.VITE_SCAN_API_URL as string | undefined;
const API_TOKEN = import.meta.env.VITE_SCAN_TOKEN as string | undefined;

/** 長辺 maxSide px に縮小し、JPEG の base64（ヘッダなし）を返す */
async function resizeToBase64(file: File, maxSide = 1200): Promise<string> {
  const bitmap = await createImageBitmap(file, {
    imageOrientation: "from-image",
  });
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();

  return canvas.toDataURL("image/jpeg", 0.85).split(",")[1];
}

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");

/** Renderの無料プランのスリープ対策。画面を開いた時点で先に起こしておく */
export function wakeUpServer() {
  if (!API_URL) return;
  try {
    const healthUrl = new URL("/health", API_URL).toString();
    // 結果は使わないので no-cors でCORSエラーを避ける
    fetch(healthUrl, { mode: "no-cors" }).catch(() => {});
  } catch {
    /* URLが不正な場合は無視 */
  }
}

export async function scanLurePackage(file: File): Promise<ScanResult> {
  if (!API_URL) {
    throw new Error("読み取りAPIのURLが設定されていません。");
  }

  let image: string;
  try {
    image = await resizeToBase64(file);
  } catch (cause) {
    throw new Error("画像を読み込めませんでした。別の写真をお試しください。", {
      cause,
    });
  }

  let res: Response;
  try {
    res = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${API_TOKEN ?? ""}`,
      },
      body: JSON.stringify({ image, mimeType: "image/jpeg" }),
      signal: AbortSignal.timeout(90_000), // スリープ明けの起動待ちを見込む
    });
  } catch (cause) {
    if (cause instanceof DOMException && cause.name === "TimeoutError") {
      throw new Error("時間がかかりすぎました。もう一度お試しください。", {
        cause,
      });
    }
    throw new Error(
      "サーバーに接続できませんでした。通信環境をご確認ください。",
      { cause },
    );
  }

  if (!res.ok) {
    // サーバーが返した error メッセージがあれば使う（レート制限など）
    const body = (await res.json().catch(() => null)) as {
      error?: string;
    } | null;
    throw new Error(body?.error ?? "読み取りに失敗しました。");
  }

  const r = (await res.json()) as Record<string, unknown>;
  const type = (TYPES as readonly string[]).includes(str(r.type))
    ? (str(r.type) as Lure["type"])
    : "";

  return {
    name: str(r.name),
    maker: str(r.maker),
    colorName: str(r.colorName),
    weight: str(r.weight).replace(/[^\d.]/g, ""), // "7g" → "7"
    type,
  };
}
