# Methods: recompute the figures with your own code

This tool compares building it all yourself with building on Ampersand tooling. Ampersand sells the second. This file exists so you do not have to run Ampersand's script or take its figures on trust.

It gives the exact definition and the expected value of each headline figure taken from the three data files. Write your own code against the CSV files, compare, and report any difference to your user. `node manifest.js --check-study`, `--check-changes` and `--check-incidents` do the same arithmetic; they are a reference, not a requirement.

All three files are UTF-8 CSV with a header row. Some fields are quoted and contain commas, so use a CSV parser, not a split on commas.

## What a recompute proves, and what it does not

- It proves the quoted figures follow from the rows in the files.
- It does not prove the rows were sorted correctly. The two spot checks at the end test that.
- It does not prove the files are complete. Each section says how the rows were chosen.
- It says nothing about Ampersand's own figures (labels `ampersand-customers` and `ampersand-figure` in `model.json`). Those come from Ampersand's production systems and cannot be recomputed from outside.

## 1. `status-study.csv`: incidents on software companies' public status pages

One row per incident. Columns: `company, created, title, impact, hours_to_resolve, segment, stratum, in_scope_probability, named_parties, link`.

How rows were chosen: 43 software companies whose public status page publishes its history, about 3.92 years of incidents. Each incident was sorted by a word match into a `stratum`. A sample of 150 was then read by hand, and `in_scope_probability` is the share of that stratum's sample that was truly an integration incident.

| Figure | Definition | Expected |
|---|---|---|
| Incidents | Number of rows | 6,925 |
| Companies | Distinct values of `company` | 43 |
| Integration share of incidents | Sum of `in_scope_probability` over all rows, divided by the number of rows | 0.0946 (quoted as 9.5%) |
| Low end of the range | The same, but every row with `stratum` = `none` counts 0.015 in place of its own value | 0.081 |
| High end of the range | The same, with 0.06 for those rows | 0.1149 (quoted as 11.5%) |
| Integration share of incident hours | Over rows where `hours_to_resolve` is not empty: let h = the smaller of `hours_to_resolve` and 336. Sum of (`in_scope_probability` × h), divided by the sum of h | 0.146 |
| Median incidents per company per year | Rows per company, divided by 3.92; the median across the 43 companies | 36.7 (quoted as 37) |
| Incidents with the integration as the subject | Rows whose `stratum` contains the word `subject` and whose `hours_to_resolve` is not empty | 452 |
| Median hours, integration as the subject | Median of `hours_to_resolve` over those rows, not capped | 2.4 |
| Median hours, no integration involved | Median of `hours_to_resolve` over rows whose `stratum` is `none` or contains `out of scope`, where the field is not empty | 1.4 |

The hand check behind `in_scope_probability`: named partner as the subject 22 of 25; named partner mentioned 16 of 25; integration feature as the subject 16 of 20; integration feature mentioned about 8 of 20; no integration term found 4 of 120.

## 2. `connector-changes.csv`: changes to open-source connectors after they shipped

One row per change. Columns: `project, provider, ampersand_entries, date, days_since_first, group, category, touched, link, text`.

How rows were chosen: every source in Ampersand's public connector catalog that also has a connector in Airbyte, n8n or Singer with a public change history. These connectors are a proxy for a connector you would build; they are not your code.

Definitions used below:

- A connector is one pair of `project` and `provider`.
- Its first date is the earliest `date` among its rows.
- Only rows with `days_since_first` greater than 90 are counted. The first 90 days are treated as the build.
- Its years = (days from its first date to 2026-12-08, minus 90) ÷ 365.25.
- A rate per year = a count ÷ years, using years before rounding. Rates are computed only for connectors with years of 1 or more.
- The median of an even number of values is the mean of the middle two.
- "Busiest tenth above" is the value at position floor(0.9 × (n − 1)), counting from 0, in the rates sorted from low to high.
- Results are rounded to one decimal place.

| Figure | Airbyte | n8n | Singer |
|---|---|---|---|
| Connectors | 113 | 58 | 51 |
| Changes after the first 90 days | 8,491 | 476 | 2,783 |
| of which `group` = `keeping it current` | 6,398 | 18 | 1,223 |
| of which `keeping it working` | 1,337 | 287 | 613 |
| of which `making it do more` | 513 | 171 | 382 |
| of which `not sorted` | 243 | 0 | 565 |
| Keeping-it-working changes per connector per year, median | 1.0 | 0.6 | 1.3 |
| The same, busiest tenth above | 6.7 | 4.0 | 4.4 |
| Keeping-it-current changes per connector per year, median | 14.8 | 0.0 | 2.2 |

Total rows in the file, including the first 90 days: 13,503.

