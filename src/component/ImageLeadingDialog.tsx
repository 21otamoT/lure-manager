import { useEffect, useRef, useState, type ChangeEvent } from "react";
import Button from "./Button";
import { FISH, TYPES } from "../constants/lureOptions";
import type { Lure } from "../screen/AddLure";

/** AI が読み取ってフォームに反映する項目（読み取れなかった項目は undefined） */
export type ScanResult = Partial<Omit<Lure, "id">>;

type Props = {
  open: boolean;
  onClose: () => void;
  /**
   * 画像を渡して読み取り結果を返す関数。
   * API 呼び出しはここに差し込んでください（失敗時は throw）。
   */
  onScan: (file: File) => Promise<ScanResult>;
  /** 「フォームに反映」を押したときに呼ばれます。 */
  onApply: (result: ScanResult) => void;
};

type Status = "idle" | "scanning" | "done" | "error";

const CARD =
  "bg-white-75 border border-white rounded-2xl shadow-soft backdrop-blur";

const MAX_BYTES = 10 * 1024 * 1024; // 10MB

/** AI の返す値を、アプリが扱える選択肢に揃える */
function sanitize(r: ScanResult): ScanResult {
  const out: ScanResult = {};
  if (r.name?.trim()) out.name = r.name.trim();
  if (r.maker?.trim()) out.maker = r.maker.trim();
  if (r.colorName?.trim()) out.colorName = r.colorName.trim();
  if (r.memo?.trim()) out.memo = r.memo.trim();
  if (r.weight && Number.isFinite(Number(r.weight))) {
    out.weight = String(r.weight).trim();
  }
  if (r.type && (TYPES as readonly string[]).includes(r.type)) {
    out.type = r.type;
  }
  if (r.fish?.length) {
    const fish = r.fish.filter((f) => (FISH as readonly string[]).includes(f));
    if (fish.length) out.fish = fish;
  }
  return out;
}

const LABELS: { key: keyof ScanResult; label: string }[] = [
  { key: "name", label: "ルアー名" },
  { key: "maker", label: "メーカー" },
  { key: "type", label: "タイプ" },
  { key: "weight", label: "重さ" },
  { key: "colorName", label: "カラー" },
  { key: "fish", label: "ターゲット" },
];

function display(result: ScanResult, key: keyof ScanResult): string {
  const v = result[key];
  if (Array.isArray(v)) return v.join("、");
  if (!v) return "";
  return key === "weight" ? `${v}g` : String(v);
}

/** 閉じている間は何も描画しない。開くたびに ScanDialog が新しく作られるので、状態は自然に初期化される */
export default function ImageLeadingDialog({ open, ...rest }: Props) {
  if (!open) return null;
  return <ScanDialog {...rest} />;
}

