"use client";

import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { Children, useEffect, useRef, useState, type ReactNode } from "react";

export function ProjectCarousel({ children }: { children: ReactNode }) {
  const track = useRef<HTMLDivElement>(null);
  const position = useRef(0);
  const redraw = useRef<() => void>(() => {});
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const row = track.current!;
    const cards = Array.from(row.children) as HTMLElement[];
    const desktop = matchMedia("(min-width: 64rem) and (prefers-reduced-motion: no-preference)");
    let frame = 0;
    let last = 0;
    let visible = false;

    function draw() {
      // Wrap each card only once it has completely left the viewport.
      const count = cards.length;
      position.current = (position.current + count) % count;
      cards.forEach((card, index) => {
        const shift = index - position.current <= -1 ? count : 0;
        card.style.transform = `translateX(${(shift - position.current) * 100}%)`;
      });
    }

    function tick(now: number) {
      if (last) position.current += Math.min(now - last, 64) / 18000;
      last = now;
      draw();
      frame = requestAnimationFrame(tick);
    }

    function sync() {
      cancelAnimationFrame(frame);
      last = 0;
      if (!desktop.matches) {
        cards.forEach((card) => card.style.removeProperty("transform"));
        position.current = 0;
        return;
      }
      draw();
      if (visible && !paused && !row.matches(":hover, :focus-within")) {
        frame = requestAnimationFrame(tick);
      }
    }

    function focus(event: FocusEvent) {
      const index = cards.findIndex((card) => card.contains(event.target as Node));
      if (index >= 0 && desktop.matches && (event.target as Element).matches(":focus-visible")) {
        position.current = index;
      }
      sync();
    }

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(row);
    redraw.current = draw;
    desktop.addEventListener("change", sync);
    row.addEventListener("mouseenter", sync);
    row.addEventListener("mouseleave", sync);
    row.addEventListener("focusin", focus);
    row.addEventListener("focusout", sync);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      desktop.removeEventListener("change", sync);
      row.removeEventListener("mouseenter", sync);
      row.removeEventListener("mouseleave", sync);
      row.removeEventListener("focusin", focus);
      row.removeEventListener("focusout", sync);
    };
  }, [paused]);

  function step(direction: number) {
    position.current = Math.round(position.current) + direction;
    redraw.current();
    setPaused(true);
  }

  return (
    <div className="mx-auto w-full max-w-[800px] lg:motion-safe:relative lg:motion-safe:left-1/2 lg:motion-safe:w-[min(94vw,72rem)] lg:motion-safe:max-w-none lg:motion-safe:-translate-x-1/2">
      <div ref={track} className="grid auto-rows-fr grid-cols-1 gap-3 sm:grid-cols-2 lg:motion-safe:flex lg:motion-safe:gap-0 lg:motion-safe:overflow-clip">
        {Children.map(children, (child) => (
          <div className="min-w-0 lg:motion-safe:basis-1/3 lg:motion-safe:shrink-0 lg:motion-safe:px-2">{child}</div>
        ))}
      </div>
      <div className="mt-4 hidden justify-center gap-2 lg:motion-safe:flex [&>button]:grid [&>button]:size-10 [&>button]:cursor-pointer [&>button]:place-items-center [&>button]:rounded-full [&>button]:border [&>button:hover]:bg-muted">
        <button type="button" aria-label="Previous project" onClick={() => step(-1)}><ChevronLeft size={18} /></button>
        <button type="button" aria-label={paused ? "Play projects" : "Pause projects"} onClick={() => setPaused(!paused)}>
          {paused ? <Play size={16} /> : <Pause size={16} />}
        </button>
        <button type="button" aria-label="Next project" onClick={() => step(1)}><ChevronRight size={18} /></button>
      </div>
    </div>
  );
}