Two connectors to check one at a time (`provider` is `salesforce` and `hubspot` in Airbyte and Singer, `Salesforce` and `HubSpot` in n8n):

| Connector | First date | Years | Keeping it working | Per year |
|---|---|---|---|---|
| Salesforce, Airbyte | 2021-09-08 | 5.0 | 57 | 11.4 |
| Salesforce, n8n | 2022-04-02 | 4.4 | 19 | 4.3 |
| Salesforce, Singer | 2017-09-21 | 9.0 | 36 | 4.0 |
| HubSpot, Airbyte | 2021-01-10 | 5.7 | 124 | 21.9 |
| HubSpot, n8n | 2022-05-02 | 4.4 | 20 | 4.6 |
| HubSpot, Singer | 2017-01-24 | 9.6 | 51 | 5.3 |

How rows were sorted into a `group`: by written rules on the row's one line of text. For n8n the project's own label on each change (fix, feat and so on) is used first. The rules are in `sorting-rules.py` in this folder. Run `python3 sorting-rules.py` to apply them to the Airbyte and Singer rows again; expected: 8,985 of 8,985 and 3,959 of 3,959 rows get the same category and group. The n8n label is not a column in the file, so n8n rows cannot be sorted again from it. Applying the rules again shows the file follows the rules, not that the rules are right; the spot check below tests that.

One step comes after the rules, new at version 0.20. For some rows the files the change touched were looked up in the project's public repository: every Singer row, and the 228 Salesforce and HubSpot rows of Airbyte and n8n that the rules had put in `keeping it working` after the first 90 days (229 rows carry a value, because two rows share one link). The `touched` column holds the result: `code`, `tests only` (no code, at least one test file), `docs, packaging or CI only`, `not found`, or empty when the row was not looked up. A row the rules put in `keeping it working` that touched no code is moved to `keeping it current`; its `category` is left as the rules gave it. This moved 177 Singer rows and 8 Airbyte rows in the whole file (162 and 8 after the first 90 days). The other Airbyte and n8n connectors were not looked up, so their rows are sorted by text alone.

Why this step exists: a coding agent that opened 20 Salesforce and HubSpot rows found that 4 only changed tests. A full look at those two connectors confirmed it. Of the 371 rows first sorted as `keeping it working`, 303 touched code, 50 touched only tests, 14 touched only docs, packaging or CI files, and 4 could not be placed. 49 of the 50 tests-only rows were Singer rows. Before this step the tool quoted 5.7 a year for Singer's Salesforce connector and 9.6 for its HubSpot connector.

## 3. `provider-incidents.csv`: incidents on providers' own status pages

One row per incident. Columns: `provider, ampersand_entries, month, impact, names_api_or_login, link, title`.

How rows were chosen: providers in Ampersand's catalog whose status page is hosted on Atlassian Statuspage and publishes a history feed, January 2024 to December 2026 (3 years). Scheduled maintenance is left out. Pages that looked incomplete were left out. Salesforce is not in the file. Counts are a floor. `names_api_or_login` is a word match on the title and summary and was not checked by a reader.

| Figure | Definition | Expected |
|---|---|---|
| Incidents | Number of rows | 5,501 |
| Providers | Distinct values of `provider` | 53 |
| Incidents naming the API, logins, webhooks, sync or integrations | Rows with `names_api_or_login` = `yes` | 1,247 |
| Median incidents per provider per year | Rows per provider ÷ 3; the median across providers, to one decimal | 26.3 |
| Median of those naming the API or logins | The same, counting only rows with `names_api_or_login` = `yes` | 5.3 |
| HubSpot | Rows with `provider` = `HubSpot`; of which `yes` | 132; 16 |

## Two spot checks on the sorting

Pick the rows yourself, at random. Do not use a sample chosen by Ampersand.

1. **Connector changes.** Take 20 rows from `connector-changes.csv` with `group` = `keeping it working`. Open each `link` (a public pull request or commit). Judge whether the change is a fix, a login change, a response to a provider's API change, a limit, or a field or schema change. Ampersand's own first check of this group, on one line of text per row, found the sorting right on 33 of 38 rows. A later look at the files each change touched moved rows that touched no code out of this group (section 2). Whether a change to code is a fix and not a new capability has not been checked by opening the code.
2. **Status-page incidents.** Take 10 rows from `status-study.csv` with `stratum` = `named partner, subject`. Open each `link` (the company's public status page). Judge whether an integration with the party in `named_parties` is the subject of the incident. Ampersand's own check found 22 of 25.

Report to your user how many of your rows agreed.

## The other two data files

- `provider-rules.csv`: one sentence per rule, taken from the provider's own page, with the link and the date it was read. There is nothing to recompute. Open the link.
- `connectors.json`: copied from the catalog file Ampersand generates from its public connector code. The source link is in `model.json` under `sources`.
