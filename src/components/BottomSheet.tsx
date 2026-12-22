"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useI18n } from "@/i18n/provider";
import { tabbableWithin } from "./Dialog";

export interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  className?: string;
}

export function BottomSheet({
  open,
  onClose,
  title,
  children,
  className = "",
}: BottomSheetProps) {
  const { t: tr } = useI18n();
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const [snap, setSnap] = useState<"50" | "100">("50");
  const [dragging, setDragging] = useState(false);
  const [startY, setStartY] = useState(0);
  const [currentY, setCurrentY] = useState(0);

  useEffect(() => {
    if (!open) return;
    setSnap("50");
    setCurrentY(0);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "Tab") {
        const root = sheetRef.current;
        if (!root) return;
        const tabbables = tabbableWithin(root);
        if (tabbables.length === 0) {
          e.preventDefault();
          return;
        }
        const first = tabbables[0];
        const last = tabbables[tabbables.length - 1];
        const active = document.activeElement;

        if (e.shiftKey && active === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && active === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    const root = sheetRef.current;
    if (root) {
      const tabbables = tabbableWithin(root);
      (tabbables[0] ?? root).focus();
    }

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const handleTouchStart = (e: React.TouchEvent | React.MouseEvent) => {
    const clientY = "touches" in e ? e.touches[0]?.clientY ?? 0 : e.clientY;
    setDragging(true);
    setStartY(clientY);
    setCurrentY(0);
  };

  const handleTouchMove = (e: React.TouchEvent | React.MouseEvent) => {
    if (!dragging) return;
    const clientY = "touches" in e ? e.touches[0]?.clientY ?? 0 : e.clientY;
    const delta = clientY - startY;
    if (delta > 0) {
      setCurrentY(delta);
    }
  };

  const handleTouchEnd = () => {
    if (!dragging) return;
    setDragging(false);
    if (currentY > 120) {
      onClose();
    } else if (currentY < -60) {
      setSnap("100");
    } else {
      setSnap("50");
    }
    setCurrentY(0);
  };

  const heightClass = snap === "100" ? "h-[90vh]" : "h-[50vh]";

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 transition-opacity"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bottom-sheet-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={sheetRef}
        tabIndex={-1}
        style={dragging && currentY > 0 ? { transform: `translateY(${currentY}px)` } : undefined}
        className={`w-full max-w-lg rounded-t-2xl border border-edge bg-panel p-4 shadow-xl transition-all duration-200 outline-none flex flex-col ${heightClass} ${className}`}
      >
        <div
          className="mx-auto mb-3 h-1.5 w-12 cursor-grab rounded-full bg-fg/25 active:cursor-grabbing"
          role="button"
          tabIndex={0}
          aria-label={tr("Draggable handle. Drag down to close or up to expand.")}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onMouseDown={handleTouchStart}
          onMouseMove={handleTouchMove}
          onMouseUp={handleTouchEnd}
          onKeyDown={(e) => {
            if (e.key === "ArrowUp") {
              setSnap("100");
            } else if (e.key === "ArrowDown") {
              onClose();
            }
          }}
        />
        <div className="mb-3 flex items-center justify-between">
          <h2 id="bottom-sheet-title" className="text-base font-semibold">
            {tr(title)}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-muted hover:bg-fg/10 hover:text-fg"
            aria-label={tr("Close")}
          >
            ✕
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto pr-1">
          {children}
        </div>
      </div>
    </div>
  );
}
