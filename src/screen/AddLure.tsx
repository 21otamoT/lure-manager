import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import "../css/addLure.css";
import Button from "../component/Button";
import { useNavigate } from "react-router-dom";
import Input from "../component/Input";
import { addLure } from "../lib/lureStorage";
import { CARD, FISH, TYPES } from "../constants/lureOptions";
import type { Lure } from "../types/lure";
import { scanLurePackage, wakeUpServer } from "../lib/lureScan";

type FormState = Omit<Lure, "id">;

const emptyForm: FormState = {
  name: "",
  maker: "",
  type: "",
  weight: "",
  colorName: "",
  fish: [],
  memo: "",
  favorite: false,
};

type Props = {
  /** 追加時に呼ばれます。API 保存などはここに差し込んでください。 */
  onAdd?: (lure: Lure) => void;
};

export default function AddLure({ onAdd }: Props) {
  const [form, setForm] = useState<FormState>(emptyForm);
  const [error, setError] = useState("");
  // 追加したルアー欄に表示用
  // const [lures, setLures] = useState<Lure[]>([]);
  const [toast, setToast] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [scanMessage, setScanMessage] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  // 画面を開いたらサーバーを先に起こしておく
  useEffect(() => {
    wakeUpServer();
  }, []);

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
    // setLures((l) => [lure, ...l]);
    addLure(lure);
    onAdd?.(lure);
    reset();
    setToast(true);
  };

  const meta = [form.type || "タイプ未選択", form.weight && `${form.weight}g`]
    .filter(Boolean)
    .join(" ／ ");

  const onPickImage = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // 同じ写真を再選択できるように
    if (!file) return;

    setScanning(true);
    setScanMessage("");
    try {
      const r = await scanLurePackage(file);
      // 入力済みの欄は上書きせず、空欄だけ埋める
      setForm((f) => ({
        ...f,
        name: f.name || r.name,
        maker: f.maker || r.maker,
        colorName: f.colorName || r.colorName,
        weight: f.weight || r.weight,
        type: f.type || r.type,
      }));
      setError(""); // 名前未入力のエラー表示が残っていれば消す
      setScanMessage(
        "読み取りました。内容を確認して、違うところは直してください。",
      );
    } catch (err) {
      setScanMessage(
        err instanceof Error ? err.message : "読み取りに失敗しました。",
      );
    } finally {
      setScanning(false);
    }
  };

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
          <Button
            onClick={() => {
              navigate(-1);
              // setLures([]);
            }}
          >
            ← 戻る
          </Button>
        </div>

        <div className="mt-6">
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            style={{ display: "none" }}
            onChange={onPickImage}
          />
          <Button
            className="w-full"
            disabled={scanning}
            onClick={() => fileRef.current?.click()}
          >
            {scanning
              ? "読み取り中…（初回は少し時間がかかります）"
              : "📷 パッケージから読み取る"}
          </Button>
          {scanMessage && (
            <p className="m-0 mt-2 text-xs text-muted" role="status">
              {scanMessage}
            </p>
          )}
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
              value={form.maker}
              onChange={(e) => set("maker", e.target.value)}
            />
            <Input
              label="重さ (g)"
              type="number"
              inputMode="decimal"
              min="0"
              placeholder=""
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
            value={form.colorName}
            onChange={(e) => set("colorName", e.target.value)}
          />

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
        {/* <h2 className="mt-6 text-navy">
          追加したルアー{" "}
          <span className="text-sm text-muted font-medium">
            {lures.length ? `${lures.length}件` : ""}
          </span>
        </h2> */}
        {/* {lures.length === 0 ? (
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
        )} */}

        <div
          className={`toast bg-gradient-sky text-navy font-bold text-sm rounded-full${
            toast ? " on" : ""
          }`}
          role="status"
        >
          追加しました
        </div>
      </main>
    </div>
  );
}
