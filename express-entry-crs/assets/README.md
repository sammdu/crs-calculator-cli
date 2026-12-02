# IRCC scoring script

`ircc-crs.js` is a copy of the active inline calculator script from *Express Entry: Check your score*, published by Immigration, Refugees and Citizenship Canada. Retrieved December 2, 2026. [Original page](https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/check-score.html)

The copy is provided for non-commercial use. Commercial redistribution requires prior written permission from IRCC. [IRCC terms and conditions](https://www.canada.ca/en/immigration-refugees-citizenship/corporate/terms-conditions.html#ownership)

Run these commands from the repository root to update the saved script and check the CLI against it.

```sh
npm --prefix express-entry-crs/scripts run update-crs-script
npm --prefix express-entry-crs/scripts test
```

Update the retrieval date after reviewing the diff.
