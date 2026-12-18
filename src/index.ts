// duduf: area volume
// Checks "value unit" lines for area and volume units.
import { readFileSync, realpathSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

export const VERSION = "0.3.6";

export type Status = "pass" | "note" | "repair";
export interface Finding { quantity: number; status: Status; text: string; fixed: string; why?: string }

const CANON = ["m2", "cm2", "km2", "ha", "ft2", "in2", "m3", "cm3", "ft3", "L", "mL", "us_gal", "imp_gal"];
const ALIASES: Record<string, string> = {
  "m²": "m2", "m^2": "m2", sqm: "m2", "sq m": "m2", "cm²": "cm2", "km²": "km2", "ft²": "ft2",
  "m³": "m3", "m^3": "m3", cbm: "m3", "cm³": "cm3", cc: "cm3", l: "L", liter: "L", litre: "L", ml: "mL",
};
const NOTES: Record<string, string> = { gal: "gallon is US or imperial", m: "m is a length (or minutes), not area or volume" };

/** Check one "value unit" line. */
export function checkQuantity(line: string): { status: Status; fixed: string; why?: string } {
  const m = /^(-?\d+(?:\.\d+)?(?:e[+-]?\d+)?)\s*(\S.*)$/i.exec(line.trim());
  if (!m) return { status: "note", fixed: line, why: "no number and unit" };
  const [, num, unit] = m;
  if (Number(num) < 0) return { status: "note", fixed: line, why: "negative size" };
  if (CANON.includes(unit)) return { status: line.trim() === `${num} ${unit}` ? "pass" : "repair", fixed: `${num} ${unit}` };
  const canon = ALIASES[unit] ?? ALIASES[unit.toLowerCase()];
  if (canon) return { status: "repair", fixed: `${num} ${canon}` };
  return { status: "note", fixed: line, why: NOTES[unit] ?? "unknown unit" };
}

export function analyze(text: string, limit = Infinity): Finding[] {
  const out: Finding[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    if (out.length >= limit) break;
    const r = checkQuantity(line);
    out.push({ quantity: out.length + 1, status: r.status, text: line, fixed: r.fixed, why: r.why });
  }
  return out;
}

export function run(argv: string[]): number {
  let stdin = false, write = false, silent = false, ndjson = false, limit = Infinity;
  const paths: string[] = [];
  const args = argv.flatMap((a) => (a.startsWith("--") ? a.split(/\s+/) : [a]));
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === "-") stdin = true;
    else if (a === "--write") write = true;
    else if (a === "--silent") silent = true;
    else if (a === "--format") {
      if (args[++i] !== "ndjson") { console.error("duduf: --format only supports ndjson"); return 2; }
      ndjson = true;
    } else if (a === "--limit") {
      limit = Number(args[++i]);
      if (!Number.isInteger(limit) || limit < 1) { console.error("duduf: --limit needs a positive integer"); return 2; }
    } else if (a.startsWith("--")) { console.error("duduf: unknown flag " + a); return 2; }
    else paths.push(a);
  }
  if (!stdin && paths.length !== 1) { console.error("usage: duduf [--format ndjson] [--write] [--silent] [--limit N] FILE|-"); return 2; }
  let text: string;
  try { text = readFileSync(stdin ? 0 : paths[0], "utf8"); }
  catch (e) { console.error("duduf: cannot read input: " + (e as Error).message); return 2; }
  const found = analyze(text, limit);
  if (!silent) {
    for (const f of found) {
      if (ndjson) console.log(JSON.stringify({ quantity: f.quantity, status: f.status, text: f.text, ...(f.why ? { why: f.why } : {}) }));
      else console.log(`duduf [${f.status}] quantity #${f.quantity}: ${f.text.slice(0, 70)}${f.why ? " (" + f.why + ")" : ""}`);
    }
  }
  if (write && !stdin) writeFileSync(paths[0] + ".fixed", found.map((f) => f.fixed + "\n").join(""));
  return found.some((f) => f.status !== "pass") ? 1 : 0;
}

export function selfTest(): void {
  const eq = (a: unknown, b: unknown) => { if (a !== b) throw new Error(`expected ${String(b)}, got ${String(a)}`); };
  eq(checkQuantity("12 m2").status, "pass");
  eq(checkQuantity("12 m²").fixed, "12 m2");
  eq(checkQuantity("3.5 litre").fixed, "3.5 L");
  eq(checkQuantity("500 cc").fixed, "500 cm3");
  eq(checkQuantity("5 gal").status, "note");
  eq(checkQuantity("5 m").status, "note");
  eq(checkQuantity("-2 m2").why, "negative size");
  eq(checkQuantity("lots").why, "no number and unit");
  eq(checkQuantity("2   m2").status, "repair");
  eq(analyze("# c\n1 m2\n\n2 L\n", 1).length, 1);
  eq(run([]), 2);
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  if (process.argv.includes("--self-test")) { selfTest(); console.log("self-test ok"); process.exit(0); }
  process.exit(run(process.argv.slice(2)));
}
