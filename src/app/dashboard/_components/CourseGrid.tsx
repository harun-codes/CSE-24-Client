"use client";

import {
  useLayoutEffect,
  useRef,
  type ReactNode,
} from "react";

// ==========================================
// RESPONSIVE INDEPENDENT COURSE GRID
// ==========================================

export default function CourseGrid({
  children,
  className,
}: {
  children: ReactNode;
  className: string;
}) {
  const ref =
    useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const grid = ref.current;

    if (!grid) {
      return;
    }

    const cards = Array.from(
      grid.children
    ) as HTMLElement[];

    // ======================================
    // CALCULATE RESPONSIVE LAYOUT
    // ======================================

    function layout() {
      if (!grid) {
        return;
      }

      // Reset previous column positions
      // before measuring responsive columns

      cards.forEach((card) => {
        card.style.gridColumn = "1";
      });

      const style =
        getComputedStyle(grid);

      // Get actual Tailwind column count

      const count =
        style.gridTemplateColumns
          .trim()
          .split(" ")
          .filter(Boolean)
          .length || 1;

      // Read Tailwind gap

      const gap =
        parseFloat(
          style.rowGap
        ) || 0;

      // Maintain independent column heights

      const tops =
        Array(count).fill(0);

      // Measure all course cards

      const heights = cards.map(
        (card) =>
          card.getBoundingClientRect()
            .height
      );

      // ====================================
      // POSITION EACH CARD
      // ====================================

      cards.forEach(
        (card, index) => {
          const column =
            index % count;

          card.style.gridColumn =
            String(column + 1);

          card.style.gridRow =
            "1";

          card.style.marginTop =
            tops[column] + "px";

          tops[column] +=
            heights[index] + gap;
        }
      );
    }

    // ======================================
    // INITIAL RENDER
    // ======================================

    layout();

    // ======================================
    // OBSERVE CARD HEIGHT CHANGES
    // ======================================

    const observer =
      new ResizeObserver(layout);

    observer.observe(grid);

    cards.forEach((card) => {
      observer.observe(card, {
        box: "border-box",
      });
    });

    // ======================================
    // RESPONSIVE SCREEN RESIZE
    // ======================================

    window.addEventListener(
      "resize",
      layout
    );

    // ======================================
    // CLEANUP
    // ======================================

    return () => {
      observer.disconnect();

      window.removeEventListener(
        "resize",
        layout
      );

      cards.forEach((card) => {
        card.style.gridColumn = "";

        card.style.gridRow = "";

        card.style.marginTop = "";
      });
    };
  }, [
    children,
    className,
  ]);

  return (
    <div
      ref={ref}
      className={className}
      style={{
        alignItems: "start",
      }}
    >
      {children}
    </div>
  );
}