#!/usr/bin/env node
// Based on the official IRCC CRS calculator:
// https://ircc.canada.ca/english/immigrate/skilled/crs-tool-udit.js
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

// Variable to store if user has spouse or not; being used to show questions related to spouse/additional points for spouse.
// (Derived inside calculate() from input rather than stored as global form state)

// <options> for the q3 <select>.
// [value, option text, w/ spouse points, w/o spouse points]
var q3_age = [
    ["A", "17 years of age or less", "0", "0"],
    ["B", "18 years of age", "90", "99"],
    ["C", "19 years of age", "95", "105"],
    ["D", "20 years of age", "100", "110"],
    ["E", "21 years of age", "100", "110"],
    ["F", "22 years of age", "100", "110"],
    ["G", "23 years of age", "100", "110"],
    ["H", "24 years of age", "100", "110"],
    ["I", "25 years of age", "100", "110"],
    ["J", "26 years of age", "100", "110"],
    ["K", "27 years of age", "100", "110"],
    ["L", "28 years of age", "100", "110"],
    ["M", "29 years of age", "100", "110"],
    ["N", "30 years of age", "95", "105"],
    ["O", "31 years of age", "90", "99"],
    ["P", "32 years of age", "85", "94"],
    ["Q", "33 years of age", "80", "88"],
    ["R", "34 years of age", "75", "83"],
    ["S", "35 years of age", "70", "77"],
    ["T", "36 years of age", "65", "72"],
    ["U", "37 years of age", "60", "66"],
    ["V", "38 years of age", "55", "61"],
    ["W", "39 years of age", "50", "55"],
    ["X", "40 years of age", "45", "50"],
    ["Y", "41 years of age", "35", "39"],
    ["Z", "42 years of age", "25", "28"],
    ["AA", "43 years of age", "15", "17"],
    ["AB", "44 years of age", "5", "6"],
    ["AC", "45 years of age or more", "0", "0"],
];

// <options> for the q4 <select>.
// [value, option text, w/ spouse points, w/o spouse points]
var q4_education = [
    ["A", "None, or less than secondary (high school)", "0", "0"],
    ["B", "Secondary diploma (high school graduation)", "28", "30"],
    ["C", "One-year program at a university, college, trade or technical school, or other institute", "84", "90"],
    ["D", "Two-year program at a university, college, trade or technical school, or other institute", "91", "98"],
    [
        "E",
        "Bachelor's degree (three or more year program at a university, college, trade or technical school, or other institute)",
        "112",
        "120",
    ],
    [
        "F",
        "Two or more certificates, diplomas or degrees. One must be for a program of three or more years",
        "119",
        "128",
    ],
    [
        "G",
        "Master's degree, or professional degree needed to practice in a licensed profession (see Help)",
        "126",
        "135",
    ],
    ["H", "Doctoral level university degree (PhD)", "140", "150"],
];

// <options> for the language test scores <select> elements.
// Order of code expanded for first array value, applies to all tests
var celpip = [
    [
        "H", // option value
        "10 - 12", // option text for Speaking
        "10 - 12", // option text for Listening
        "10 - 12", // option text for Reading
        "10 - 12", // option text for Writing
        "10", // Canadian Language Benchmark (CLB) score
        "32", // Score w/ spouse first official language
        "34", // Score w/o spouse first official language
        "6", // Score w/ spouse second official language
        "6", // Score w/o spouse second official language
        "5", // additional points for spouse
    ],
    ["G", "9", "9", "9", "9", "9", "29", "31", "6", "6", "5"],
    ["F", "8", "8", "8", "8", "8", "22", "23", "3", "3", "3"],
    ["E", "7", "7", "7", "7", "7", "16", "17", "3", "3", "3"],
    ["D", "6", "6", "6", "6", "6", "8", "9", "1", "1", "1"],
    ["C", "5", "5", "5", "5", "5", "6", "6", "1", "1", "1"],
    ["B", "4", "4", "4", "4", "4", "6", "6", "0", "0", "0"],
    ["A", "M, 0 - 3", "M, 0 - 3", "M, 0 - 3", "M, 0 - 3", "0", "0", "0", "0", "0", "0"],
];

var ielts = [
    ["H", "7.5 – 9.0", "8.5 – 9.0", "8.0 – 9.0", "7.5 – 9.0", "10", "32", "34", "6", "6", "5"],
    ["G", "7.0", "8.0", "7.0 - 7.5", "7.0", "9", "29", "31", "6", "6", "5"],
    ["F", "6.5", "7.5", "6.5", "6.5", "8", "22", "23", "3", "3", "3"],
    ["E", "6.0", "6 .0- 7.0", "6.0", "6.0", "7", "16", "17", "3", "3", "3"],
    ["D", "5.5", "5.5", "5.0 - 5.5", "5.5", "6", "8", "9", "1", "1", "1"],
    ["C", "5.0", "5.0", "4.0 - 4.5", "5.0", "5", "6", "6", "1", "1", "1"],
    ["B", "4.0 - 4.5", "4.5", "3.5", "4.0 - 4.5", "4", "6", "6", "0", "0", "0"],
    ["A", "0 - 3.5", "0- 4.0", "0 - 3.0", "0 - 3.5", "0", "0", "0", "0", "0", "0"],
];

var pte = [
    ["H", "89 - 90", "89 - 90", "88 - 90", "90", "10", "32", "34", "6", "6", "5"],
    ["G", "84 - 88", "82 - 88", "78 - 87", "88 - 89", "9", "29", "31", "6", "6", "5"],
    ["F", "76 - 83", "71 - 81", "69 - 77", "79 - 87", "8", "22", "23", "3", "3", "3"],
    ["E", "68 - 75", "60 - 70", "60 - 68", "69 - 78", "7", "16", "17", "3", "3", "3"],
    ["D", "59 - 67", "50 - 59", "51 - 59", "60 - 68", "6", "8", "9", "1", "1", "1"],
    ["C", "51 - 58", "39 - 49", "42 - 50", "51 - 59", "5", "6", "6", "1", "1", "1"],
    ["B", "42 - 50", "28 - 38", "33 - 41", "41 - 50", "4", "6", "6", "0", "0", "0"],
    ["A", "0 - 41", "0- 27", "0 - 32", "0 - 40", "0", "0", "0", "0", "0", "0"],
];

