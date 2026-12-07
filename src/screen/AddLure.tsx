import { useEffect, useState, type FormEvent } from "react";
import "../css/addLure.css";
import Button from "../component/Button";
import { useNavigate } from "react-router-dom";
import Input from "../component/Input";
import { addLure } from "../lib/lureStorage";
import {
  FISH,
  MAKERS,
  TYPES,
  getColorCandidates,
} from "../constants/lureOptions";
import ImageLeadingDialog from "../component/ImageLeadingDialog";
import { readPackage } from "../lib/ocrService";
import { parseProduct } from "../lib/productParser";

type LureType = (typeof TYPES)[number];

export type Lure = {
  id: string;
  name: string;
  maker: string;
  type: LureType | "";
  weight: string;
  colorName: string;
  fish: string[];
  memo: string;
};

type FormState = Omit<Lure, "id">;

const emptyForm: FormState = {
  name: "",
  maker: "",
  type: "",
  weight: "",
  colorName: "",
  fish: [],
  memo: "",
};

const CARD =
  "bg-white-75 border border-white rounded-2xl shadow-soft backdrop-blur";

type Props = {
  /** 追加時に呼ばれます。API 保存などはここに差し込んでください。 */
  onAdd?: (lure: Lure) => void;
};

export default function AddLure({ onAdd }: Props) {
  const [form, setForm] = useState<FormState>(emptyForm);
  const [error, setError] = useState("");
  // 追加したルアー欄に表示用
  const [lures, setLures] = useState<Lure[]>([]);
  const [toast, setToast] = useState(false);
  const [isScanDialogOpen, setScanDialogOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(false), 1800);
    return () => clearTimeout(t);
  }, [toast]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const toggleFish = (name: string) =>
    set(
      "fish",
      form.fish.includes(name)
        ? form.fish.filter((x) => x !== name)
        : [...form.fish, name],
    );

  const reset = () => {
    setForm(emptyForm);
    setError("");
  };

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const name = form.name.trim();
    if (!name) {
      setError("ルアー名を入力してください。");
      return;
    }
    const lure: Lure = {
      ...form,
      id: crypto.randomUUID(),
      name,
      maker: form.maker.trim(),
      colorName: form.colorName.trim(),
      memo: form.memo.trim(),
    };
    setLures((l) => [lure, ...l]);
    addLure(lure);
    onAdd?.(lure);
    reset();
    setToast(true);
  };

  const meta = [form.type || "タイプ未選択", form.weight && `${form.weight}g`]
    .filter(Boolean)
    .join(" ／ ");

  const colorCandidates = getColorCandidates(form.maker);

  return (
    <div className="lure-add min-h-screen bg-sky font-sans text-ink">
      <main className="max-w-768 mx-auto px-5 py-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="m-0 text-3xl font-bold text-navy tracking-wide">
              ルアーを追加
            </h1>
            <p className="mt-1 text-sm text-muted">
              タックルボックスに入れるルアーの情報を登録します。
            </p>
          </div>
          <Button onClick={() => setScanDialogOpen(true)}>
            画像から読み取る
          </Button>
          <Button
            onClick={() => {
              navigate(-1);
              setLures([]);
            }}
          >
            ← 戻る
          </Button>
        </div>

        <div
          className={`${CARD} flex items-center gap-3 p-3 mt-6`}
          aria-hidden="true"
        >
          <svg className="lure-icon" viewBox="0 0 96 44">
            <path
              d="M6 24 C20 6 62 4 86 20 C90 23 90 26 86 28 C62 42 20 42 6 24Z"
              fill="#9bddf7"
              stroke="#0b2e42"
              strokeOpacity=".4"
              strokeWidth="2"
            />
            <circle
              cx="70"
              cy="21"
              r="4"
              fill="#fff"
              stroke="#0b2e42"
              strokeWidth="1.5"
            />
            <circle cx="70" cy="21" r="1.6" fill="#0b2e42" />
            <path
              d="M6 24 L0 18 M6 24 L0 30"
              stroke="#4db5e6"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
          <div>
            <b className="text-navy">{form.name.trim() || "名前未入力"}</b>
            <div className="text-xs text-muted">{meta}</div>
          </div>
        </div>

        <form onSubmit={submit} noValidate className={`${CARD} p-3 mt-3 form`}>
          <Input
            label="ルアー名"
            required
            type="text"
            placeholder="例: ラパラ カウントダウン CD7"
            autoComplete="off"
            value={form.name}
            onChange={(e) => set("name", e.target.value)}
            error={error}
          />

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="メーカー"
              type="text"
              placeholder="例: ラパラ"
              autoComplete="off"
              list="lure-makers"
              value={form.maker}
              onChange={(e) => set("maker", e.target.value)}
            />
            <datalist id="lure-makers">
              {MAKERS.map((maker) => (
                <option value={maker} key={maker} />
              ))}
            </datalist>
            <Input
              label="重さ (g)"
              type="number"
              inputMode="decimal"
              min="0"
              placeholder="7"
              value={form.weight}
              onChange={(e) => set("weight", e.target.value)}
            />
          </div>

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
                  <span className="rounded-full text-sm font-medium">{t}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <Input
            label="カラー"
            type="text"
            placeholder="例: チャートバック"
            autoComplete="off"
            list="lure-colors"
            value={form.colorName}
            onChange={(e) => set("colorName", e.target.value)}
          />
          <datalist id="lure-colors">
            {colorCandidates.map((color) => (
              <option value={color} key={color} />
            ))}
          </datalist>

          <fieldset className="field">
            <legend className="text-sm font-bold">
              ターゲット（複数選べます）
            </legend>
            <div className="chips">
              {FISH.map((t) => (
                <label className="chip" key={t}>
                  <input
                    type="checkbox"
                    checked={form.fish.includes(t)}
                    onChange={() => toggleFish(t)}
                  />
                  <span className="rounded-full text-sm font-medium">{t}</span>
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

          <div className="flex gap-3 mt-2">
            <Button variant="danger" onClick={reset}>
              クリア
            </Button>
            <Button type="submit" className="grow">
              ルアーを追加
            </Button>
          </div>
        </form>
        <h2 className="mt-6 text-navy">
          追加したルアー{" "}
          <span className="text-sm text-muted font-medium">
            {lures.length ? `${lures.length}件` : ""}
          </span>
        </h2>
        {lures.length === 0 ? (
          <div className={`${CARD} p-3 text-sm text-muted empty`}>
            まだ登録がありません。上のフォームから最初の1個を追加しましょう。
          </div>
        ) : (
          lures.map((l) => (
            <div
              className={`${CARD} flex items-center gap-3 p-3 mt-2`}
              key={l.id}
            >
              <div className="item-text">
                <b className="text-navy">{l.name}</b>
                <div className="text-xs text-muted">
                  {[l.maker, l.type, l.colorName, l.weight && `${l.weight}g`]
                    .filter(Boolean)
                    .join(" ／ ")}
                </div>
              </div>
              <Button
                variant="danger"
                className="lure-del"
                aria-label={`${l.name}を削除`}
                onClick={() =>
                  setLures((all) => all.filter((x) => x.id !== l.id))
                }
              >
                削除
              </Button>
            </div>
          ))
        )}

        <div
          className={`toast bg-gradient-sky text-navy font-bold text-sm rounded-full${
            toast ? " on" : ""
          }`}
          role="status"
        >
          追加しました
        </div>
        {isScanDialogOpen && (
          <div onClick={() => setScanDialogOpen(false)}>
            <ImageLeadingDialog
              open={isScanDialogOpen}
              onClose={() => setScanDialogOpen(false)}
              onScan={async (file) => {
                console.log("scan:::", file);
                const ocr = await readPackage(file);
                console.log("ocr:::", ocr);
                const product = parseProduct(ocr.text);
                console.log("product:::", product);
                return {
                  name: product.name,
                  maker: product.maker,
                  weight: product.weight,
                  colorName: product.colorName,
                };
              }}
              onApply={(r) => setForm((f) => ({ ...f, ...r }))}
            />
          </div>
        )}
      </main>
    </div>
  );
}
