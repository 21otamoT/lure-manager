import { useMemo, useRef, useState, type ChangeEvent } from "react";
import { useNavigate } from "react-router-dom";
import Button from "../component/Button";
import { loadLures, saveLures } from "../lib/lureStorage";
import Input from "../component/Input";
import { TYPE_IMAGE } from "../lib/lureImage";
import ConfirmDialog from "../component/ConfirmDialog";
import type { Lure } from "../types/lure";
import { downloadBackup, mergeLures, readBackup } from "../lib/lureBackup";
import HamburgerMenu from "../component/HamburgerMenu";

function LureIcon() {
  return (
    <svg
      viewBox="0 0 120 48"
      className="w-full h-185"
      role="img"
      aria-label="ルアー"
    >
      <path
        d="M14 26c14-16 58-18 86-4l8 4-8 4c-28 14-72 12-86-4z"
        fill={"#9BDDF7"}
      />
      <circle cx="34" cy="24" r="3" fill="#12384D" />
      <path d="M60 38l-4 8M84 36l4 8" stroke="#7FA0B3" strokeWidth="2" />
    </svg>
  );
}
function LureImage({ image, name }: { image: string; name: string }) {
  return (
    <img
      src={image}
      alt={name}
      className="w-full h-185 object-cover rounded-xl"
    />
  );
}

// 全角/半角・大文字/小文字の違いを吸収して比較する
const norm = (s: string) => s.normalize("NFKC").toLowerCase().trim();

