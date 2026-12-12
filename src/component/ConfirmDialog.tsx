import Button from "./Button";

const CARD =
  "bg-white-75 border border-white rounded-2xl shadow-soft backdrop-blur";

type Props = {
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  /** true: 画面中央のオーバーレイ表示 / false: その場にインライン表示 */
  modal?: boolean;
};

export default function ConfirmDialog({
  title,
  description = "この操作は元に戻せません。",
  confirmLabel = "削除する",
  cancelLabel = "キャンセル",
  onConfirm,
  onCancel,
  modal = false,
}: Props) {
  const dialog = (
    <div
      className={`${CARD} p-3`}
      role="alertdialog"
      aria-modal={modal || undefined}
      aria-label={title}
      onClick={(e) => e.stopPropagation()}
    >
      <p className="m-0 text-sm font-bold text-center">{title}</p>
      <p className="m-0 mt-1 text-xs text-muted text-center">{description}</p>
      <div className="flex justify-around gap-3 mt-3">
        <Button onClick={onCancel}>{cancelLabel}</Button>
        <Button variant="danger" onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </div>
    </div>
  );

  if (!modal) return dialog;

  return (
    <div
      onClick={(e) => {
        e.stopPropagation();
        onCancel();
      }}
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
      <div style={{ width: "100%", maxWidth: 360 }}>{dialog}</div>
    </div>
  );
}
