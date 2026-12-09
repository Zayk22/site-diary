// Boundary test. Keeps the logic modules apart from the interface layer and
// the browser, and keeps package.json free of new dependencies.
// Requirements 11.1, 11.2, 11.3, 11.4, 11.7.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = resolve(__dirname, "..");

function read(relativePath: string): string {
  return readFileSync(resolve(ROOT, relativePath), "utf8");
}

/**
 * Blanks out comments, and optionally string and template text, so that words
 * in them are not mistaken for code. Template `${ ... }` expressions are kept
 * because they are code. Line breaks are kept so positions stay readable.
 * This is a simple scanner. It does not understand regex literals that hold
 * quote characters; no module under lib/ has one.
 */
function scrub(source: string, blankStrings: boolean): string {
  let out = "";
  let i = 0;
  // One entry per open template literal: the brace depth inside its ${ }.
  const templates: number[] = [];
  let inTemplateText = false;

  const blank = (ch: string) => (ch === "\n" ? "\n" : " ");

  while (i < source.length) {
    const ch = source[i];
    const next = source[i + 1];

    if (inTemplateText) {
      if (ch === "\\") {
        out += blankStrings ? "  " : ch + (next ?? "");
        i += 2;
      } else if (ch === "`") {
        out += ch;
        inTemplateText = false;
        templates.pop();
        i += 1;
      } else if (ch === "$" && next === "{") {
        out += "${";
        inTemplateText = false;
        templates[templates.length - 1] = 1;
        i += 2;
      } else {
        out += blankStrings ? blank(ch) : ch;
        i += 1;
      }
      continue;
    }

    if (ch === "/" && next === "/") {
      while (i < source.length && source[i] !== "\n") {
        out += " ";
        i += 1;
      }
    } else if (ch === "/" && next === "*") {
      out += "  ";
      i += 2;
      while (i < source.length && !(source[i] === "*" && source[i + 1] === "/")) {
        out += blank(source[i]);
        i += 1;
      }
      out += "  ";
      i += 2;
    } else if (ch === '"' || ch === "'") {
      out += ch;
      i += 1;
      while (i < source.length && source[i] !== ch && source[i] !== "\n") {
        if (source[i] === "\\") {
          out += blankStrings ? "  " : source[i] + (source[i + 1] ?? "");
          i += 2;
        } else {
          out += blankStrings ? " " : source[i];
          i += 1;
        }
      }
      out += ch;
      i += 1;
    } else if (ch === "`") {
      out += ch;
      templates.push(0);
      inTemplateText = true;
      i += 1;
    } else if (templates.length > 0 && ch === "{") {
      templates[templates.length - 1] += 1;
      out += ch;
      i += 1;
    } else if (templates.length > 0 && ch === "}") {
      const depth = templates[templates.length - 1] - 1;
      out += ch;
      i += 1;
      if (depth === 0) {
        inTemplateText = true;
      } else {
        templates[templates.length - 1] = depth;
      }
    } else {
      out += ch;
      i += 1;
    }
  }
  return out;
}

const FORBIDDEN_GLOBALS = ["window", "document", "localStorage", "indexedDB"];

/** Browser globals used in code (comments and string text ignored). */
function findBrowserGlobals(source: string): string[] {
  const code = scrub(source, true);
  return FORBIDDEN_GLOBALS.filter((name) => new RegExp(`(?<![\\w$])${name}(?![\\w$])`).test(code));
}