export default function Home() {
  const [lures, setLures] = useState(loadLures);
  const [keyword, setKeyword] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [makerFilter, setMakerFilter] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<Lure | null>(null);
  // ルアーバックアップ用
  const [pendingImport, setPendingImport] = useState<Lure[] | null>(null);
  const [backupMessage, setBackupMessage] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  const remove = (id: string) => {
    const next = lures.filter((l) => l.id !== id);
    setLures(next);
    saveLures(next);
  };

  // 登録済みルアーから選択肢を作る
  const typeOptions = useMemo(
    () => [...new Set(lures.map((l) => l.type).filter(Boolean))],
    [lures],
  );
  const makerOptions = useMemo(
    () => [...new Set(lures.map((l) => l.maker).filter(Boolean))],
    [lures],
  );

  // 絞り込み
  const filtered = useMemo(() => {
    const word = norm(keyword).split(/\s+/).filter(Boolean);
    return lures.filter((lure) => {
      if (typeFilter && lure.type !== typeFilter) return false;
      if (makerFilter && lure.maker !== makerFilter) return false;
      // スペース区切りで AND 検索（名前・メーカー・カラー・メモが対象）
      const target = norm(
        [lure.name, lure.maker, lure.colorName, lure.memo].join(" "),
      );
      return word.every((w) => target.includes(w));
    });
  }, [lures, keyword, typeFilter, makerFilter]);

  const isFiltering = keyword || typeFilter || makerFilter;
  const clearFilters = () => {
    setKeyword("");
    setTypeFilter("");
    setMakerFilter("");
  };

  //ファイル読み込み
  const onPickFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // 同じファイルを再選択できるように
    if (!file) return;
    try {
      setPendingImport(await readBackup(file));
      setBackupMessage("");
    } catch (err) {
      setBackupMessage(
        err instanceof Error ? err.message : "読み込みに失敗しました。",
      );
    }
  };

  //復元
  const applyImport = () => {
    if (!pendingImport) return;
    const next = mergeLures(lures, pendingImport);
    setLures(next);
    saveLures(next);
    setPendingImport(null);
    setBackupMessage(`${pendingImport.length}件を復元しました。`);
  };

  const onBackup = async () => {
    setBackupMessage("");
    try {
      if (!(await downloadBackup(lures))) return; // キャンセル
    } catch {
      setBackupMessage("バックアップの保存に失敗しました。");
      return;
    }
    setBackupMessage(
      "バックアップを保存しました。端末が壊れたときに備えて、Googleドライブなどにも保存しておいてください。",
    );
  };

  return (
    <div className="min-h-screen bg-sky font-sans text-ink">
      <section className="max-w-768 mx-auto px-5 py-6">
        <header>
          <div className="flex justify-between items-center">
            <div>
              <h1 className="m-0 text-3xl font-bold tracking-wide">
                マイルアー
              </h1>
              <p className="m-0 mt-1 text-sm text-muted">
                {isFiltering
                  ? `${filtered.length} / ${lures.length}個`
                  : `${lures.length}個`}
              </p>
            </div>
            <div className="flex gap-3 items-center">
              <Button onClick={() => navigate("/add")}>+ 追加</Button>
              <HamburgerMenu
                items={[
                  {
                    label: "バックアップ",
                    disabled: lures.length === 0,
                    onClick: () => onBackup(),
                  },
                  {
                    label: "復元",
                    onClick: () => fileRef.current?.click(),
                  },
                ]}
              />
            </div>
          </div>
        </header>
        {backupMessage && (
          <div
            className="bg-white-75 border border-white rounded-2xl shadow-soft backdrop-blur p-3 mt-3 flex justify-between items-center gap-3"
            role="status"
          >
            <p className="m-0 text-sm basis-70">{backupMessage}</p>
            <Button onClick={() => setBackupMessage("")} className="basis-30">
              閉じる
            </Button>
          </div>
        )}

        {/* 絞り込み */}
        {lures.length > 0 && (
          <div className="filter mt-6">
            <Input
              label="キーワード検索"
              type="search"
              placeholder="名前・メーカー・カラーで検索"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              aria-label="キーワード検索"
            />
            <div className="grid grid-cols-2 gap-3 mt-2">
              <select
                className="filter-input"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                aria-label="タイプで絞り込み"
              >
                <option value="">すべてのタイプ</option>
                {typeOptions.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              <select
                className="filter-input"
                value={makerFilter}
                onChange={(e) => setMakerFilter(e.target.value)}
                aria-label="メーカーで絞り込み"
              >
                <option value="">すべてのメーカー</option>
                {makerOptions.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            {isFiltering && (
              <Button
                type="button"
                className="text-xs text-accent mt-2"
                onClick={clearFilters}
              >
                絞り込みをクリア
              </Button>
            )}
          </div>
        )}

        <main className="mt-6">
          {filtered.length === 0 ? (
            <p className="text-sm text-muted">
              まだルアーがありません。「＋ 追加」から登録してください。
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              {filtered.map((lure) => (
                <div
                  key={lure.id}
                  className="lure-card p-3 rounded-2xl border border-white bg-white-55 backdrop-blur shadow-soft"
                  onClick={() => navigate(`/lure/${lure.id}`)}
                >
                  <div className="lure-card-thumb rounded-xl bg-white-75">
                    {lure.type &&
                    lure.type !== "その他" &&
                    TYPE_IMAGE[lure.type] ? (
                      <LureImage
                        image={TYPE_IMAGE[lure.type]}
                        name={lure.name}
                      />
                    ) : (
                      <LureIcon />
                    )}
                  </div>
                  <p className="lure-card-name m-0 mt-3 text-sm font-bold">
                    {lure.name}
                  </p>
                  <p className="lure-card-sub m-0 text-xs text-muted">
                    {[lure.type, lure.colorName].filter(Boolean).join(" ／ ") ||
                      "—"}
                  </p>
                  {/* mt-auto で常にカード下端に揃える */}
                  <div className="flex justify-between items-center mt-auto pt-2">
                    <p className="m-0 text-xs font-bold text-accent">
                      {lure.weight ? `${lure.weight}g` : ""}
                    </p>
                    <Button
                      variant="danger"
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeleteTarget(lure);
                      }}
                    >
                      削除
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>
        {/* バックアップ */}
        <section className="mt-6">
          <div className="flex gap-3">
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              style={{ display: "none" }}
              onChange={onPickFile}
            />
          </div>
        </section>
        {pendingImport && (
          <ConfirmDialog
            modal
            title={`${pendingImport.length}件のルアーを復元しますか？`}
            description="同じIDのルアーは上書きされ、新しいものは追加されます。既存のデータは削除されません。"
            confirmLabel="復元する"
            onConfirm={applyImport}
            onCancel={() => setPendingImport(null)}
          />
        )}

        {deleteTarget && (
          <ConfirmDialog
            modal
            title={`「${deleteTarget.name}」を削除しますか？`}
            onConfirm={() => {
              remove(deleteTarget.id);
              setDeleteTarget(null);
            }}
            onCancel={() => setDeleteTarget(null)}
          />
        )}
      </section>
    </div>
  );
}
