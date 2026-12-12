import { Fragment, useEffect, useId, useRef, useState } from "react";

export type MenuItem = {
  label: string;
  onClick: () => void;
  disabled?: boolean;
};

type Props = {
  items: MenuItem[];
};

export default function HamburgerMenu({ items }: Props) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  // 外側クリック・Escapeキーで閉じる
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="hamburger">
      <button
        type="button"
        className={`hamburger-btn bg-white-75 border border-white shadow-soft backdrop-blur ${
          open ? "hamburger-btn-open" : ""
        }`}
        aria-label="メニュー"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((o) => !o)}
      >
        <span />
        <span />
        <span />
      </button>

      {open && (
        <div
          id={menuId}
          role="menu"
          className="hamburger-menu bg-white-75 border border-sky rounded-2xl shadow-soft backdrop-blur"
        >
          {items.map((item, i) => (
            <Fragment key={item.label}>
              {i > 0 && <div className="hamburger-divider" role="separator" />}
              <button
                type="button"
                role="menuitem"
                className="hamburger-item text-sm font-medium"
                disabled={item.disabled}
                onClick={() => {
                  setOpen(false);
                  item.onClick();
                }}
              >
                {item.label}
              </button>
            </Fragment>
          ))}
        </div>
      )}
    </div>
  );
}
