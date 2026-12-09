import { useRef } from "react";
import * as SliderPrimitive from "@radix-ui/react-slider";

import { useT } from "@/hooks/use-lang";
import { formatTime } from "@/lib/clip";

const thumb =
  "relative block h-12 w-4 cursor-grab rounded-full border-2 border-background bg-clip shadow-warm outline-hidden transition-shadow before:absolute before:-inset-x-3.5 before:inset-y-0 before:content-[''] focus-visible:ring-3 focus-visible:ring-ring/50 active:cursor-grabbing";

// Decorative bars only: not real audio or viewing data.
const BARS = Array.from({ length: 44 }, (_, i) =>
  Math.round(30 + 55 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.45))),
);

type Props = {
  start: number | null;
  end: number | null;
  duration: number;
  onStartChange: (seconds: number) => void;
  onEndChange: (seconds: number) => void;
  /** Called once when a handle is released, with both handle positions. */
  onCommit?: (moved: "start" | "end", start: number, end: number) => void;
};

/** Two handles over the whole video: drag either one to set the start or the end. */
export function ClipRangeSlider({
  start,
  end,
  duration,
  onStartChange,
  onEndChange,
  onCommit,
}: Props) {
  const t = useT();
  const moved = useRef<"start" | "end" | null>(null);
  const max = Math.floor(duration);
  if (max < 1) return null;
  const lo = Math.min(Math.max(start ?? 0, 0), max - 1);
  const hi = Math.min(Math.max(end ?? max, lo + 1), max);

  return (
    <div className="space-y-1">
      <SliderPrimitive.Root
        min={0}
        max={max}
        step={1}
        minStepsBetweenThumbs={1}
        value={[lo, hi]}
        onValueChange={(values) => {
          const [a, b] = values;
          // Only the handle that moved writes back, so an empty field stays empty.
          if (a !== undefined && a !== lo) {
            moved.current = "start";
            onStartChange(a);
          }
          if (b !== undefined && b !== hi) {
            moved.current = "end";
            onEndChange(b);
          }
        }}
        onValueCommit={(values) => {
          const [a, b] = values;
          // Keys commit before the change lands, a drag after it: check both.
          const which = a !== lo ? "start" : b !== hi ? "end" : moved.current;
          moved.current = null;
          if (which && a !== undefined && b !== undefined) onCommit?.(which, a, b);
        }}
        className="relative flex h-12 w-full touch-none items-center select-none"
      >
        <SliderPrimitive.Track className="relative h-11 w-full grow overflow-hidden rounded-[14px] bg-secondary">
          <div aria-hidden className="absolute inset-0 flex items-center justify-between px-2.5">
            {BARS.map((height, i) => (
              <span
                key={i}
                className="w-[3px] rounded-full bg-subtle/45"
                style={{ height: `${height}%` }}
              />
            ))}
          </div>
          <SliderPrimitive.Range className="absolute h-full border-y-2 border-clip bg-clip/25 dark:bg-clip/35" />
        </SliderPrimitive.Track>
        <SliderPrimitive.Thumb
          aria-label={t.dragStart}
          aria-valuetext={formatTime(lo)}
          className={thumb}
        />
        <SliderPrimitive.Thumb
          aria-label={t.dragEnd}
          aria-valuetext={formatTime(hi)}
          className={thumb}
        />
      </SliderPrimitive.Root>
      <div className="flex justify-between font-mono text-[11px] text-subtle tabular-nums">
        <span>0:00</span>
        <span>{t.videoLength(formatTime(duration))}</span>
      </div>
    </div>
  );
}
