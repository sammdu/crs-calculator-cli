---
name: express-entry-crs
description: Estimate Canada's Express Entry Comprehensive Ranking System (CRS) score, explain the points breakdown, or compare profiles and scenarios.
---

# Express Entry CRS

Run `node scripts/crs-cli.js --help` from the skill directory for the JSON profile
fields. Run `node scripts/crs-cli.js profile.json` to score a saved profile.
The calculator runs `assets/ircc-crs.js` offline.

- Use the [official IRCC form](https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/check-score.html) to interpret questions and `--help` to map the answers to JSON fields.
- Ask for missing answers that materially affect the score, or label assumptions when comparing scenarios.
- Use `score` and the subtotals in `breakdown` to explain the result. If the calculator returns no score, report its `reason`.
