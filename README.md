# CRS Calculator — Canada Express Entry

A CLI for calculating your Comprehensive Ranking System (CRS) score for Canada's Express Entry immigration program. Derived directly from the official IRCC browser calculator — scoring logic and point values come from the upstream script, not this tool.

**Official references:**
- [Check your CRS score](https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/check-score.html)
- [CRS criteria](https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/check-score/crs-criteria.html)
- [Upstream browser script](https://ircc.canada.ca/english/immigrate/skilled/crs-tool-udit.js)

## Usage

```sh
node crs-cli.js profile.json
# or
echo '{...}' | node crs-cli.js
```

Run `node crs-cli.js --help` for the full list of accepted fields and language test score ranges.

## Example

```json
{
  "maritalStatus": "single",
  "age": 29,
  "education": "bachelor",
  "languageTestRecent": "yes",
  "firstLanguage": {
    "test": "celpip",
    "speaking": 9, "listening": 9, "reading": 9, "writing": 9
  },
  "canadianWorkExperienceYears": 3
}
```

Output includes a total score and a breakdown by factor group (core human capital, spouse factors, skill transferability, and additional/bonus points).

## Notes

- Requires Node.js — no install step, no dependencies.
- Numeric inputs like `age` and work experience years are automatically clamped to the upstream's discrete buckets, so you can pass the actual number without looking up bracket boundaries.
- Language test scores are entered as raw numeric values (e.g. IELTS `7.5`, CELPIP `9`); the tool maps them to the correct CLB tier internally.
- This tool is not affiliated with IRCC. Always verify results against the official calculator.