var tef = [
    ["H", "393-450", "316-360", "263-300", "393-450", "10", "32", "34", "6", "6", "5"],
    ["G", "371-392", "298-315", "248-262", "371-392", "9", "29", "31", "6", "6", "5"],
    ["F", "349-370", "280-297", "233-247", "349-370", "8", "22", "23", "3", "3", "3"],
    ["E", "310-348", "249-279", "207-232", "310-348", "7", "16", "17", "3", "3", "3"],
    ["D", "271-309", "217-248", "181-206", "271-309", "6", "8", "9", "1", "1", "1"],
    ["C", "226-270", "181-216", "151-180", "226-270", "5", "6", "6", "1", "1", "1"],
    ["B", "181-225", "145-180", "121-150", "181-225", "4", "6", "6", "0", "0", "0"],
    ["A", "0 - 180", "0 - 144", "0 - 120", "0 - 180", "0", "0", "0", "0", "0", "0"],
];

var tcf = [
    ["H", "16-20", "549-699", "549-699", "16-20", "10", "32", "34", "6", "6", "5"],
    ["G", "14-15", "523-548", "524-548", "14-15", "9", "29", "31", "6", "6", "5"],
    ["F", "12-13", "503-522", "499-523", "12-13", "8", "22", "23", "3", "3", "3"],
    ["E", "10-11", "458-502", "453-498", "10-11", "7", "16", "17", "3", "3", "3"],
    ["D", "7-9", "398-457", "406-452", "7-9", "6", "8", "9", "1", "1", "1"],
    ["C", "6", "369-397", "375-405", "6", "5", "6", "6", "1", "1", "1"],
    ["B", "4-5", "331-368", "342-374", "4-5", "4", "0", "0", "0", "0", "0"],
    ["A", "0-3", "0-330", "0-341", "0-3", "0", "0", "0", "0", "0", "0"],
];

// Accepted input values for each field.
const VALUES = (() => {
    const yesNo = { yes: "A", no: "B" };
    const noYes = { no: "A", yes: "B" };
    const education = {
        none: "A",
        highSchool: "B",
        "1year": "C",
        "2year": "D",
        bachelor: "E",
        twoPlusDegrees: "F",
        masters: "G",
        phd: "H",
    };
    const langTest = { celpip: "A", ielts: "B", tef: "C", tcf: "D", pte: "E" };
    return {
        maritalStatus: {
            single: "A",
            commonLaw: "B",
            divorced: "C",
            separated: "D",
            married: "E",
            widowed: "F",
            annulled: "G",
        },
        yesNo,
        noYes,
        education,
        canadianEducationLevel: { "1or2year": "B", "3yearPlus": "C" },
        langTest,
        spouseLangTest: { ...langTest, none: "F" },
    };
})();

// Parses a score range string from the upstream tables (e.g. "7.5 – 9.0", "10 - 12", "M, 0 - 3")
// into a [lo, hi] pair. No regex — uses simple string splitting.
function parseScoreRange(str) {
    let s = str.split("\u2013").join("-").split("\u2014").join("-"); // normalise dashes
    if (s.includes(",")) s = s.split(",").pop(); // strip "M, " prefix
    s = s.split(" .").join(".").trim(); // fix "6 .0" typo in upstream data
    const sep = s.indexOf(" - ");
    if (sep !== -1) return [parseFloat(s), parseFloat(s.slice(sep + 3))];
    const dash = s.lastIndexOf("-");
    if (dash > 0) return [parseFloat(s.slice(0, dash)), parseFloat(s.slice(dash + 1))];
    const v = parseFloat(s);
    return [v, v];
}

// Maps a raw numeric score to the internal tier code for a given test and skill.
// Scans the upstream 8-row table — simple, no pre-expanded lookup needed.
function lookupScore(testName, skill, score) {
    const arr = { celpip, ielts, pte, tef, tcf }[testName];
    if (!arr || score == null) return undefined;
    const col = { speaking: 1, listening: 2, reading: 3, writing: 4 }[skill];
    const n = Number(score);
    for (const row of arr) {
        const [lo, hi] = parseScoreRange(row[col]);
        if (n >= lo && n <= hi) return row[0];
    }
}

// Field mapping: [dot-path in input, internal q-code, VALUES key]
// Age, work experience years, NOC code, and language scores are handled separately in normalize().
const FIELDS = [
    ["maritalStatus", "q1", "maritalStatus"],
    ["spouse.citizenship", "q2i", "yesNo"],
    ["spouse.joining", "q2ii", "noYes"],
    ["education", "q4", "education"],
    ["canadianEducationLevel", "q4c", "canadianEducationLevel"],
    ["languageTestRecent", "q5i", "yesNo"],
    ["firstLanguage.test", "q5i-a", "langTest"],
    ["certificateOfQualification", "q7", "noYes"],
    ["jobOffer.hasOffer", "q8", "noYes"],
    ["provincialNomination", "q9", "noYes"],
    ["siblingInCanada", "q10i", "noYes"],
    ["spouse.education", "q10", "education"],
    ["spouse.languageTest", "q12i", "spouseLangTest"],
];

// Translates human-readable input to the internal codes expected by calculate().
function normalize(raw) {
    const get = (obj, path) => path.split(".").reduce((o, k) => o?.[k], obj);
    const out = {};

    for (const [inKey, qKey, valKey] of FIELDS) {
        const val = get(raw, inKey);
        out[qKey] = VALUES[valKey]?.[val] ?? val;
    }

    // Age: any integer — clamped to [17, 45] to match the upstream's "17 or less" / "45 or more" buckets.
    const ageMap = Object.fromEntries(q3_age.map((r) => [parseInt(r[1]), r[0]]));
    const rawAge = parseInt(raw.age, 10);
    if (!isNaN(rawAge)) out.q3 = ageMap[Math.min(Math.max(rawAge, 17), 45)];

    // Work experience years: any non-negative integer — clamped to the upstream's discrete buckets.
    const canadianWorkYearCodes = { 0: "A", 1: "B", 2: "C", 3: "D", 4: "E", 5: "F" };
    const foreignWorkYearCodes = { 0: "A", 1: "B", 2: "C", 3: "D" };
    function clampToCode(years, codes, maxYears) {
        const n = parseInt(years, 10) || 0;
        return codes[Math.min(Math.max(n, 0), maxYears)];
    }
    out["q6i"] = clampToCode(raw.canadianWorkExperienceYears, canadianWorkYearCodes, 5);
    out["q6ii"] = clampToCode(raw.foreignWorkExperienceYears, foreignWorkYearCodes, 3);
    out["q11"] = clampToCode(raw.spouse?.canadianWorkExperienceYears, canadianWorkYearCodes, 5);

    // NOC code: maps to the upstream q8a dropdown (A = TEER 0 major group 00, B = all other TEER 0–3).
    // Point values for each category are defined in the upstream scoring logic.
    const noc = raw.jobOffer?.nocCode ?? raw.jobOffer?.nocCategory;
    if (noc != null) {
        const majorGroup = String(noc).replace(/\D/g, "").padStart(4, "0").slice(0, 2);
        out["q8a"] = majorGroup === "00" ? "A" : "B";
    }

    // Language skill scores: map raw numeric score → internal tier code.
    function setScores(scores, testName, qPrefix) {
        for (const skill of ["speaking", "listening", "reading", "writing"]) {
            out[`${qPrefix}-${skill}`] = lookupScore(testName, skill, scores?.[skill]);
        }
    }
    setScores(raw.firstLanguage, raw.firstLanguage?.test, "q5i-b");
    setScores(raw.secondLanguage, raw.secondLanguage?.test, "q5ii-sol");
    setScores(raw.spouse, raw.spouse?.languageTest, "q12ii-fol");

    // secondLanguage.test codes differ based on whether FOL is English or French.
    const sol = raw.secondLanguage?.test;
    const solMap =
        out["q5i-a"] === "C" || out["q5i-a"] === "D"
            ? { celpip: "A", ielts: "B", pte: "E", none: "C" }
            : { tef: "A", tcf: "B", none: "C" };
    out.q5ii = sol ? (solMap[sol] ?? sol) : "C";

    return out;
}

