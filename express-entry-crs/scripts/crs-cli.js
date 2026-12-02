#!/usr/bin/env node
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { countsSpouse, openIrccForm } from "./ircc-form.mjs";

const CALCULATOR_URL =
    "https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/check-score.html";
const MARITAL_STATUS = {
    single: "A",
    commonLaw: "B",
    divorced: "C",
    separated: "D",
    married: "E",
    widowed: "F",
    annulled: "G",
};
const EDUCATION = {
    none: "A",
    highSchool: "B",
    "1year": "C",
    "2year": "D",
    bachelor: "E",
    twoPlusDegrees: "F",
    masters: "G",
    phd: "H",
};
const CANADIAN_STUDY = { none: "A", "1or2year": "B", "3yearPlus": "C" };
const LANGUAGE_TEST = { celpip: "A", ielts: "B", tef: "C", tcf: "D", pte: "E" };
const SECOND_LANGUAGE_TEST = { celpip: "A", ielts: "B", tef: "A", tcf: "B", pte: "E" };
const JOB_OFFER_TIER = { 2: "A", 1.5: "B", 1.3: "C" };
const ABILITIES = ["speaking", "listening", "reading", "writing"];

const helpText = (languageRanges) => `Canada Express Entry CRS calculator

Usage: node crs-cli.js [profile.json|-]
Write the score and points breakdown as JSON.

Examples
  node crs-cli.js profile.json
  cat profile.json | node crs-cli.js

Profile fields
  maritalStatus   ${Object.keys(MARITAL_STATUS).join(" | ")}
  age             age in years
  education       ${Object.keys(EDUCATION).join(" | ")}
  canadianEducationLevel   ${Object.keys(CANADIAN_STUDY).join(" | ")}
  languageTestRecent       yes | no
  firstLanguage            {test, speaking, listening, reading, writing}
  secondLanguage           same fields, in the other official language
  canadianWorkExperienceYears, foreignWorkExperienceYears   whole years
  highWageCanadianWorkTier   1.3 | 1.5 | 2
  jobOffer                  {hasOffer: yes|no, highWageTier: 1.3|1.5|2}
  certificateOfQualification, provincialNomination, siblingInCanada   yes | no
  spouse   {citizenship: yes|no, joining: yes|no, education, canadianWorkExperienceYears,
            languageTest: celpip|ielts|tef|tcf|pte|none, speaking, listening, reading, writing}

Enter raw scores within the ranges below.
${languageRanges}

See the IRCC calculator for the form questions and guidance on answering them.
${CALCULATOR_URL}`;

const yes = (answer) => answer === "yes" || answer === true;
const no = (answer) => answer === "no" || answer === false;
const yesOption = (answer) => (yes(answer) ? "B" : "A");

function option(options, value, field) {
    if (!Object.hasOwn(options, value)) throw new Error(`${field} must be one of ${Object.keys(options).join(", ")}.`);
    return options[value];
}

function numeric(value, field) {
    const acceptable = typeof value === "number" || (typeof value === "string" && value.trim() !== "");
    const number = acceptable ? Number(value) : NaN;
    if (!Number.isFinite(number)) throw new Error(`${field} must be a number.`);
    return number;
}

function yearsOption(value, options, field) {
    const years = Math.max(0, Math.trunc(numeric(value ?? 0, field)));
    return options[Math.min(years, options.length - 1)];
}

function ageOption(value, ages) {
    const minimum = Number.parseInt(ages[0][1], 10);
    const index = Math.max(0, Math.trunc(numeric(value ?? 0, "age")) - minimum);
    return ages[Math.min(index, ages.length - 1)][0];
}

function scoreRange(label) {
    const range = label.split(",").at(-1).replace(/\s/g, "").replaceAll("\u2013", "-").replaceAll("\u2014", "-");
    const [minimum, maximum = minimum] = range.split("-").map(Number);
    return [minimum, maximum];
}

function languageAnswers(scores, test, rows, field, prefix) {
    return Object.fromEntries(
        ABILITIES.map((ability, index) => {
            const name = `${field}.${ability}`;
            const score = numeric(scores?.[ability], name);
            const row = rows.find((row) => {
                const [minimum, maximum] = scoreRange(row[index + 1]);
                return score >= minimum && score <= maximum;
            });
            if (!row || !Number.isInteger(test === "ielts" ? score * 2 : score)) {
                throw new Error(`${name} is outside the valid score range for ${test}.`);
            }
            return [`${prefix}-${ability}`, row[0]];
        }),
    );
}

function french(test) {
    return test === "tef" || test === "tcf";
}

function wageTier(value, field) {
    const tier = numeric(value ?? 0, field);
    if (tier !== 0) option(JOB_OFFER_TIER, tier, field);
    return tier;
}

