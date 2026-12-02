import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { calculate } from "./crs-cli.js";
import { openIrccForm } from "./ircc-form.mjs";

const profile = {
    maritalStatus: "single",
    age: 29,
    education: "bachelor",
    firstLanguage: { test: "celpip", speaking: 9, listening: 9, reading: 9, writing: 9 },
    canadianWorkExperienceYears: 3,
};

const formAnswers = {
    q1: "A",
    q3: "M",
    q4: "E",
    q4c: "A",
    "q5i-a": "A",
    "q5i-b-speaking": "G",
    "q5i-b-listening": "G",
    "q5i-b-reading": "G",
    "q5i-b-writing": "G",
    q5ii: "C",
    q6i: "D",
    q6ii: "A",
    q6v: "A",
    q7: "A",
    q8: "A",
    q9: "A",
    q10i: "A",
    q12i: "F",
};

test("the adapter matches the score rendered by the IRCC form", () => {
    const { totals } = openIrccForm({ capture: false }).submit(formAnswers);
    const total = totals.innerHTML.match(/grand total<\/strong>&nbsp;= (\d+)/);
    assert.ok(total, "The IRCC form should render a total");

    const { score, breakdown } = calculate(profile);
    assert.equal(score, Number(total[1]));
    assert.equal(score, Object.values(breakdown).reduce((sum, factor) => sum + factor.subtotal, 0));
});

test("the CLI returns the same JSON for a file and standard input", (context) => {
    const directory = mkdtempSync(join(tmpdir(), "crs-cli-"));
    context.after(() => rmSync(directory, { recursive: true }));
    const cli = fileURLToPath(new URL("./crs-cli.js", import.meta.url));
    const file = join(directory, "profile.json");
    const input = JSON.stringify(profile);
    writeFileSync(file, input);

    for (const args of [[file], ["-"], []]) {
        const result = spawnSync(process.execPath, [cli, ...args], { input, encoding: "utf8" });
        assert.equal(result.status, 0, result.stderr);
        assert.deepEqual(JSON.parse(result.stdout), calculate(profile));
    }

    const invalid = spawnSync(process.execPath, [cli], { input: "invalid JSON", encoding: "utf8" });
    assert.equal(invalid.status, 1);
    assert.equal(invalid.stdout, "");
    assert.match(invalid.stderr, /JSON/);
});