function printHelp() {
    // Compute the overall [lo, hi] score range for a test+skill from the upstream table.
    function scoreRange(arr, col) {
        let lo = Infinity,
            hi = -Infinity;
        for (const row of arr) {
            const [a, b] = parseScoreRange(row[col]);
            if (a < lo) lo = a;
            if (b > hi) hi = b;
        }
        return `${lo}–${hi}`;
    }

    const tests = { celpip, ielts, pte, tef, tcf };
    const skills = ["speaking", "listening", "reading", "writing"];
    const scoreLines = [];
    for (const [name, arr] of Object.entries(tests)) {
        const ranges = skills.map((_, i) => scoreRange(arr, i + 1));
        if (ranges.every((r) => r === ranges[0])) {
            scoreLines.push(`  ${name}:  ${ranges[0]}`);
        } else {
            scoreLines.push(...skills.map((sk, i) => `  ${name} ${sk}:  ${ranges[i]}`));
        }
    }

    process.stdout.write(
        [
            "CRS Score Calculator — Canada Express Entry",
            "Reference: https://ircc.canada.ca/english/immigrate/skilled/crs-tool-udit.js",
            "",
            "Usage:",
            "  node crs-cli.js input.json",
            "  echo '{...}' | node crs-cli.js",
            "",
            "Fields:",
            "  maritalStatus:                single | commonLaw | married | divorced | separated | widowed | annulled",
            "  age:                          integer (automatically clamped to the upstream's ≤17 / 18–44 / ≥45 buckets)",
            "  education:                    none | highSchool | 1year | 2year | bachelor | twoPlusDegrees | masters | phd",
            "  canadianEducationLevel:       1or2year | 3yearPlus",
            "  canadianWorkExperienceYears:  integer ≥ 0  (automatically clamped: any value ≥5 counts as 5 or more)",
            "  foreignWorkExperienceYears:   integer ≥ 0  (automatically clamped: any value ≥3 counts as 3 or more)",
            "  certificateOfQualification:   yes | no",
            "  provincialNomination:         yes | no",
            "  siblingInCanada:              yes | no",
            "  languageTestRecent:           yes | no",
            "  firstLanguage:                { test: celpip|ielts|tef|tcf|pte, speaking|listening|reading|writing: score }",
            "  secondLanguage:               { test: tef|tcf (English FOL) or celpip|ielts|pte (French FOL),",
            "                                  speaking|listening|reading|writing: score }",
            "  jobOffer:                     { hasOffer: yes|no, nocCode: 4-digit NOC 2021 code }",
            "  spouse:                       { citizenship: yes|no, joining: yes|no,",
            "                                  education: (same values as above),",
            "                                  canadianWorkExperienceYears: integer ≥ 0,",
            "                                  languageTest: celpip|ielts|tef|tcf|pte|none,",
            "                                  speaking|listening|reading|writing: score }",
            "",
            "Score ranges by test (enter your actual numeric score):",
            ...scoreLines,
            "",
        ].join("\n"),
    );
}

