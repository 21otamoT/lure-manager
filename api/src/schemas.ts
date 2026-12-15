import { z } from "zod";

// フロントの src/constants/lureOptions.ts と同じ内容にしてください
export const TYPES = [
  "ミノー",
  "クランクベイト",
  "バイブレーション",
  "トップウォーター",
  "ワーム",
  "スピナーベイト",
  "バズベイト",
  "メタルジグ",
  "エギ",
  "ラバージグ",
  "スモラバ",
  "スプーン",
  "その他",
] as const;

/** リクエスト（フロント → このサーバー） */
export const ScanRequestSchema = z.object({
  image: z.string().min(1),
  mimeType: z
    .string()
    .regex(/^image\//)
    .default("image/jpeg"),
});
export type ScanRequest = z.infer<typeof ScanRequestSchema>;

/** Gemini のレスポンス（使う部分だけ定義。未定義のキーは自動で除去される） */
export const GeminiResponseSchema = z.object({
  candidates: z
    .array(
      z.object({
        content: z
          .object({
            parts: z
              .array(z.object({ text: z.string().optional() }))
              .optional(),
          })
          .optional(),
        finishReason: z.string().optional(),
      }),
    )
    .optional(),
  promptFeedback: z.object({ blockReason: z.string().optional() }).optional(),
});
export type GeminiResponse = z.infer<typeof GeminiResponseSchema>;

/** Gemini が返すJSON本文（このサーバー → フロントにもそのまま返す） */
export const ScanResultSchema = z.object({
  name: z.string(),
  maker: z.string(),
  colorName: z.string(),
  weight: z.string(),
  type: z.enum(TYPES),
});
export type ScanResult = z.infer<typeof ScanResultSchema>;
