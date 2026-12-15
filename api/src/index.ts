import express, { NextFunction, type Request, type Response } from "express";
import cors from "cors";
import rateLimit from "express-rate-limit";
import { createHash, timingSafeEqual } from "node:crypto";
import {
  GeminiResponseSchema,
  ScanRequestSchema,
  ScanResultSchema,
  TYPES,
  type GeminiResponse,
} from "./schemas.js";

const PROMPT = `この画像はルアーのパッケージです。情報を読み取ってください。
- 読み取れない項目は空文字にしてください。推測で埋めないでください。
- name: ルアー名（型番・サイズ表記を含む）
- maker: メーカー名（日本語で一般的な表記）
- colorName: カラー名
- weight: 重さ。数値のみ（gは付けない）
- type: 指定の選択肢から選ぶ。判断できなければ "その他"`;

const SCHEMA = {
  type: "OBJECT",
  properties: {
    name: { type: "STRING" },
    maker: { type: "STRING" },
    colorName: { type: "STRING" },
    weight: { type: "STRING" },
    type: { type: "STRING", enum: TYPES },
  },
  required: ["name", "maker", "colorName", "weight", "type"],
};

const API_KEY = process.env.GEMINI_API_KEY;
const PORT = Number(process.env.PORT ?? 8787); // Renderは PORT を自動で渡す
const ALLOWED = (process.env.ALLOWED_ORIGINS ?? "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

const MODELS = (process.env.MODELS ?? process.env.MODEL ?? "gemini-3.8-flash")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

const APP_TOKEN = process.env.APP_TOKEN;

if (!APP_TOKEN) {
  console.error("APP_TOKEN が設定されていません");
  process.exit(1);
}

if (!API_KEY) {
  console.error("GEMINI_API_KEY が設定されていません");
  process.exit(1);
}

const app = express();

// Renderはプロキシの内側で動くため、これがないとレート制限が全員同じIP扱いになる
app.set("trust proxy", 1);

app.use(
  cors({
    origin(origin, cb) {
      // origin なし（curl やヘルスチェック）は通す。ブラウザからは許可リストのみ
      if (!origin || ALLOWED.includes(origin)) cb(null, true);
      else cb(new Error("CORS"));
    },
    methods: ["POST", "GET"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);
app.use(express.json({ limit: "3mb" }));

// ヘルスチェック（Renderの設定で /health を指定できる）
app.get("/health", (_req, res) => {
  res.send("ok");
});

const scanLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20, // 1IPあたり15分に20回まで
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: "リクエストが多すぎます。しばらくしてからお試しください。",
  },
});

const RETRYABLE = new Set([429, 500, 503, 504]);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

type GeminiResult =
  | { ok: true; data: GeminiResponse }
  | { ok: false; status: number };

/** 一時的なエラーならリトライし、だめなら次のモデルへ。それ以外のエラーは即中断 */
async function callGemini(body: string): Promise<GeminiResult> {
  let lastStatus = 502;

  for (const model of MODELS) {
    for (let attempt = 0; attempt < 3; attempt++) {
      if (attempt > 0) await sleep(1000 * attempt); // 1秒、2秒と間隔を延ばす

      try {
        const r = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
          {
            method: "POST",
            headers: {
              "x-goog-api-key": API_KEY!,
              "Content-Type": "application/json",
            },
            body,
            signal: AbortSignal.timeout(12_000),
          },
        );

        if (r.ok) {
          const json: unknown = await r.json();
          const parsed = GeminiResponseSchema.safeParse(json);
          if (!parsed.success) {
            console.error(
              "Unexpected Gemini response shape:",
              parsed.error.message,
            );
            return { ok: false, status: 502 };
          }
          return { ok: true, data: parsed.data };
        }
        lastStatus = r.status;
        console.warn(
          `Gemini ${model} attempt ${attempt + 1}: ${r.status}`,
          (await r.text()).slice(0, 300),
        );
        // キーの誤りなど、待っても直らないエラーはここで終了
        if (!RETRYABLE.has(r.status)) return { ok: false, status: r.status };
      } catch (err) {
        // タイムアウトやネットワークエラーも一時的なものとして扱う
        lastStatus = 504;
        console.warn(`Gemini ${model} attempt ${attempt + 1} failed:`, err);
      }
    }
    console.warn(`${model} は応答がないため、次のモデルを試します`);
  }

  return { ok: false, status: lastStatus };
}

// 長さが違っても比較できるよう、ハッシュ化してから定数時間で比較する
const sha = (s: string) => createHash("sha256").update(s).digest();

function requireToken(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";

  if (!token || !timingSafeEqual(sha(token), sha(APP_TOKEN!))) {
    res.status(401).json({ error: "認証に失敗しました" });
    return;
  }
  next();
}

app.post(
  "/api/scan",
  scanLimiter,
  requireToken,
  async (req: Request, res: Response) => {
    const reqParsed = ScanRequestSchema.safeParse(req.body);
    if (!reqParsed.success) {
      res
        .status(400)
        .json({ error: "画像がありません、または形式が正しくありません" });
      return;
    }
    const { image, mimeType } = reqParsed.data; // どちらも string 型で確定

    try {
      const result = await callGemini(
        JSON.stringify({
          contents: [
            {
              parts: [
                { inlineData: { mimeType, data: image } },
                { text: PROMPT },
              ],
            },
          ],
          generationConfig: {
            responseMimeType: "application/json",
            responseSchema: SCHEMA,
            temperature: 0,
          },
        }),
      );

      if (!result.ok) {
        const busy = RETRYABLE.has(result.status);
        res.status(busy ? 503 : 502).json({
          error: busy
            ? "混み合っています。少し時間をおいてお試しください。"
            : "解析に失敗しました",
        });
        return;
      }

      const text = result.data.candidates?.[0]?.content?.parts?.[0]?.text ?? "";

      if (!text) {
        console.error(
          "Gemini returned no text:",
          JSON.stringify({
            blockReason: result.data.promptFeedback?.blockReason,
            finishReason: result.data.candidates?.[0]?.finishReason,
          }),
        );
        res
          .status(502)
          .json({ error: "読み取れませんでした。別の写真をお試しください。" });
        return;
      }

      let raw: unknown;
      try {
        raw = JSON.parse(text);
      } catch {
        console.error("JSON parse failed. raw text:", text);
        res.status(502).json({ error: "結果を読み取れませんでした" });
        return;
      }

      const scan = ScanResultSchema.safeParse(raw);
      if (!scan.success) {
        console.error("Unexpected scan result:", scan.error.message, raw);
        res.status(502).json({ error: "結果を読み取れませんでした" });
        return;
      }

      res.json(scan.data); // ScanResult 型として確定済み
    } catch (err) {
      console.error(err);
      res.status(502).json({ error: "解析に失敗しました" });
    }
  },
);

// エラー処理（CORS拒否・サイズ超過など）
app.use(
  (err: { type: string; message: string }, _req: Request, res: Response) => {
    if (err?.type === "entity.too.large") {
      res.status(413).json({ error: "画像が大きすぎます" });
    } else if (err?.message === "CORS") {
      res.status(403).json({ error: "Forbidden" });
    } else {
      console.error(err);
      res.status(500).json({ error: "サーバーエラー" });
    }
  },
);

app.listen(PORT, () => {
  console.log(`listening on :${PORT}`);
});
