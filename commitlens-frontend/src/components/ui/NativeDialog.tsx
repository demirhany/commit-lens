"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

interface NativeDialogProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  subtitle?: ReactNode;
  children: ReactNode;
  className?: string;
  size?: "sm" | "md" | "lg";
  /**
   * Controls dismissal behavior:
   * - "any": Esc, back gesture, and clicking outside backdrop
   * - "closerequest": Esc and back gesture only
   * - "none": Developer-controlled close only (e.g. while submitting)
   */
  closedBy?: "any" | "closerequest" | "none";
  /** Prevents dismissing while an async mutation is in flight */
  preventClose?: boolean;
}

const SIZE_MAP = {
  sm: "w-[min(28rem,calc(100vw-2rem))]",
  md: "w-[min(34rem,calc(100vw-2rem))]",
  lg: "w-[min(42rem,calc(100vw-2rem))]",
};

export function NativeDialog({
  open,
  onClose,
  title,
  subtitle,
  children,
  className,
  size = "md",
  closedBy = "any",
  preventClose = false,
}: NativeDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const effectiveClosedBy = preventClose ? "none" : closedBy;

  // Sync React `open` state with native top-layer showModal() / close()
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Intercept cancel (Esc) when preventClose is true, and sync close events
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleCancel = (e: Event) => {
      if (preventClose) {
        e.preventDefault();
      }
    };

    const handleClose = () => {
      dialog.returnValue = "";
      onClose();
    };

    dialog.addEventListener("cancel", handleCancel);
    dialog.addEventListener("close", handleClose);
    return () => {
      dialog.removeEventListener("cancel", handleCancel);
      dialog.removeEventListener("close", handleClose);
    };
  }, [onClose, preventClose]);

  // Progressive fallback for light-dismiss when browser lacks HTMLDialogElement.prototype.closedBy
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !open || effectiveClosedBy !== "any") return;
    if (
      typeof HTMLDialogElement !== "undefined" &&
      "closedBy" in HTMLDialogElement.prototype
    ) {
      return;
    }

    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };

    let pressedOutside = false;
    const onPointerDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) {
        dialog.close();
      }
    };

    dialog.addEventListener("pointerdown", onPointerDown);
    dialog.addEventListener("pointerup", onPointerUp);
    return () => {
      dialog.removeEventListener("pointerdown", onPointerDown);
      dialog.removeEventListener("pointerup", onPointerUp);
    };
  }, [open, effectiveClosedBy]);

  if (!open) return null;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...({ closedby: effectiveClosedBy } as Record<string, string>)}
      className={cn(
        "native-modal-dialog animate-in fade-in-0 zoom-in-95 duration-200",
        SIZE_MAP[size],
        className
      )}
    >
      <div className="flex max-h-[calc(100vh-2rem)] flex-col overflow-hidden rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-zinc-200 dark:border-zinc-800 px-6 py-4">
          <div className="min-w-0 flex-1">
            <h1
              id={titleId}
              className="text-base font-semibold tracking-tight text-zinc-900 dark:text-zinc-100"
            >
              {title}
            </h1>
            {subtitle && (
              <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              if (!preventClose) onClose();
            }}
            disabled={preventClose}
            aria-label="Close dialog"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-zinc-500 dark:text-zinc-400 transition-colors hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-900 dark:hover:text-zinc-100 disabled:pointer-events-none disabled:opacity-40 cursor-pointer"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="custom-scrollbar overflow-y-auto px-6 py-5">
          {children}
        </div>
      </div>
    </dialog>
  );
}
