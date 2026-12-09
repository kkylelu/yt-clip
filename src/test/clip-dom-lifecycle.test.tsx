import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { PlayerProblems } from "@/components/clip/shared";
import { useClipPlayer } from "@/hooks/use-clip-player";

function BlockedPlayer({ start }: { start: number }) {
  const player = useClipPlayer({ videoId: null, start, end: null, rate: 1 });
  return (
    <PlayerProblems
      player={{ ...player, errorCode: 150 }}
      videoId="dQw4w9WgXcQ"
      start={start}
      rate={1}
    />
  );
}

afterEach(cleanup);

describe("clip DOM lifecycle", () => {
  it("updates and unmounts a fallback after a browser tool wraps its text nodes", () => {
    const view = render(<BlockedPlayer start={133} />);
    const link = view.getByRole("link");
    // Translation/visual-editing tools can move React's text into their own elements.
    const walker = document.createTreeWalker(link, NodeFilter.SHOW_TEXT);
    const texts: Node[] = [];
    while (walker.nextNode()) texts.push(walker.currentNode);
    for (const text of texts) {
      const parent = text.parentNode;
      if (!parent) continue;
      const wrapper = document.createElement("span");
      parent.replaceChild(wrapper, text);
      wrapper.appendChild(text);
    }

    expect(() => view.rerender(<BlockedPlayer start={0} />)).not.toThrow();
    expect(view.getByRole("link").getAttribute("href")).toBe(
      "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    );
    expect(() => view.unmount()).not.toThrow();
  });
});
