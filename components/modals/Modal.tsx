"use client";
import { FiX } from "react-icons/fi";
import { useId, useState } from "react";

import useDialog from "@/hook/useDialog";
import Button from "@/components/Button";

interface ModalProps {
  isOpen?: boolean;
  onClose: () => void;
  onSubmit?: () => void;
  title?: string;
  body?: React.ReactElement;
  footer?: React.ReactElement;
  actionLabel?: string; // Leave out for windows without a main button
  disabled?: boolean;
  secondaryAction?: () => void;
  secondaryLabel?: string;
  progress?: number;
}

const Dialog: React.FC<ModalProps> = ({
  onClose,
  onSubmit,
  title,
  body,
  footer,
  actionLabel,
  disabled,
  secondaryAction,
  secondaryLabel,
  progress,
}) => {
  const titleId = useId();
  const [closing, setClosing] = useState(false);

  const close = () => {
    if (disabled || closing) return;
    setClosing(true);
    setTimeout(onClose, 200);
  };

  const { panel, onKeyDown } = useDialog<HTMLFormElement>(close);

  const submitButton = actionLabel && (
    <Button type="submit" disabled={disabled} label={actionLabel} />
  );

  return (
    <div
      className={`fixed inset-0 z-50 flex animate-fade items-end justify-center bg-black/50 transition-opacity duration-200 md:items-center md:p-6 ${
        closing ? "opacity-0" : ""
      }`}
      onMouseDown={(e) => e.target === e.currentTarget && close()}
    >
      <form
        ref={panel}
        role="dialog"
        aria-modal
        aria-labelledby={titleId}
        tabIndex={-1}
        noValidate
        onKeyDown={onKeyDown}
        onSubmit={(e) => {
          e.preventDefault();
          if (!disabled) onSubmit?.();
        }}
        className={`flex max-h-[92dvh] w-full animate-sheet flex-col rounded-t-[32px] bg-white shadow-panel outline-hidden transition duration-200 md:max-w-[568px] md:rounded-[32px] ${
          closing ? "translate-y-12 opacity-0" : ""
        }`}
      >
        <header className="relative flex h-16 shrink-0 items-center justify-center border-b border-neutral-200">
          <button
            type="button"
            aria-label="Close"
            onClick={close}
            className="absolute left-3 flex size-11 items-center justify-center rounded-full transition hover:bg-neutral-100"
          >
            <FiX size={20} />
          </button>
          <h2 id={titleId} className="font-semibold">
            {title}
          </h2>
        </header>
        <div className="flex-1 overflow-y-auto p-6">
          {body}
          {footer && (
            <div className="mt-4 flex flex-col gap-4">
              {submitButton}
              {footer}
            </div>
          )}
        </div>
        <footer className={footer || !actionLabel ? "hidden" : "shrink-0"}>
          {progress !== undefined ? (
            <div className="h-1 bg-neutral-200">
              <div
                className="h-full origin-left bg-ink transition-transform duration-300"
                style={{ transform: `scaleX(${progress})` }}
              />
            </div>
          ) : (
            <hr className="border-neutral-200" />
          )}
          <div className="flex items-center gap-4 px-6 py-4">
            {secondaryAction && secondaryLabel && (
              <Button
                outline
                disabled={disabled}
                label={secondaryLabel}
                onClick={secondaryAction}
              />
            )}
            {!footer && submitButton}
          </div>
        </footer>
      </form>
    </div>
  );
};

const Modal: React.FC<ModalProps> = (props) =>
  props.isOpen ? <Dialog {...props} /> : null;

export default Modal;