function ScanDialog({ onClose, onScan, onApply }: Omit<Props, "open">) {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState("");
  const [result, setResult] = useState<ScanResult>({});

  const galleryRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  // 読み取り中に閉じられた／別画像を選ばれた場合に古い結果を捨てるための印
  const runId = useRef(0);
  // 現在のプレビュー URL（解放用）
  const urlRef = useRef("");

  // 閉じられたとき（アンマウント時）に URL を解放し、読み取り結果を無視する
  useEffect(() => {
    return () => {
      runId.current++;
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    };
  }, []);

  // 開いたらダイアログにフォーカス
  useEffect(() => {
    dialogRef.current?.focus();
  }, []);

  // Esc で閉じる
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && status !== "scanning") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, status]);

  const pick = (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = ""; // 同じ画像を選び直せるように
    if (!f) return;
    if (!f.type.startsWith("image/")) {
      setMessage("画像ファイルを選んでください。");
      setStatus("error");
      return;
    }
    if (f.size > MAX_BYTES) {
      setMessage("画像は10MB以下にしてください。");
      setStatus("error");
      return;
    }
    runId.current++;
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = URL.createObjectURL(f);
    setPreviewUrl(urlRef.current);
    setFile(f);
    setResult({});
    setMessage("");
    setStatus("idle");
  };

  const scan = async () => {
    if (!file) return;
    const id = ++runId.current;
    setStatus("scanning");
    setMessage("");
    try {
      const scanResult = sanitize(await onScan(file));
      if (id !== runId.current) return;
      if (Object.keys(scanResult).length === 0) {
        setStatus("error");
        setMessage(
          "ルアーの情報を読み取れませんでした。パッケージのラベルが写った画像でもう一度お試しください。",
        );
        return;
      }
      setResult(scanResult);
      setStatus("done");
    } catch {
      if (id !== runId.current) return;
      setStatus("error");
      setMessage(
        "読み取りに失敗しました。通信状況を確認して、もう一度お試しください。",
      );
    }
  };

  const apply = () => {
    onApply(result);
    onClose();
  };

  const scanning = status === "scanning";

  return (
    <div
      onClick={() => !scanning && onClose()}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(11, 46, 66, 0.35)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 20,
        zIndex: 100,
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="ai-scan-title"
        className={`${CARD} p-3`}
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: 420,
          maxHeight: "90vh",
          overflowY: "auto",
          outline: "none",
        }}
      >
        <h2
          id="ai-scan-title"
          className="m-0 text-navy"
          style={{ fontSize: 18 }}
        >
          画像からルアー情報を読み取る
        </h2>
        <p className="m-0 mt-1 text-xs text-muted">
          パッケージやラベルが写った画像を選ぶと、AIが名前・メーカー・タイプなどを読み取ります。
        </p>

        {/* 画像エリア */}
        <div className="mt-3 rounded-xl bg-white-75" style={{ padding: 8 }}>
          {previewUrl ? (
            <img
              src={previewUrl}
              alt="読み取り対象の画像"
              className="w-full rounded-xl"
              style={{ height: 200, objectFit: "contain" }}
            />
          ) : (
            <div
              className="flex items-center text-sm text-muted"
              style={{
                height: 200,
                justifyContent: "center",
                textAlign: "center",
                border: "1px dashed rgba(77, 181, 230, 0.6)",
                borderRadius: 16,
              }}
            >
              画像が選択されていません
            </div>
          )}
        </div>

        <input
          ref={galleryRef}
          type="file"
          accept="image/*"
          onChange={pick}
          hidden
        />
        <input
          ref={cameraRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={pick}
          hidden
        />

        <div className="grid grid-cols-2 gap-3 mt-3">
          <Button
            disabled={scanning}
            onClick={() => galleryRef.current?.click()}
          >
            画像を選ぶ
          </Button>
          <Button
            disabled={scanning}
            onClick={() => cameraRef.current?.click()}
          >
            撮影する
          </Button>
        </div>

        {/* 状態表示 */}
        <div aria-live="polite">
          {scanning && (
            <p className="m-0 mt-3 text-sm text-muted">読み取り中です…</p>
          )}
          {status === "error" && (
            <p
              role="alert"
              className="m-0 mt-3 text-xs"
              style={{ color: "#c0392b" }}
            >
              {message}
            </p>
          )}
        </div>

        {/* 読み取り結果 */}
        {status === "done" && (
          <section className="mt-3" aria-label="読み取り結果">
            <h3 className="m-0 text-sm font-bold text-navy">読み取り結果</h3>
            <p className="m-0 mt-1 text-xs text-muted">
              反映後にフォームで修正できます。
            </p>
            <div className="mt-2">
              {LABELS.map(({ key, label }) => {
                const value = display(result, key);
                return (
                  <div
                    key={key}
                    className="flex justify-between items-center py-2"
                    style={{
                      borderBottom: "1px solid rgba(18,56,77,0.08)",
                      gap: 16,
                    }}
                  >
                    <span className="text-sm text-muted">{label}</span>
                    <span
                      className={`text-sm ${
                        value ? "font-bold" : "text-muted"
                      }`}
                      style={{ textAlign: "right" }}
                    >
                      {value || "読み取れませんでした"}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* アクション */}
        <div className="flex gap-3 mt-3">
          <Button disabled={scanning} onClick={onClose}>
            キャンセル
          </Button>
          {status === "done" ? (
            <Button style={{ flex: 1 }} onClick={apply}>
              フォームに反映
            </Button>
          ) : (
            <Button
              style={{ flex: 1 }}
              disabled={!file || scanning}
              onClick={scan}
            >
              {status === "error" && file ? "もう一度読み取る" : "読み取る"}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
