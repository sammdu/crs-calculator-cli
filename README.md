# Canada Express Entry CRS Calculator

Calculate your Comprehensive Ranking System (CRS) score and see the points for each factor. The CLI runs a local copy of IRCC's calculator.

- Score a profile from a JSON file.
- Change profile fields and compare the score and points breakdown across scenarios.

## Quick start

Run the calculator with Node.js 20 or later.

```sh
node crs-cli.js profile.json
```

Save the example below as `profile.json`.

```json
{
    "maritalStatus": "single",
    "age": 29,
    "education": "bachelor",
    "languageTestRecent": "yes",
    "firstLanguage": {
        "test": "celpip",
        "speaking": 9,
        "listening": 9,
        "reading": 9,
        "writing": 9
    },
    "canadianWorkExperienceYears": 3
}
```

### Read a profile from standard input

```sh
echo '{"maritalStatus":"single","age":29,"education":"bachelor","firstLanguage":{"test":"celpip","speaking":9,"listening":9,"reading":9,"writing":9},"canadianWorkExperienceYears":3}' | node crs-cli.js
```

Run `node crs-cli.js --help` for all profile fields.

## Agent skill

Copy the [`express-entry-crs/` folder](express-entry-crs/) to your agent's skills directory. Ask the agent to calculate a score and explain the breakdown.

## References

- [IRCC's calculator](https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/check-score.html)
- [Saved script, update instructions, and reuse terms](express-entry-crs/assets/README.md)

## Development

```sh
npm --prefix express-entry-crs/scripts test
```
