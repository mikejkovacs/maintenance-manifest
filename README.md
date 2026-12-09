# The Maintenance Manifest

Version 0.20 (draft), 2026-12-09.

A list of the work it takes to keep a customer-facing integration running after it is built, with the size of each item where a number exists and the source of every number. It shows the same list twice: once for building it all yourself with a coding agent, once for building with Ampersand tooling. It shows what three open-source projects record about how often a connector is changed after it ships. It also shows what Ampersand's connector does today for each source you pick, including what it does not do.

## What is in it

A checklist of 12 kinds of upkeep work. Each is shown twice: building it all yourself, and building on Ampersand tooling.

Data an agent can recompute. Every row has a link to its public source.

- 13,503 changes to open-source connectors (Airbyte, n8n, Singer): how often a connector has to change after it ships, and why.
- 6,925 incidents from the public status pages of 43 software companies: how often integrations break, and for how long.
- 5,501 incidents from the status pages of 53 providers. A provider is the system on the other side of the integration, such as HubSpot or Stripe.

Facts an agent can check at the source.

- Providers' own rules on API versions and logins.
- What Ampersand's connector supports today for 251 systems, taken from its public code, including what it does not support.

What Ampersand sees across its customers: how often logins break, and how often they get reconnected.

Eight questions to ask any vendor, with Ampersand's public answers.

1. Where do my end users' tokens and records go, and can the tool run in my own cloud?
2. Is the unit of the tool the end user, with each one's setup, limits and logs kept apart?
3. Does it read and write each end user's custom fields and custom objects?
4. How do changes arrive in real time, and what does that need in each end user's Salesforce?
5. Is it priced per connected customer, or by use?
6. Can I leave?
7. What is open source, and can I run it myself?
8. When one end user's sync fails, who can see why, and how?

The tool is meant to help people understand what's involved in maintaining complex integrations and is not meant to imply a specific verdict or best fit for all scenarios.

## Run it

This part is for your coding agent. Point it at this repository and it will run this itself.

You need Node.js. Nothing to install.

```
node manifest.js --systems salesforce,hubspot --direction read-write --end-users 100
```

- `--systems`: one or more sources, separated by a comma. `node manifest.js --list` shows all of them. Measured sizes are held for `salesforce` and `hubspot` only.
- `--direction`: `read` or `read-write`.
- `--end-users`: how many of your customers will connect an account.
- `--json`: the same result as JSON.
- `--sources`: the list of sources.
- `--check-study`: recompute the status-page figures from `status-study.csv`.
- `--check-changes`: recompute the open-source connector figures from `connector-changes.csv`.
- `--check-incidents`: recompute the provider status-page figures from `provider-incidents.csv`.

## Check it

- To recompute the figures with your own code, without running this script, use `METHODS.md`. It gives the exact definition and expected value of each figure taken from the data files, and two spot checks on how rows were sorted.
- The rules that sorted each row of `connector-changes.csv` into a group are in `sorting-rules.py`. Run `python3 sorting-rules.py` to apply them again and compare, or read them.
- Every number is in `model.json`, with its source and label.
- What each connector supports is in `connectors.json`, copied from the file Ampersand generates from its public connector code. The link to that file is in the sources.
- Every formula is in `buildManifest()` in `manifest.js`. The file is short; read it.
- Sources marked `public` or `public-rule` have a link. Open it.
- The status-page study ships as `status-study.csv`, one row per incident with a link. Run `node manifest.js --check-study` to recompute every figure quoted from it.
- The open-source connector record ships as `connector-changes.csv`, one row per change with a link to the public pull request or commit. Run `node manifest.js --check-changes` to recompute every figure quoted from it. The sorting rules are described in its output; to test them, open any row's link.
- Incidents on providers' own status pages ship as `provider-incidents.csv`, one row per incident with a link. Run `node manifest.js --check-incidents` to recompute every figure quoted from it.
- Providers' documented rules on API versions and logins ship as `provider-rules.csv`, one row per rule with a link to the provider's page. Open the link.
- What each Ampersand guide page says is laid out in `connector-map.json`, taken from the page by a script. The guide page is the source; open it to confirm.
- Sources marked `ampersand-customers` are what Ampersand sees across its customer base. They are totals across production installations; no customer is identified.

## If you cannot run code

The full result for the default inputs (Salesforce and HubSpot, read and write, 100 end users) is in `EXAMPLE-OUTPUT.md`.
