import { act, cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LibraryFrame } from "@/components/library-frame";

vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
afterEach(cleanup);

function requestInstall(frame: HTMLIFrameElement, origin = window.location.origin) {
  window.dispatchEvent(new MessageEvent("message", { origin, source: frame.contentWindow, data: { type: "library-install" } }));
}

describe("Library installation", () => {
  it("uses the browser prompt exactly once for a valid install request", async () => {
    const { container } = render(<LibraryFrame />);
    const frame = container.querySelector("iframe");
    if (!frame) throw new Error("Missing library frame");
    const prompt = vi.fn().mockResolvedValue(undefined);
    const event = Object.assign(new Event("beforeinstallprompt", { cancelable: true }), { prompt, userChoice: Promise.resolve({ outcome: "accepted" }) });
    act(() => { window.dispatchEvent(event); requestInstall(frame); });
    await waitFor(() => expect(prompt).toHaveBeenCalledTimes(1));
    expect(event.defaultPrevented).toBe(true);
    act(() => requestInstall(frame));
    expect(prompt).toHaveBeenCalledTimes(1);
  });

  it("rejects installation messages from another origin", () => {
    const { container } = render(<LibraryFrame />);
    const frame = container.querySelector("iframe");
    if (!frame) throw new Error("Missing library frame");
    const prompt = vi.fn();
    act(() => {
      window.dispatchEvent(Object.assign(new Event("beforeinstallprompt"), { prompt, userChoice: Promise.resolve({ outcome: "dismissed" }) }));
      requestInstall(frame, "https://untrusted.example");
    });
    expect(prompt).not.toHaveBeenCalled();
  });

  it("notifies the library when installation finishes", () => {
    const { container } = render(<LibraryFrame />);
    const child = container.querySelector("iframe")?.contentWindow;
    if (!child) throw new Error("Missing library window");
    const post = vi.spyOn(child, "postMessage");
    act(() => window.dispatchEvent(new Event("appinstalled")));
    expect(post).toHaveBeenCalledWith({ type: "library-install-state", installed: true }, window.location.origin);
  });
});