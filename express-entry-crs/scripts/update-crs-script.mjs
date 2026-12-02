// Save the active inline script from IRCC's calculator page.
import { writeFile } from "node:fs/promises";
import { Script } from "node:vm";

const calculatorPage =
    "https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/check-score.html";
const destination = new URL("../assets/ircc-crs.js", import.meta.url);
const response = await fetch(calculatorPage, { signal: AbortSignal.timeout(30_000) });
if (!response.ok) throw new Error(`IRCC returned HTTP ${response.status}.`);

// Latin-1 keeps the inline script bytes intact through extraction.
const html = Buffer.from(await response.arrayBuffer()).toString("latin1");
const blocks = html.matchAll(/<!--.*?-->|<script\b[^>]*>(.*?)<\/script\s*>/gis);
const calculators = Array.from(blocks, ([, script]) => script).filter(
    (script) => script?.includes("#crs-form") && script.includes("grandtotal"),
);
if (calculators.length !== 1) throw new Error("Could not identify one active IRCC calculator script.");
const source = Buffer.from(calculators[0], "latin1");
new Script(source.toString("utf8"), { filename: "ircc-crs.js" });
await writeFile(destination, source);
console.log("Updated assets/ircc-crs.js.");
