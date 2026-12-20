import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { BottomSheet } from "@/components/BottomSheet";
import { I18nProvider } from "@/i18n/provider";

describe("BottomSheet", () => {
  it("renders when open and closes on Escape", () => {
    const onClose = vi.fn();
    render(
      <I18nProvider>
        <BottomSheet open={true} onClose={onClose} title="Details">
          <p>Sheet content</p>
        </BottomSheet>
      </I18nProvider>
    );

    expect(screen.getByText("Details")).toBeInTheDocument();
    expect(screen.getByText("Sheet content")).toBeInTheDocument();

    fireEvent.keyDown(window, { key: "Escape" });
    expect(onClose).toHaveBeenCalled();
  });

  it("does not render when closed", () => {
    const onClose = vi.fn();
    render(
      <I18nProvider>
        <BottomSheet open={false} onClose={onClose} title="Details">
          <p>Sheet content</p>
        </BottomSheet>
      </I18nProvider>
    );

    expect(screen.queryByText("Details")).not.toBeInTheDocument();
  });
});
