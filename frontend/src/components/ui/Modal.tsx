"use client";

import { FormEvent, ReactNode, useEffect } from "react";

type ModalProps = {
  open: boolean;
  title: string;
  onClose: () => void;
  onSubmit?: (e: FormEvent<HTMLFormElement>) => void;
  children: ReactNode;
  wide?: boolean;
  footer?: ReactNode;
};

export function Modal({ open, title, onClose, onSubmit, children, wide, footer }: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={`modal${wide ? " modal-wide tree-modal" : ""}`} role="dialog" aria-modal="true">
        <div className="modal-head">
          <h2>{title}</h2>
          <button type="button" className="btn ghost" onClick={onClose}>
            بستن
          </button>
        </div>
        {onSubmit ? (
          <form className="modal-body" onSubmit={onSubmit}>
            {children}
            <div className="modal-foot">
              <button type="button" className="btn ghost" onClick={onClose}>
                انصراف
              </button>
              <button type="submit" className="btn primary">
                ذخیره
              </button>
            </div>
          </form>
        ) : (
          <>
            <div className="modal-body">{children}</div>
            {footer}
          </>
        )}
      </div>
    </div>
  );
}