function formAnswers({ ages, tests }, input) {
    const spouse = input.spouse ?? {};
    const q1 = option(MARITAL_STATUS, input.maritalStatus ?? "single", "maritalStatus");
    const q2i = no(spouse.citizenship) ? "A" : "B";
    const q2ii = yesOption(spouse.joining);
    const first = input.firstLanguage;
    const second = input.secondLanguage;
    const q6i = yearsOption(input.canadianWorkExperienceYears, "ABCDEF", "canadianWorkExperienceYears");
    const workTier = wageTier(input.highWageCanadianWorkTier, "highWageCanadianWorkTier");
    if (q6i === "A" && workTier)
        throw new Error("High-wage Canadian work requires at least one year of qualifying Canadian work.");
    const offerTier = yes(input.jobOffer?.hasOffer)
        ? wageTier(input.jobOffer.highWageTier, "jobOffer.highWageTier")
        : 0;
    const answers = {
        q1,
        q2i,
        q2ii,
        q3: ageOption(input.age, ages),
        q4: option(EDUCATION, input.education ?? "none", "education"),
        q4c: option(CANADIAN_STUDY, input.canadianEducationLevel ?? "none", "canadianEducationLevel"),
        "q5i-a": option(LANGUAGE_TEST, first?.test, "firstLanguage.test"),
        q5ii: "C",
        q6i,
        q6ii: yesOption(Boolean(workTier)),
        q6iii: yesOption(workTier === 2),
        q6iv: yesOption(workTier >= 1.5),
        q6v: yearsOption(input.foreignWorkExperienceYears, "ABCD", "foreignWorkExperienceYears"),
        q7: yesOption(input.certificateOfQualification),
        q8: yesOption(Boolean(offerTier)),
        q8a: JOB_OFFER_TIER[offerTier],
        q9: yesOption(input.provincialNomination),
        q10i: yesOption(input.siblingInCanada),
        q12i: "F",
    };
    Object.assign(answers, languageAnswers(first, first.test, tests[first.test], "firstLanguage", "q5i-b"));
    if (second?.test && second.test !== "none") {
        answers.q5ii = option(SECOND_LANGUAGE_TEST, second.test, "secondLanguage.test");
        if (french(first.test) === french(second.test)) {
            throw new Error("The two language tests must cover different official languages.");
        }
        Object.assign(answers, languageAnswers(second, second.test, tests[second.test], "secondLanguage", "q5ii-sol"));
    }
    if (countsSpouse(answers)) {
        answers.q10 = option(EDUCATION, spouse.education ?? "none", "spouse.education");
        answers.q11 = yearsOption(spouse.canadianWorkExperienceYears, "ABCDEF", "spouse.canadianWorkExperienceYears");
        const test = spouse.languageTest;
        if (test && test !== "none") {
            answers.q12i = option(LANGUAGE_TEST, test, "spouse.languageTest");
            Object.assign(answers, languageAnswers(spouse, test, tests[test], "spouse", "q12ii-fol"));
        }
    }
    return answers;
}

export function calculate(input) {
    if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error("Provide a JSON profile object.");
    if (no(input.languageTestRecent)) {
        return {
            eligible: false,
            reason: "Express Entry requires language test results less than two years old.",
            score: null,
            breakdown: null,
        };
    }
    const form = openIrccForm();
    return { eligible: true, ...form.submit(formAnswers(form, input)) };
}

function printHelp() {
    const { tests } = openIrccForm();
    const ranges = Object.entries(tests).map(([test, rows]) => {
        const abilityRanges = ABILITIES.map((_, index) => {
            const [minimum] = scoreRange(rows.at(-1)[index + 1]);
            const [, maximum] = scoreRange(rows[0][index + 1]);
            return `${minimum}-${maximum}`;
        });
        const limits = abilityRanges.every((range) => range === abilityRanges[0])
            ? abilityRanges[0]
            : ABILITIES.map((ability, index) => `${ability} ${abilityRanges[index]}`).join(", ");
        return `  ${test}   ${limits}${test === "ielts" ? " in half bands" : ""}`;
    });
    console.log(helpText(ranges.join("\n")));
}

function runCli() {
    const entrypoint = process.argv[1];
    if (!entrypoint || !existsSync(entrypoint) || realpathSync(entrypoint) !== fileURLToPath(import.meta.url)) return;
    try {
        const { values, positionals } = parseArgs({
            options: { help: { type: "boolean", short: "h" } },
            allowPositionals: true,
        });
        if (positionals.length > 1) throw new Error("Provide one profile file or read from standard input.");
        if (values.help || (!positionals.length && process.stdin.isTTY)) {
            printHelp();
            process.exitCode = values.help ? 0 : 1;
            return;
        }
        const [file] = positionals;
        const json = readFileSync(!file || file === "-" ? 0 : file, "utf8");
        console.log(JSON.stringify(calculate(JSON.parse(json)), null, 2));
    } catch (error) {
        console.error(error.message);
        process.exitCode = 1;
    }
}

runCli();
