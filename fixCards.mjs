import ts from "typescript";

import {
  readFileSync,
  writeFileSync,
  existsSync,
  mkdtempSync,
  unlinkSync,
} from "node:fs";

import {
  tmpdir,
} from "node:os";

import {
  join,
  basename,
} from "node:path";

import {
  execFileSync,
} from "node:child_process";

// ==========================================
// FILE CONFIGURATION
// ==========================================

const dir =
  "src/app/dashboard/_components/";

const grid =
  dir + "CourseGrid.tsx";

const files = [
  "Academics.tsx",
  "Courses.tsx",
].map(
  (name) => dir + name
);

const old = files.map(
  (file) =>
    readFileSync(
      file,
      "utf8"
    )
);

// ==========================================
// DUPLICATE INSTALLATION PROTECTION
// ==========================================

if (existsSync(grid)) {
  if (
    old.every((source) =>
      source.includes("<CourseGrid ")
    )
  ) {
    console.log(
      "Already installed"
    );

    process.exit(0);
  }

  throw Error(
    "CourseGrid.tsx already exists. No changes made."
  );
}

// ==========================================
// RESPONSIVE COURSE GRID COMPONENT
// ==========================================

const component = `"use client";

import {
  useLayoutEffect,
  useRef,
  type ReactNode,
} from "react";

// ==========================================
// INDEPENDENT COURSE COLUMN LAYOUT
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
    // CALCULATE CARD POSITIONS
    // ======================================

    function layout() {
      if (!grid) {
        return;
      }

      const style =
        getComputedStyle(grid);

      // Detect responsive column count

      const count =
        style.gridTemplateColumns
          .trim()
          .split(/\\\\s+/).length;

      // Read existing Tailwind grid gap

      const gap =
        parseFloat(
          style.rowGap
        ) || 0;

      // Independent column heights

      const tops =
        Array(count).fill(0);

      // Read all card heights first

      const heights = cards.map(
        (card) =>
          card.getBoundingClientRect()
            .height
      );

      // Position each card independently

      cards.forEach(
        (card, i) => {
          const col =
            i % count;

          card.style.gridColumn =
            String(col + 1);

          card.style.gridRow =
            "1";

          card.style.marginTop =
            tops[col] + "px";

          tops[col] +=
            heights[i] + gap;
        }
      );
    }

    // ======================================
    // INITIAL LAYOUT
    // ======================================

    layout();

    // ======================================
    // WATCH CARD HEIGHT CHANGES
    // ======================================

    const observer =
      new ResizeObserver(layout);

    observer.observe(grid);

    cards.forEach(
      (card) =>
        observer.observe(
          card,
          {
            box: "border-box",
          }
        )
    );

    // ======================================
    // RESPONSIVE WINDOW RESIZE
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

      cards.forEach(
        (card) => {
          card.style.gridColumn = "";

          card.style.gridRow = "";

          card.style.marginTop = "";
        }
      );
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
`;

// ==========================================
// TYPESCRIPT AST INTEGRATION
// ==========================================

const next = old.map(
  (source, i) => {
    let s = source;

    const tree =
      ts.createSourceFile(
        files[i],

        s,

        ts.ScriptTarget.Latest,

        true,

        ts.ScriptKind.TSX
      );

    const found = [];

    // ======================================
    // FIND COURSE GRID
    // ======================================

    function visit(n) {
      if (
        ts.isJsxElement(n) &&

        n.openingElement.tagName
          .getText(tree) === "div" &&

        n.children.some(
          (child) =>
            ts.isJsxExpression(child) &&

            child.expression
              ?.getText(tree)
              .replace(/\s/g, "")
              .startsWith(
                "visible.map("
              )
        )
      ) {
        found.push(n);
      }

      ts.forEachChild(
        n,
        visit
      );
    }

    visit(tree);

    // ======================================
    // VALIDATE EXISTING JSX
    // ======================================

    if (found.length !== 1) {
      throw Error(
        "Unexpected layout in " +
          files[i] +
          ". No changes made."
      );
    }

    const n = found[0];

    // ======================================
    // REPLACE GRID WRAPPER
    // ======================================

    for (
      const tag of [
        n.closingElement.tagName,

        n.openingElement.tagName,
      ]
    ) {
      s =
        s.slice(
          0,
          tag.getStart(tree)
        ) +

        "CourseGrid" +

        s.slice(tag.end);
    }

    // Import new component

    return (
      s +
      '\nimport CourseGrid from "./CourseGrid";\n'
    );
  }
);

// ==========================================
// CREATE AUTOMATIC BACKUP
// ==========================================

const backup = mkdtempSync(
  join(
    tmpdir(),
    "studymate-cards-"
  )
);

files.forEach((file, i) => {
  writeFileSync(
    join(
      backup,
      basename(file)
    ),

    old[i]
  );
});

console.log(
  "Backup",
  backup
);

// ==========================================
// CREATE NEW COMPONENT
// ==========================================

writeFileSync(
  grid,
  component,
  {
    flag: "wx",
  }
);

// ==========================================
// APPLY EXISTING FILE UPDATES
// ==========================================

try {
  files.forEach(
    (file, i) => {
      writeFileSync(
        file,
        next[i]
      );
    }
  );

  // ========================================
  // TYPESCRIPT VALIDATION
  // ========================================

  execFileSync(
    process.execPath,

    [
      "node_modules/typescript/bin/tsc",
      "--noEmit",
    ],

    {
      stdio: "inherit",
    }
  );

  console.log(
    "Course grid fixed"
  );
} catch (error) {
  // Restore previous files

  files.forEach(
    (file, i) => {
      writeFileSync(
        file,
        old[i]
      );
    }
  );

  unlinkSync(grid);

  console.error(
    "Previous files restored."
  );

  throw error;
}