/** Module names named by import, export-from, dynamic import and require. */
function findImports(source: string): string[] {
  const code = scrub(source, false);
  const found: string[] = [];
  const patterns = [
    /\bfrom\s*(["'])([^"']+)\1/g,
    /\bimport\s*(["'])([^"']+)\1/g,
    /\bimport\s*\(\s*(["'])([^"']+)\1\s*\)/g,
    /\brequire\s*\(\s*(["'])([^"']+)\1\s*\)/g,
  ];
  for (const pattern of patterns) {
    for (const match of code.matchAll(pattern)) found.push(match[2]);
  }
  return found;
}

const INTERFACE_IMPORT = /^(@\/|(\.\.?\/)+)?(app|components)(\/|$)/;
const REACT_IMPORT = /^react(-dom)?(\/|$)/;

/** Imports that reach into the interface layer. */
function findInterfaceImports(source: string): string[] {
  return findImports(source).filter((name) => INTERFACE_IMPORT.test(name) || REACT_IMPORT.test(name));
}

const PURE_MODULES = [
  "lib/date.ts",
  "lib/dateNames.ts",
  "lib/report.ts",
  "lib/whatsapp.ts",
  "lib/sorting.ts",
  "lib/exportFile.ts",
  "lib/appData.ts",
  "lib/validation.ts",
  "lib/sample.ts",
  "lib/units.ts",
  "lib/problemChips.ts",
  "lib/lastBackup.ts",
  "lib/requestStatus.ts",
];

const STORAGE_MODULES = ["lib/storage/textStore.ts", "lib/storage/photoStore.ts"];

/** The browser-only half of lib/photo.ts starts at the comment that holds this text. */
const PHOTO_BROWSER_MARKER = "Browser-only half";

function purePhotoHalf(): string {
  const source = read("lib/photo.ts");
  const at = source.indexOf(PHOTO_BROWSER_MARKER);
  expect(at, "lib/photo.ts must keep the 'Browser-only half' marker comment").toBeGreaterThan(0);
  // Cut back to the start of the marker's line.
  const lineStart = source.lastIndexOf("\n", at) + 1;
  return source.slice(0, lineStart);
}

describe("boundary scanner (self-check)", () => {
  it("finds browser globals in code but not in comments or strings", () => {
    expect(findBrowserGlobals("const a = window.innerWidth;")).toEqual(["window"]);
    expect(findBrowserGlobals("// uses document and window\nconst a = 1;")).toEqual([]);
    expect(findBrowserGlobals('/* localStorage */ const m = "indexedDB is missing";')).toEqual([]);
    expect(findBrowserGlobals("const m = `no document here ${localStorage.length}`;")).toEqual(["localStorage"]);
    expect(findBrowserGlobals("const x = globalThis.localStorage;")).toEqual(["localStorage"]);
    expect(findBrowserGlobals("const documentCount = 1;")).toEqual([]);
  });

  it("finds imports from the interface layer and react", () => {
    const source = [
      'import a from "react";',
      'import b from "../app/page";',
      'import c from "@/components/Thing";',
      'import type { D } from "./types";',
      'export { e } from "react-dom/server";',
    ].join("\n");
    expect(findInterfaceImports(source)).toEqual(["react", "../app/page", "@/components/Thing", "react-dom/server"]);
    expect(findInterfaceImports('// import x from "react";\nimport y from "./date";')).toEqual([]);
  });
});

describe("pure modules stay out of the interface layer and the browser", () => {
  for (const file of PURE_MODULES) {
    describe(file, () => {
      it("imports nothing from app/, components/ or react", () => {
        expect(findInterfaceImports(read(file))).toEqual([]);
      });

      it("uses no window, document, localStorage or indexedDB", () => {
        expect(findBrowserGlobals(read(file))).toEqual([]);
      });
    });
  }

  describe("lib/photo.ts (pure half)", () => {
    it("imports nothing from app/, components/ or react", () => {
      expect(findInterfaceImports(purePhotoHalf())).toEqual([]);
    });

    it("uses no window, document, localStorage or indexedDB", () => {
      expect(findBrowserGlobals(purePhotoHalf())).toEqual([]);
    });
  });
});

describe("storage modules import nothing from the interface layer", () => {
  for (const file of STORAGE_MODULES) {
    it(file, () => {
      expect(findInterfaceImports(read(file))).toEqual([]);
    });
  }
});

describe("package.json adds no dependency", () => {
  // Taken from package.json at the start of the plan. No dependency has been added since.
  const ALLOWED_DEPENDENCIES = ["next", "react", "react-dom"];
  const ALLOWED_DEV_DEPENDENCIES = [
    "@tailwindcss/turbopack",
    "@types/node",
    "@types/react",
    "@types/react-dom",
    "eslint",
    "eslint-config-next",
    "fast-check",
    "tailwindcss",
    "typescript",
    "vitest",
  ];

  const pkg = JSON.parse(read("package.json")) as Record<string, unknown>;

  function names(field: string): string[] {
    const value = pkg[field];
    return value && typeof value === "object" ? Object.keys(value) : [];
  }

  it("lists only the starting dependencies", () => {
    const extra = names("dependencies").filter((n) => !ALLOWED_DEPENDENCIES.includes(n));
    expect(extra).toEqual([]);
  });

  it("lists only the starting devDependencies", () => {
    const extra = names("devDependencies").filter((n) => !ALLOWED_DEV_DEPENDENCIES.includes(n));
    expect(extra).toEqual([]);
  });

  it("has no other kind of dependency", () => {
    for (const field of ["peerDependencies", "optionalDependencies", "bundledDependencies"]) {
      expect(names(field)).toEqual([]);
    }
  });
});
