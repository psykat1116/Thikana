"use client";
import { FiCheck, FiX } from "react-icons/fi";
import { resolveValue, toast, Toaster, type Toast } from "react-hot-toast";
import { useMediaQuery } from "usehooks-ts";

const Message = ({ item }: { item: Toast }) => {
  const isError = item.type === "error";
  return (
    <div
      className={`flex w-[calc(100vw-2rem)] animate-toast items-center gap-3 rounded-2xl border border-line bg-white py-2 pl-4 pr-2 text-sm font-medium text-ink shadow-panel transition duration-200 md:w-96 ${
        item.visible ? "" : "translate-y-2 opacity-0"
      }`}
    >
      <span
        aria-hidden
        className={`flex size-7 shrink-0 items-center justify-center rounded-full text-base font-bold text-white ${
          isError ? "bg-brand-strong" : "bg-ink"
        }`}
      >
        {isError ? "!" : <FiCheck size={16} strokeWidth={3} />}
      </span>
      <div {...item.ariaProps} className="min-w-0 flex-1 break-words py-1.5">
        {resolveValue(item.message, item)}
      </div>
      <button
        type="button"
        aria-label="Dismiss"
        onClick={() => toast.dismiss(item.id)}
        className="flex size-11 shrink-0 items-center justify-center rounded-full text-muted transition hover:bg-surface hover:text-ink"
      >
        <FiX size={18} aria-hidden />
      </button>
    </div>
  );
};

const ToasterProvider = () => {
  const isWide = useMediaQuery("(min-width: 768px)", {
    initializeWithValue: false,
  });
  return (
    <Toaster
      position={isWide ? "bottom-left" : "bottom-center"}
      containerClassName="print:hidden"
      containerStyle={
        isWide
          ? { inset: 24 }
          : // Above the bar at the bottom, or the button of an open window
            { bottom: "calc(5.5rem + env(safe-area-inset-bottom))" }
      }
      toastOptions={{
        removeDelay: 200,
        success: { duration: 3000 },
        error: { duration: 5000 },
      }}
    >
      {(item) => <Message item={item} />}
    </Toaster>
  );
};

export default ToasterProvider;