// Form submission — all calculations are in this function.
// NOTE: there are some commented out code for testing and seeing the calculations on the page (from past testing). If you remove the comment, you will need to add the test <div> with corresponding ID to the HTML.
export function calculate(input) {
    input = normalize(input);

    // Derive spouse status from input answers (replaces the global with_spouse flag set by event handlers)
    // with_spouse = true only when: married/common-law AND spouse is Canadian citizen/PR AND spouse is coming to Canada
    const with_spouse = (input.q1 === "B" || input.q1 === "E") && input.q2i === "A" && input.q2ii === "B";

    // Eligibility check: if test results are more than 2 years old, user isn't eligible for EE
    if (input.q5i === "B") {
        return {
            eligible: false,
            reason: "Based on your answers, you do not appear to be eligible for Express Entry at this time. To submit an Express Entry profile, you must prove your language skills by taking an approved language test. Test results must be less than two years old.",
            score: null,
            breakdown: null,
        };
    }

    // all score variables are set to 0
    var q3 = 0;
    var q4 = 0;
    var q4a = 0;
    var q4b = 0;
    var q5i = 0;
    var q5ii = 0;
    var q6i = 0;
    var q6ii = 0;
    var q7 = 0;
    var q8 = 0;
    var q8a = 0;
    var q9 = 0;
    var q10i = 0;
    var q10 = 0;
    var q11 = 0;
    var q12i = 0;
    var q12ii = 0;
    var i; // loop variable (must be declared in ES module strict mode)

    // These are accumulated scores
    // The total scores are core_factors + spouse_factors + skill_factors + bonus_factors
    var core_factors = 0;
    var spouse_factors = 0;
    var skill_factors = 0;
    var bonus_factors = 0;

    // IMPORTANT, the variable "answer" changes with each question calculation results.
    // "z" is used as a placeholder for questions 5i, 5ii and 12; "z" becomes the array that corresponds with the FOL/SOL test.
    // This was used to simplify the code, but could use a select case instead for clarity.
    var answer, z;
    // document.getElementById("test_variables").innerHTML = "w/ spouse = " + with_spouse

    // Core/Human capital factors
    // Question 3
    answer = input.q3; // Get selected value
    for (i = 0; i < q3_age.length; i++) {
        // If user picked 17 years or less...
        if (answer == q3_age[i][0]) {
            // If user bringing spouse
            if (with_spouse == true) {
                // Q3 points = to "w/ spouse points"
                // Example: ["J", "26 years of age", "***100***", "110"],
                q3 = q3_age[i][2];
            }
            // If not bringing spouse
            // Q3 points = to "w/0 spouse points
            // Example: ["J", "26 years of age", "100", "***110***"],
            else {
                q3 = q3_age[i][3];
            }
        }
    }
    // add q3 points to core_factors
    core_factors += parseInt(q3);
    // Uncomment for testing to see calculation
    // document.getElementById("test_q3").innerHTML = "Question 3 = " + answer + " || q3 = " + q3;

    // Question 4
    answer = input.q4; // Get selected value
    for (i = 0; i < q4_education.length; i++) {
        if (answer == q4_education[i][0]) {
            // If bringing spouse
            // Example: ["B", "Secondary diploma (high school graduation)", "***28***", "30"],
            if (with_spouse == true) {
                q4 = q4_education[i][2];
            }
            // If not bringing spouse
            // Example: ["B", "Secondary diploma (high school graduation)", "28", "***30***"],
            else {
                q4 = q4_education[i][3];
            }
        }
    }
    // add q4 points to core factors
    core_factors += parseInt(q4);
    // Uncomment for testing to see calculation
    // document.getElementById("test_q4").innerHTML = "Question 4 = " + answer + " || q4 = " + q4;

    // Canadian Study Experience
    var q4c_answer;

    // NOTE: Q4C is no longer being added to the core factors
    var temp_q4c_answer = 0;
    q4c_answer = input.q4c; // Get selected answer
    // If 1-2 year diploma = 15 points
    // If Degree or more = 30 points
    if (q4c_answer == "B") {
        temp_q4c_answer = 15;
    } else if (q4c_answer == "C") {
        temp_q4c_answer = 30;
    }
    // 	core_factors += parseInt(temp_q4c_answer);

    // Question 5i
    answer = input["q5i-a"]; // Get selected answer
    // Set the "z" variable to the selected test
    // This is to keep the for loop below to 1 iteration, instead of doing a select case or if statement depending on chose test.
    if (answer == "A") {
        z = celpip;
    } else if (answer == "B") {
        z = ielts;
    } else if (answer == "E") {
        z = pte;
    } else if (answer == "C") {
        z = tef;
    } else if (answer == "D") {
        z = tcf;
    }

    // Derive fol_lang here (replaces the side effect from populate_q5ii() in the browser version)
    // "eng" = English FOL (CELPIP/IELTS/PTE), "fra" = French FOL (TEF/TCF)
    var fol_lang = answer === "C" || answer === "D" ? "fra" : "eng";

    // set and get values for speaking, listening, reading and writing
    var q5_s, q5_l, q5_r, q5_w;
    q5_s = input["q5i-b-speaking"];
    q5_l = input["q5i-b-listening"];
    q5_r = input["q5i-b-reading"];
    q5_w = input["q5i-b-writing"];

    // set and add score for canadian language benchmarks based on scores
    var clb_s, clb_l, clb_r, clb_w;
    for (i = 0; i < z.length; i++) {
        /****Example from CELPIP:*****/
        /*
			[
				"H", // option value ___ z[i][0]
				"10 - 12",  // option text for Speaking ___ z[i][1]
				"10 - 12",  // option text for Listening ___ z[i][2]
				"10 - 12",  // option text for Reading ___ z[i][3]
				"10 - 12",  // option text for Writing ___ z[i][4]
				"10",  // Canadian Language Benchmark (CLB) score  ___ z[i][5]
				"32", // Score w/ spouse first official language ___ z[i][6]
				"34", // Score w/o spouse first official language ___ z[i][7]
				"6", // Score w/ spouse second official language ___ z[i][8]
				"6", // Score w/o spouse second official language ___ z[i][9]
				"5" // additional points for spouse ___ z[i][10]
			],

			Showing for speaking below, but applies for other categories and tests
		*/
        if (q5_s == z[i][0]) {
            // If bringing spouse, add to score :
            // "32", // Score w/ spouse first official language ___ z[i][6]
            if (with_spouse == true) {
                q5i += parseInt(z[i][6]);
            }
            // If NOT bringing spouse, add to score :
            // 34", // Score w/o spouse first official language ___ z[i][7]
            else {
                q5i += parseInt(z[i][7]);
            }
            // add to score CLB points
            // "10",  // Canadian Language Benchmark (CLB) score  ___ z[i][5]
            clb_s = parseInt(z[i][5]);
        }
        if (q5_l == z[i][0]) {
            if (with_spouse == true) {
                q5i += parseInt(z[i][6]);
            } else {
                q5i += parseInt(z[i][7]);
            }
            clb_l = parseInt(z[i][5]);
        }
        if (q5_r == z[i][0]) {
            if (with_spouse == true) {
                q5i += parseInt(z[i][6]);
            } else {
                q5i += parseInt(z[i][7]);
            }
            clb_r = parseInt(z[i][5]);
        }
        if (q5_w == z[i][0]) {
            if (with_spouse == true) {
                q5i += parseInt(z[i][6]);
            } else {
                q5i += parseInt(z[i][7]);
            }
            clb_w = parseInt(z[i][5]);
        }
    }

    //Add points for Q5i to core_factors
    core_factors += parseInt(q5i);
    // Uncomment for testing to see calculation
    // document.getElementById("test_q5i").innerHTML = "Question 5i = " + answer + " || q5i = " + q5i;
    // document.getElementById("test_q5i").innerHTML += "<br />CLBs = " + clb_s + " || CLBl = " + clb_l + " || CLBr = " + clb_r + " || CLBw = " + clb_w;

    // Question 5ii
    answer = input.q5ii;
    //set the first official language based on user selection, the "z" variable then becomes the values from the array further up the code
    // NOTE: original compared fol_lang === "en" but the variable is set to "eng"/"fra"; corrected here.
    // English FOL: SOL options are A=TEF, B=TCF. French FOL: SOL options are A=CELPIP, B=IELTS, E=PTE.
    if (fol_lang === "eng") {
        if (answer === "A") {
            z = tef;
        } else if (answer === "B") {
            z = tcf;
        } else {
            z = [];
        } // "C" = not applicable, or omitted
    } else {
        if (answer == "A") {
            z = celpip;
        } else if (answer == "B") {
            z = ielts;
        } else if (answer == "E") {
            z = pte;
        } else {
            z = [];
        } // "C" = not applicable, or omitted
    }
    q5_s = input["q5ii-sol-speaking"];
    q5_l = input["q5ii-sol-listening"];
    q5_r = input["q5ii-sol-reading"];
    q5_w = input["q5ii-sol-writing"];

    /****Example for  CELPIP:*****/
    /*
			[
				"H", // option value ___ z[i][0]
				"10 - 12",  // option text for Speaking ___ z[i][1]
				"10 - 12",  // option text for Listening ___ z[i][2]
				"10 - 12",  // option text for Reading ___ z[i][3]
				"10 - 12",  // option text for Writing ___ z[i][4]
				"10",  // Canadian Language Benchmark (CLB) score  ___ z[i][5]
				"32", // Score w/ spouse first official language ___ z[i][6]
				"34", // Score w/o spouse first official language ___ z[i][7]
				"6", // Score w/ spouse second official language ___ z[i][8]
				"6", // Score w/o spouse second official language ___ z[i][9]
				"5" // additional points for spouse ___ z[i][10]
			],

			Showing for speaking below, but applies for other categories and tests
		*/

    for (i = 0; i < z.length; i++) {
        if (q5_s == z[i][0]) {
            //if bringing spouse:
            // "6", // Score w/ spouse second official language ___ z[i][8]
            if (with_spouse == true) {
                q5ii += parseInt(z[i][8]);
            }
            //if not bringing spouse:
            //  "6", // Score w/o spouse second official language ___ z[i][9]
            else {
                q5ii += parseInt(z[i][9]);
            }
        }
        if (q5_l == z[i][0]) {
            if (with_spouse == true) {
                q5ii += parseInt(z[i][8]);
            } else {
                q5ii += parseInt(z[i][9]);
            }
        }
        if (q5_r == z[i][0]) {
            if (with_spouse == true) {
                q5ii += parseInt(z[i][8]);
            } else {
                q5ii += parseInt(z[i][9]);
            }
        }
        if (q5_w == z[i][0]) {
            if (with_spouse == true) {
                q5ii += parseInt(z[i][8]);
            } else {
                q5ii += parseInt(z[i][9]);
            }
        }
    }

    // The maximum score if bringing their spouse is 22, so if the cumulative score of q5ii is more than 22, force it to 22.
    if (with_spouse == true) {
        if (q5ii > 22) {
            q5ii = 22;
        }
    }

    //Add the points for q5ii to core_factors
    core_factors += parseInt(q5ii);
    // Uncomment for testing to see calculation
    // document.getElementById("test_q5ii").innerHTML = "Question 5ii = " + answer + " || q5ii = " + q5ii;

    // Question 6i: In the last ten years, how many years of skilled work experience in Canada do you have?
    // Add the points for Question 6 i selections
    answer = input.q6i; // Get selected answer
    // W/ spouse
    if (with_spouse == true) {
        if (answer == "A") {
            q6i = 0;
        } // None or less than 1 year
        else if (answer == "B") {
            q6i = 35;
        } // 1 year
        else if (answer == "C") {
            q6i = 46;
        } // 2 years
        else if (answer == "D") {
            q6i = 56;
        } // 3 years
        else if (answer == "E") {
            q6i = 63;
        } // 4 years
        else if (answer == "F") {
            q6i = 70;
        } // 5 years or more
    }
    // W/O spouse
    else {
        if (answer == "A") {
            q6i = 0;
        } else if (answer == "B") {
            q6i = 40;
        } else if (answer == "C") {
            q6i = 53;
        } else if (answer == "D") {
            q6i = 64;
        } else if (answer == "E") {
            q6i = 72;
        } else if (answer == "F") {
            q6i = 80;
        }
    }
    //Add the points for q6i to core_factors
    core_factors += parseInt(q6i);
    // Uncomment for testing to see calculation
    // document.getElementById("test_q6i").innerHTML = "Question 6i = " + answer + " || q6i = " + q6i;
    // document.getElementById("test_q6i").innerHTML = "Question 6i = " + answer;

    // Question 6ii: In the last 10 years, how many total years of foreign skilled work experience do you have?
    answer = input.q6ii;
    // W/ spouse
    if (with_spouse == true) {
        if (answer == "A") {
            q6ii = 0;
        } else if (answer == "B") {
            q6ii = 35;
        } else if (answer == "C") {
            q6ii = 46;
        } else if (answer == "D") {
            q6ii = 56;
        }
    }
    // W/O spouse
    else {
        if (answer == "A") {
            q6ii = 0;
        } // None or less than a year
        else if (answer == "B") {
            q6ii = 40;
        } // 1 year
        else if (answer == "C") {
            q6ii = 52;
        } // 2 years
        else if (answer == "D") {
            q6ii = 64;
        } // 3 years or more
    }
    // Uncomment for testing to see calculation
    // document.getElementById("test_q6ii").innerHTML = "Question 6ii = " + answer + " || q6ii = " + q6ii;

    /************ START - CORE/HUMAN CAPITAL FACTORS ************/
    /*
		In the result alert, show the breakdown of the accumulated points, and the total for core_factors
	*/
    // (assembled in return statement below)
    /************ END - CORE/HUMAN CAPITAL FACTORS ************/

    //Question 9 is a bonus score question
    // Question 9: Do you have a nomination certificate from a province or territory?
    answer = input.q9;
    // has nomination
    if (answer == "A") {
        q9 = 0;
    }
    // does not have nomination
    else {
        q9 = 600;
    }

    /************ START - SPOUSE FACTORS ************/
    // Question 10(JS) 11(HTML text)
    // What is the highest level of education for which your spouse or common-law partner's has:
    answer = input.q10;
    if (answer == "A") {
        q10 = 0;
    } //None, or less than secondary (high school)
    else if (answer == "B") {
        q10 = 2;
    } //Secondary diploma (high school graduation)
    else if (answer == "C") {
        q10 = 6;
    } //One-year program at a university, college, trade or technical school, or other institute
    else if (answer == "D") {
        q10 = 7;
    } //Two-year program at a university, college, trade or technical school, or other institute
    else if (answer == "E") {
        q10 = 8;
    } //Bachelor's degree (three or more year program at a university, college, trade or technical school, or other institute)
    else if (answer == "F") {
        q10 = 9;
    } //Two or more certificates, diplomas or degrees. One must be for a program of three or more years
    else if (answer == "G") {
        q10 = 10;
    } //Master's degree, or professional degree needed to practice in a licensed profession
    else if (answer == "H") {
        q10 = 10;
    } //Doctoral level university degree (PhD)
    // Uncomment for testing to see calculation
    // document.getElementById("test_q10").innerHTML = "Question 10 = " + answer;

    // Question 11: In the last ten years, how many years of skilled work experience in Canada does your spouse/common-law partner have?
    answer = input.q11;
    if (answer == "A") {
        q11 = 0;
    } // None or less than a year
    else if (answer == "B") {
        q11 = 5;
    } // 1 year
    else if (answer == "C") {
        q11 = 7;
    } // 2 years
    else if (answer == "D") {
        q11 = 8;
    } // 3 years
    else if (answer == "E") {
        q11 = 9;
    } // 4 years
    else if (answer == "F") {
        q11 = 10;
    } // 5 years or more
    // Uncomment for testing to see calculation
    // document.getElementById("test_q11").innerHTML = "Question 11 = " + answer;

    // Question 12i
    // Did your spouse or common-law partner take a language test? If so, which one?
    // This is the same logic as Question 5 above in the core factors except just for the spouse.
    answer = input.q12i;
    if (answer == "A") {
        z = celpip;
    } else if (answer == "B") {
        z = ielts;
    } else if (answer == "E") {
        z = pte;
    } else if (answer == "C") {
        z = tef;
    } else if (answer == "D") {
        z = tcf;
    } else if (answer == "F") {
        z = [];
    } // no test taken

    var q12_s, q12_l, q12_r, q12_w;
    q12_s = input["q12ii-fol-speaking"];
    q12_l = input["q12ii-fol-listening"];
    q12_r = input["q12ii-fol-reading"];
    q12_w = input["q12ii-fol-writing"];

    var s_clb_s, s_clb_l, s_clb_r, s_clb_w;

    /****Example for  CELPIP:*****/
    /*
			[
				"H", // option value ___ z[i][0]
				"10 - 12",  // option text for Speaking ___ z[i][1]
				"10 - 12",  // option text for Listening ___ z[i][2]
				"10 - 12",  // option text for Reading ___ z[i][3]
				"10 - 12",  // option text for Writing ___ z[i][4]
				"10",  // Canadian Language Benchmark (CLB) score  ___ z[i][5]
				"32", // Score w/ spouse first official language ___ z[i][6]
				"34", // Score w/o spouse first official language ___ z[i][7]
				"6", // Score w/ spouse second official language ___ z[i][8]
				"6", // Score w/o spouse second official language ___ z[i][9]
				"5" // additional points for spouse ___ z[i][10]
			],

			Showing for speaking below, but applies for other categories and tests
		*/

    for (i = 0; i < z.length; i++) {
        if (q12_s == z[i][0]) {
            // "5" // additional points for spouse ___ z[i][10]
            q12i += parseInt(z[i][10]);
            // "10",  // Canadian Language Benchmark (CLB) score  ___ z[i][5]
            s_clb_s = parseInt(z[i][5]);
        }
        if (q12_l == z[i][0]) {
            q12i += parseInt(z[i][10]);
            s_clb_l = parseInt(z[i][5]);
        }
        if (q12_r == z[i][0]) {
            q12i += parseInt(z[i][10]);
            s_clb_r = parseInt(z[i][5]);
        }
        if (q12_w == z[i][0]) {
            q12i += parseInt(z[i][10]);
            s_clb_w = parseInt(z[i][5]);
        }
    }
    // Uncomment for testing to see calculation
    // document.getElementById("test_q12i").innerHTML = "Question 12i = " + answer + " || q12i = " + q12i;
    // document.getElementById("test_q12ii").innerHTML = "Question 12ii = CLBs = " + s_clb_s + " || CLBl = " + s_clb_l + " || CLBr = " + s_clb_r + " || CLBw = " + s_clb_w;

    //add up scores for spouse factors and show breakdown + total in the results screen
    spouse_factors = q10 + q11 + q12i;
    // (breakdown assembled in return statement below)
    /************ END - SPOUSE FACTORS ************/

    /************ START - SKILL FACTORS ************/

    /************ START - Education A ************/
    /*
		Education A = Points for education and CLB
			User selected higher than secondary scool
			AND
			Their CLB scores are between 7-9, or 9+
	*/
    // get selected answer for q4
    var q4_answer = input.q4;
    var educationA = 0;

    // If education level option A or B, no points are awarded.
    if (q4_answer == "A" || q4_answer == "B") {
        educationA = 0;
    }
    // NOTE: Don't know why this isn't calculated anymore and if it can be removed:
    /*
	else if (clb_s <= 6 || clb_l < 6 || clb_r < 6 || clb_w < 6){
		educationA = 0;
	}*/
    // If education level is C-E, and CLB levels are between seven and nine, 13 points are awarded. If CLB levels are all higher than nine, 25 points, otherwise, no points.
    else if (q4_answer == "C" || q4_answer == "D" || q4_answer == "E") {
        if (clb_s < 7 || clb_l < 7 || clb_r < 7 || clb_w < 7) {
            educationA = 0;
        } else if (clb_s >= 9 && clb_l >= 9 && clb_r >= 9 && clb_w >= 9) {
            educationA = 25;
        } else {
            educationA = 13;
        }
    }
    // If education level is F-H, and CLB levels are between seven and nine, 25 points are awarded. If CLB levels are all higher than nine, 50 points, otherwise, no points.
    else if (q4_answer == "F" || q4_answer == "G" || q4_answer == "H") {
        if (clb_s < 7 || clb_l < 7 || clb_r < 7 || clb_w < 7) {
            educationA = 0;
        } else if (clb_s >= 9 && clb_l >= 9 && clb_r >= 9 && clb_w >= 9) {
            educationA = 50;
        } else {
            educationA = 25;
        }
    }
    /************ END - Education A ************/

    /************ START - Education B ************/
    /*
		Education B = Points for education and Canadian work experience
			User selected higher than secondary scool
			AND
			They have 1 or more years of experience
	*/
    var q4_answer = input.q4; //education
    var q6i_answer = input.q6i; //work experience
    var educationB = 0;

    // calculates number of points awarded based on CLB score
    /* If education level
			A (None, or less than secondary (high school))
			B (Secondary diploma (high school graduation))
		no points are awarded.
	*/
    if (q4_answer == "A" || q4_answer == "B") {
        educationB = 0;
    } /* If education level
			C (One-year program at a university, college, trade or technical school, or other institute)
			D (Two-year program at a university, college, trade or technical school, or other institute)
			E (Bachelor's degree (three or more year program at a university, college, trade or technical school, or other institute))
	*/ else if (q4_answer == "C" || q4_answer == "D" || q4_answer == "E") {
        // if work experience is none or less than year = 0 points
        if (q6i_answer == "A") {
            educationB = 0;
        }
        // if work experience is 1 year = 13 points
        else if (q6i_answer == "B") {
            educationB = 13;
        }
        // if work experience is more than 1 year = 25 points
        else {
            educationB = 25;
        }
    } /* If education level
			F (Two or more certificates, diplomas or degrees. One must be for a program of three or more years)
			G (Master's degree, or professional degree needed to practice in a licensed profession (see Help))
			H (Doctoral level university degree (PhD))
	*/ else if (q4_answer == "F" || q4_answer == "G" || q4_answer == "H") {
        // if work experience is none or less than year = 0 points
        if (q6i_answer == "A") {
            educationB = 0;
        }
        // if work experience is 1 year
        else if (q6i_answer == "B") {
            educationB = 25;
        }
        // if work experience is more than 1 year
        else {
            educationB = 50;
        }
    }

    /************ END - Education B ************/

    var educationTot = 0;
    // Maximum score for education is 50, if it's higher, force it to 50
    /*
		NOTE: this code is redundant.
		Would replace with:
		educationTot = educationA + educationB
		if (educationTot > 50) {educationTot = 50}

	*/
    if (educationA + educationB > 50) {
        educationTot = 50;
    } else {
        educationTot = educationA + educationB;
    }
    if (educationTot > 50) {
        educationTot = 50;
    }
    /************ END - Education ************/

    //Calculate score based on CLB scores and years of foreign work experience
    var q6i_answer = input.q6i;
    var q6ii_answer = input.q6ii;
    var foreign_xp_1 = 0;
    var foreign_xp_2 = 0;

    // If no or less than 1 year of foreign work experience, no points
    if (q6ii_answer == "A") {
        foreign_xp_1 = 0;
        foreign_xp_2 = 0;
    }
    // If between 1-2 years of foreign work experience AND based on CLB score
    else if (q6ii_answer == "B" || q6ii_answer == "C") {
        // CLB less than 7, no points
        if (clb_s < 7 || clb_l < 7 || clb_r < 7 || clb_w < 7) {
            foreign_xp_1 = 0;
        }
        // CLB less than 9+, 25 points
        else if (clb_s >= 9 && clb_l >= 9 && clb_r >= 9 && clb_w >= 9) {
            foreign_xp_1 = 25;
        }
        // CLB between 7 & 9, 13 points
        else {
            foreign_xp_1 = 13;
        }

        // Additional points for canadian work experience
        // None or less than 1 year
        if (q6i_answer == "A") {
            foreign_xp_2 = 0;
        }
        // 1 year
        else if (q6i_answer == "B") {
            foreign_xp_2 = 13;
        }
        // more than 1 year
        else if (q6i_answer == "C" || q6i_answer == "D" || q6i_answer == "E" || q6i_answer == "F") {
            foreign_xp_2 = 25;
        }
    }
    // If 3+ years of foreign work experience AND based on CLB score
    else if (q6ii_answer == "D") {
        // CLB less than 7, no points
        if (clb_s < 7 || clb_l < 7 || clb_r < 7 || clb_w < 7) {
            foreign_xp_1 = 0;
        }
        // CLB less than 9+, 50 points
        else if (clb_s >= 9 && clb_l >= 9 && clb_r >= 9 && clb_w >= 9) {
            foreign_xp_1 = 50;
        }
        // CLB between 7 & 9, 25 points
        else {
            foreign_xp_1 = 25;
        }

        // Additional points for canadian work experience
        // None or less than 1 year
        if (q6i_answer == "A") {
            foreign_xp_2 = 0;
        }
        // 1 year
        else if (q6i_answer == "B") {
            foreign_xp_2 = 25;
        }
        // more than 1 year
        else if (q6i_answer == "C" || q6i_answer == "D" || q6i_answer == "E" || q6i_answer == "F") {
            foreign_xp_2 = 50;
        }
    }

    var foreign_xp_tot = 0;
    // Ad up the points for foreign experience and additional points for canadian experience
    //the maximm score is 50, so if more force it to 50
    if (foreign_xp_1 + foreign_xp_2 > 50) {
        foreign_xp_tot = 50;
    } else {
        foreign_xp_tot = foreign_xp_1 + foreign_xp_2;
    }
    if (foreign_xp_tot > 50) {
        foreign_xp_tot = 50;
    }

    // Certificate of qualifications
    var q7_answer = input.q7;
    var certificate = 0;

    //If they have a certificate
    if (q7_answer == "B") {
        // And their CLB score is lower than 5, no points
        if (clb_s < 5 || clb_l < 5 || clb_r < 5 || clb_w < 5) {
            certificate = 0;
        }
        // And their CLB score is higher than 7, 50 points
        else if (clb_s >= 7 && clb_l >= 7 && clb_r >= 7 && clb_w >= 7) {
            certificate = 50;
        }
        // And their score is between 5 and 7, 25 points
        else {
            certificate = 25;
        }
    }
    //If they don't have a certificate, no points
    else {
        certificate = 0;
    }
    // Uncomment for testing to see calculation
    // document.getElementById("test_q7").innerHTML = "Question 7 = " + q7_answer;

    //Add up score for skill_factors.
    //Education + Foreign work experience + Certificate of qualification
    skill_factors = educationTot + foreign_xp_tot + certificate;

    //The maximum score for skill factor is 100
    if (skill_factors > 100) {
        skill_factors = 100;
    }

    // (breakdown assembled in return statement below)
    /************ END - SKILL FACTORS ************/

    // Bonus Points
    var subtotal, grandtotal;

    // get the selected values for all bonus point questions
    var q4c_answer = input.q4c;
    var q8_answer = input.q8;
    var q8a_answer = input.q8a;
    var q9_answer = input.q9;

    var q5ii_answer = input["q5i-a"];
    var q5ii_speaking = input["q5i-b-speaking"];
    var q5ii_listening = input["q5i-b-listening"];
    var q5ii_reading = input["q5i-b-reading"];
    var q5ii_writing = input["q5i-b-writing"];

    var q5iii_answer = input.q5ii;
    var q5iii_speaking = input["q5ii-sol-speaking"];
    var q5iii_listening = input["q5ii-sol-listening"];
    var q5iii_reading = input["q5ii-sol-reading"];
    var q5iii_writing = input["q5ii-sol-writing"];

    var q10i_answer = input.q10i;

    // canadian study experience
    var study_bonus = 0;
    /* Bonus points if
		B = One- or two-year diploma or certificate
		C = Degree, diploma or certificate of three years or longer OR a Master's, professional or doctoral degree of at least one academic year
	*/
    if (q4c_answer == "B") {
        study_bonus = 15;
    } else if (q4c_answer == "C") {
        study_bonus = 30;
    }

    //add to cummulative score
    bonus_factors += study_bonus;

    // job offer
    var job_bonus = 0;
    /* Bonus points if
		Said yes to a valid job offer
			And NOC TEER 0 Major group 00 = 200
			And NOC TEER 1, 2 or 3, or any TEER 0 other than Major group 00 = 50 points
	*/

    /*if(q8_answer == "B" || q8_answer == "C" ){
		if(q8a_answer == "A"){job_bonus = 200}
		else if(q8a_answer == "B"){job_bonus = 50}
	}*/

    //add to cummulative score
    bonus_factors += job_bonus;

    // Question 9 - provincial nomination
    var prov_nom_bonus = 0;
    // Bonus points if they have a nomination
    if (q9_answer == "B") {
        prov_nom_bonus = 600;
    }

    bonus_factors += prov_nom_bonus;

    // French skills
    var french_bonus = 0;

    // Check if user answered french as official language
    // if user took a french test (TEF = C or TCF = D) then continue, else no bonus score for first official language and end if statement.
    // if user didn't take an English test OR if user scored higher than CLB 4
    // = 25 points
    // if user took an English test AND user scored above CLB5
    // = 50 points

    // if user took an English test and user took a French second test
    // if user scored higher than 7 and if user scored higher than CLB 5
    // = 50
    // if user scored higher than 7
    // = 25

    // if TEF or TCF
    if (q5ii_answer == "C" || q5ii_answer == "D") {
        // If user scored higher than 7 (E to H)
        if (
            (q5ii_speaking == "E" || q5ii_speaking == "F" || q5ii_speaking == "G" || q5ii_speaking == "H") &&
            (q5ii_listening == "E" || q5ii_listening == "F" || q5ii_listening == "G" || q5ii_listening == "H") &&
            (q5ii_reading == "E" || q5ii_reading == "F" || q5ii_reading == "G" || q5ii_reading == "H") &&
            (q5ii_writing == "E" || q5ii_writing == "F" || q5ii_writing == "G" || q5ii_writing == "H")
        ) {
            //french_bonus = 50;
            if (q5iii_answer == "A" || q5iii_answer == "B") {
                if (
                    q5iii_speaking != "A" &&
                    q5iii_speaking != "B" &&
                    q5iii_listening != "A" &&
                    q5iii_listening != "B" &&
                    q5iii_reading != "A" &&
                    q5iii_reading != "B" &&
                    q5iii_writing != "A" &&
                    q5iii_writing != "B"
                ) {
                    french_bonus = 50;
                } else {
                    french_bonus = 25;
                }
            } else {
                french_bonus = 25;
            }
        }
    } else if (q5ii_answer == "A" || q5ii_answer == "B" || q5ii_answer == "E") {
        if (q5iii_answer == "A" || q5iii_answer == "B") {
            if (
                (q5iii_speaking == "E" || q5iii_speaking == "F" || q5iii_speaking == "G" || q5iii_speaking == "H") &&
                (q5iii_listening == "E" ||
                    q5iii_listening == "F" ||
                    q5iii_listening == "G" ||
                    q5iii_listening == "H") &&
                (q5iii_reading == "E" || q5iii_reading == "F" || q5iii_reading == "G" || q5iii_reading == "H") &&
                (q5iii_writing == "E" || q5iii_writing == "F" || q5iii_writing == "G" || q5iii_writing == "H")
            ) {
                french_bonus = 25;
                if (
                    (q5ii_speaking == "C" ||
                        q5ii_speaking == "D" ||
                        q5ii_speaking == "E" ||
                        q5ii_speaking == "F" ||
                        q5ii_speaking == "G" ||
                        q5ii_speaking == "H") &&
                    (q5ii_listening == "C" ||
                        q5ii_listening == "D" ||
                        q5ii_listening == "E" ||
                        q5ii_listening == "F" ||
                        q5ii_listening == "G" ||
                        q5ii_listening == "H") &&
                    (q5ii_reading == "C" ||
                        q5ii_reading == "D" ||
                        q5ii_reading == "E" ||
                        q5ii_reading == "F" ||
                        q5ii_reading == "G" ||
                        q5ii_reading == "H") &&
                    (q5ii_writing == "C" ||
                        q5ii_writing == "D" ||
                        q5ii_writing == "E" ||
                        q5ii_writing == "F" ||
                        q5ii_writing == "G" ||
                        q5ii_writing == "H")
                ) {
                    french_bonus = 50;
                }
            }
        }
    }

    //add to cummulative score
    bonus_factors += french_bonus;

    // Question 10 - Brother or sister in Canada
    var sibling_bonus = 0;
    // Bonus if sibling PR of canada
    if (q10i_answer == "B") {
        sibling_bonus = 15;
    }
    //add to cummulative score
    bonus_factors += sibling_bonus;

    // Bonus score has maximym of
    if (bonus_factors > 600) {
        bonus_factors = 600;
    }

    // calculate sub total for all factors
    subtotal = core_factors + spouse_factors + skill_factors;

    // add up subtotal (factors) to bonus factors
    grandtotal = subtotal + bonus_factors;

    return {
        eligible: true,
        score: grandtotal,
        breakdown: {
            coreHumanCapital: {
                age: parseInt(q3),
                education: parseInt(q4),
                firstOfficialLanguage: q5i,
                secondOfficialLanguage: q5ii,
                canadianWorkExperience: q6i,
                subtotal: core_factors,
            },
            spouseFactors: {
                education: q10,
                canadianWorkExperience: q11,
                firstOfficialLanguage: q12i,
                subtotal: spouse_factors,
            },
            skillTransferability: {
                educationAndLanguage: educationA,
                educationAndCanadianExperience: educationB,
                foreignExperienceAndLanguage: foreign_xp_1,
                foreignExperienceAndCanadian: foreign_xp_2,
                certificateOfQualification: certificate,
                subtotal: skill_factors,
            },
            additionalPoints: {
                provincialNomination: prov_nom_bonus,
                jobOffer: job_bonus,
                canadianStudy: study_bonus,
                sibling: sibling_bonus,
                frenchLanguageSkills: french_bonus,
                subtotal: bonus_factors,
            },
        },
    };
}

// CLI entry point — only runs when this file is executed directly, not when imported
if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const { values, positionals } = parseArgs({
        options: { help: { type: "boolean", short: "h", default: false } },
        allowPositionals: true,
    });

    if (values.help || (!positionals.length && process.stdin.isTTY)) {
        printHelp();
        process.exit(values.help ? 0 : 1);
    }

    const [file] = positionals;
    const raw = !file || file === "-" ? readFileSync("/dev/stdin", "utf8") : readFileSync(file, "utf8");

    const result = calculate(JSON.parse(raw));
    process.stdout.write(JSON.stringify(result, null, 2) + "\n");
}
