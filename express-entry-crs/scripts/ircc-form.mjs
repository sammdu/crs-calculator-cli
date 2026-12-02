import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { Script, createContext } from "node:vm";

const source = new URL("../assets/ircc-crs.js", import.meta.url);
const filename = fileURLToPath(source);
const marker = "grandtotal = subtotal + bonus_factors;";
let original;
let calculator;

// Expose the score variables before IRCC renders them as HTML.
const result = `
    window.scoreResult = {
        score: grandtotal,
        breakdown: {
            coreHumanCapital: {
                age: Number(q3),
                education: Number(q4),
                firstOfficialLanguage: q5i,
                secondOfficialLanguage: q5ii,
                canadianWorkExperience: q6i,
                labourMarketIntegration: {
                    highWageCanadianWorkExperience: high_wage_canadian_points,
                    highWageJobOffer: high_wage_job_offer_points,
                    points: lmi_factor,
                },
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
`;
export function countsSpouse({ q1, q2i, q2ii }) {
    return ["B", "E"].includes(q1) && q2i === "A" && q2ii === "B";
}

export function openIrccForm({ capture = true } = {}) {
    original ??= readFileSync(source, "utf8");
    if (capture && !calculator) {
        const sections = original.split(marker);
        if (sections.length !== 2) throw new Error("Could not locate the IRCC score in assets/ircc-crs.js.");
        calculator = new Script(sections.join(marker + result), { filename });
    }
    const script = capture ? calculator : new Script(original, { filename });
    const outputs = {};
    let answers = {};
    let submitForm;
    const context = createContext({
        window: {},
        document: { getElementById: (id) => (outputs[id] ??= { style: {} }) },
        $: (selector) => ({
            append() {},
            change() {},
            empty() {},
            submit(handler) {
                if (selector === "#crs-form") submitForm = handler;
            },
            val() {
                return answers[selector.split(" ")[0].slice(1)] ?? "badvalue";
            },
        }),
    });
    script.runInContext(context);
    return {
        ages: context.q3_age,
        tests: { celpip: context.celpip, ielts: context.ielts, tef: context.tef, tcf: context.tcf, pte: context.pte },
        submit(profile) {
            answers = profile;
            context.with_spouse = countsSpouse(profile);
            context.populate_q5ii(profile["q5i-a"]);
            submitForm({ preventDefault() {} });
            return structuredClone(context.window.scoreResult ?? outputs);
        },
    };
}
