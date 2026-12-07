import { useState, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Button from "../component/Button";
import { loadLures, saveLures } from "../lib/lureStorage";
import { TYPE_IMAGE } from "../lib/lureImage";
import ConfirmDialog from "../component/ConfirmDialog";
import Input from "../component/Input";
import type { Lure } from "./AddLure";
import {
  FISH,
  getColorCandidates,
  MAKERS,
  TYPES,
} from "../constants/lureOptions";

type FormState = Omit<Lure, "id">;

const CARD =
  "bg-white-75 border border-white rounded-2xl shadow-soft backdrop-blur";

function LureIcon() {
  return (
    <svg
      viewBox="0 0 120 48"
      className="w-full"
      style={{ height: 160 }}
      role="img"
      aria-label="ルアー"
    >
      <path
        d="M14 26c14-16 58-18 86-4l8 4-8 4c-28 14-72 12-86-4z"
        fill="#9BDDF7"
      />
      <circle cx="34" cy="24" r="3" fill="#12384D" />
      <path d="M60 38l-4 8M84 36l4 8" stroke="#7FA0B3" strokeWidth="2" />
    </svg>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div
      className="flex justify-between items-center py-2"
      style={{
        borderBottom: "1px solid rgba(18,56,77,0.08)",
        gap: 16,
      }}
    >
      <span className="text-sm text-muted">{label}</span>
      <span className="text-sm font-bold" style={{ textAlign: "right" }}>
        {value || "—"}
      </span>
    </div>
  );
}

export default function LureDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [lures, setLures] = useState(loadLures);
  const [confirming, setConfirming] = useState(false);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState<FormState>({
    name: "",
    maker: "",
    type: "",
    weight: "",
    colorName: "",
    fish: [],
    memo: "",
  });

  const lure = lures.find((l) => l.id === id);

  // 編集開始
  const startEdit = () => {
    if (!lure) return;

    setForm({
      name: lure.name,
      maker: lure.maker,
      type: lure.type,
      weight: lure.weight,
      colorName: lure.colorName,
      fish: [...lure.fish],
      memo: lure.memo,
    });

    setError("");
    setEditing(true);
  };

  // フォーム更新
  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  // ターゲット切り替え
  const toggleFish = (name: string) => {
    set(
      "fish",
      form.fish.includes(name)
        ? form.fish.filter((f) => f !== name)
        : [...form.fish, name],
    );
  };

  // 編集保存
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!lure) return;

    const name = form.name.trim();

    if (!name) {
      setError("ルアー名を入力してください。");
      return;
    }

    const updated: Lure = {
      ...form,
      id: lure.id,
      name,
      maker: form.maker.trim(),
      weight: form.weight.trim(),
      colorName: form.colorName.trim(),
      memo: form.memo.trim(),
    };

    const next = lures.map((l) => (l.id === lure.id ? updated : l));

    setLures(next);
    saveLures(next);

    setEditing(false);
    setError("");
  };

  // 削除
  const remove = () => {
    if (!lure) return;

    const next = lures.filter((l) => l.id !== lure.id);

    setLures(next);
    saveLures(next);

    navigate("/", { replace: true });
  };

  // 見つからない場合
  if (!lure) {
    return (
      <div className="min-h-screen bg-sky font-sans text-ink">
        <main className="max-w-768 mx-auto px-5 py-6">
          <div className={`${CARD} p-3 text-sm text-muted`}>
            このルアーは見つかりませんでした。
            削除されたか、リンクが正しくない可能性があります。
          </div>

          <div className="mt-3">
            <Button onClick={() => navigate("/")}>マイルアーへ戻る</Button>
          </div>
        </main>
      </div>
    );
  }

  const image = lure.type ? TYPE_IMAGE[lure.type] : undefined;

  return (
    <div className="min-h-screen bg-sky font-sans text-ink">
      <main className="max-w-768 mx-auto px-5 py-6">
        {/* ヘッダー */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="m-0 text-3xl font-bold text-navy tracking-wide">
              {editing ? "ルアーを編集" : lure.name}
            </h1>

            <p className="m-0 mt-1 text-sm text-muted">
              {[lure.maker, lure.type].filter(Boolean).join(" ／ ") ||
                "詳細情報"}
            </p>
          </div>

          <Button
            onClick={() => {
              if (editing) {
                setEditing(false);
                setError("");
              } else {
                navigate(-1);
              }
            }}
          >
            {editing ? "キャンセル" : "← 戻る"}
          </Button>
        </div>

        {/* 画像 */}
        <div className={`${CARD} p-3 mt-6`}>
          <div className="px-3 py-2 rounded-xl bg-white-75">
            {image ? (
              <img
                src={image}
                alt={lure.name}
                className="w-full object-cover rounded-xl"
                style={{ height: 200 }}
              />
            ) : (
              <LureIcon />
            )}
          </div>
        </div>

        {editing ? (
          /* 編集フォーム */
          <form onSubmit={submit} className={`${CARD} p-3 mt-3`}>
            <Input
              label="ルアー名"
              required
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              error={error}
            />

            <Input
              label="メーカー"
              value={form.maker}
              onChange={(e) => set("maker", e.target.value)}
              list="detail-lure-makers"
            />
            <datalist id="detail-lure-makers">
              {MAKERS.map((maker) => (
                <option value={maker} key={maker} />
              ))}
            </datalist>

            <Input
              label="重さ (g)"
              type="number"
              inputMode="decimal"
              min="0"
              value={form.weight}
              onChange={(e) => set("weight", e.target.value)}
            />

            {/* タイプ */}
            <fieldset className="field">
              <legend className="text-sm font-bold">タイプ</legend>

              <div className="chips">
                {TYPES.map((t) => (
                  <label className="chip" key={t}>
                    <input
                      type="radio"
                      name="type"
                      value={t}
                      checked={form.type === t}
                      onChange={() => set("type", t)}
                    />
                    <span className="rounded-full text-sm font-medium">
                      {t}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>

            <Input
              label="カラー"
              value={form.colorName}
              onChange={(e) => set("colorName", e.target.value)}
              list="detail-lure-colors"
            />
            <datalist id="detail-lure-colors">
              {getColorCandidates(form.maker).map((color) => (
                <option value={color} key={color} />
              ))}
            </datalist>

            {/* ターゲット */}
            <fieldset className="field">
              <legend className="text-sm font-bold">
                ターゲット（複数選べます）
              </legend>

              <div className="chips">
                {FISH.map((f) => (
                  <label className="chip" key={f}>
                    <input
                      type="checkbox"
                      checked={form.fish.includes(f)}
                      onChange={() => toggleFish(f)}
                    />
                    <span className="rounded-full text-sm font-medium">
                      {f}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>

            <Input
              label="メモ"
              multiline
              placeholder="使い方、釣れた場所、気づいたことなど"
              value={form.memo}
              onChange={(e) => set("memo", e.target.value)}
            />

            <div className="flex gap-3 mt-4">
              <Button
                type="button"
                variant="danger"
                onClick={() => {
                  setEditing(false);
                  setError("");
                }}
              >
                キャンセル
              </Button>

              <Button type="submit" className="grow">
                変更を保存
              </Button>
            </div>
          </form>
        ) : (
          <>
            {/* 基本情報 */}
            <section className={`${CARD} p-3 mt-3`} aria-label="基本情報">
              <h2 className="m-0 text-sm font-bold text-navy">基本情報</h2>

              <Row label="ルアー名" value={lure.name} />
              <Row label="メーカー" value={lure.maker} />
              <Row label="タイプ" value={lure.type} />
              <Row label="重さ" value={lure.weight ? `${lure.weight}g` : ""} />
              <Row label="カラー" value={lure.colorName} />
            </section>

            {/* ターゲット */}
            <section className={`${CARD} p-3 mt-3`} aria-label="ターゲット">
              <h2 className="m-0 text-sm font-bold text-navy">ターゲット</h2>

              {lure.fish.length === 0 ? (
                <p className="m-0 mt-2 text-sm text-muted">未選択</p>
              ) : (
                <div
                  className="mt-2"
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: 8,
                  }}
                >
                  {lure.fish.map((f) => (
                    <span
                      key={f}
                      className="bg-gradient-sky text-navy text-sm font-medium rounded-full"
                      style={{ padding: "4px 12px" }}
                    >
                      {f}
                    </span>
                  ))}
                </div>
              )}
            </section>

            {/* メモ */}
            <section className={`${CARD} p-3 mt-3`} aria-label="メモ">
              <h2 className="m-0 text-sm font-bold text-navy">メモ</h2>

              <p
                className="m-0 mt-2 text-sm"
                style={{
                  whiteSpace: "pre-wrap",
                  lineHeight: 1.7,
                }}
              >
                {lure.memo || "メモはありません。"}
              </p>
            </section>

            {/* 編集ボタン */}
            <div className="mt-6">
              <Button onClick={startEdit}>✏️ ルアー情報を編集</Button>
            </div>

            {/* 削除 */}
            <div className="mt-3">
              {confirming ? (
                <ConfirmDialog
                  title={`「${lure.name}」を削除しますか？`}
                  onConfirm={remove}
                  onCancel={() => setConfirming(false)}
                />
              ) : (
                <Button variant="danger" onClick={() => setConfirming(true)}>
                  このルアーを削除
                </Button>
              )}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
