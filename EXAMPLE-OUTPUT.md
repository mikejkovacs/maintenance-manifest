# The Maintenance Manifest: example output

Version 0.21 (draft), 2026-12-10.

This is what `node manifest.js` prints for the default inputs. It is here for a reader that cannot run code. Run the script with your own inputs if you can; see `README.md`.

```
Inputs: systems = salesforce, hubspot; direction = read-write; end users = 100

- The list of work is the same in both columns. What changes is who does each item.
- The open-source figures count changes to connectors that other teams built and maintain in public. They are not customer-facing integrations for many end users. They are included because they call the same provider APIs and every change is on a public page.
- The public datasets are samples, not a complete list of sources. They are there to show the size and kind of work across many providers, so you can rough-size it. If a source you picked is not held, the tool shows the pattern across the providers that are held. The providers held in the public datasets are mostly large ones that publish their rules and incidents. For a provider that publishes less, this tool has no evidence either way. A lack of published incidents or rules is not evidence that the work is smaller.
- Every number has a tag that names its source. There are four kinds: a public page you can open; a dataset shipped with this tool that you can recompute; a provider's documented rule that explains the number; and what Ampersand sees across its customer base in production.
- The figures from across Ampersand's customer base are totals across production installations of Salesforce and HubSpot. No customer is identified. Each one gives its sample size.
- This list compares building it all yourself with building on Ampersand tooling. Ampersand sells the second. Check what you can.
- The tool assumes each end user connects one account on each source you select.
- You can pick any of the sources in connectors.json. Ampersand's own measured figures are held only for Salesforce and HubSpot. For other sources the tool shows what the connector supports, what the guide page says (taken by a script for most sources), and whatever the public datasets hold for that source; where nothing is held it says so.

FIRST, THE DATA PATH
- With Ampersand tooling, your end users' access tokens are held by Ampersand's service, encrypted at rest and refreshed automatically.  [ampersand-description; AMP-SECURITY]
- Ampersand says it keeps no copy of your customers' records: it passes them through. Retry data is deleted within 7 days.  [ampersand-description; AMP-SECURITY]
- It can be deployed in your own cloud (AWS or Google Cloud) on the enterprise tier. It also runs a US cloud and an EU cloud with EU data residency.  [ampersand-description; AMP-SECURITY]
- It states SOC 2 Type II and ISO 27001:2022. Audit reports and its list of sub-processors are in its trust center.  [ampersand-description; AMP-SECURITY]
- If your security or legal team does not allow a vendor between you and your end users' systems, ask whether deployment in your own cloud meets that rule. If it does not, that decides the question before any of the work below.  [reading]

WHAT AMPERSAND'S CONNECTORS DO TODAY
Across the whole catalog:
- Ampersand's public catalog has 251 entries (a few are sandbox, demo or regional variants of the same source). Counted from connectors.json: 161 support read, 146 write, 18 real-time events, 227 login and proxy, 7 delete, 4 batch write. 23 are listed with no supported action. Run node manifest.js --list to see every entry.  [public; AMP-CATALOG]
- Login type for each entry, from the same public code: 132 oauth2, 75 apiKey, 33 basic, 11 custom. Entries that use OAuth 2 are the ones where an end user's login can expire or be revoked.  [public; AMP-CATALOG]
- For 202 entries the guide page has been laid out by a script (actions, object counts, and sentences that state a limit or a requirement) in connector-map.json. Eight sources were read by hand; the rest were not checked by a reader.  [ampersand-description; GUIDE-MAP]
- The connector code is public under the MIT licence: https://github.com/amp-labs/connectors. You can read how each connector calls the provider. The server that runs reads, writes and real-time events is a managed service and is not in that repository.  [public; AMP-REPO]
- Limit on every source: a scheduled read can run as often as every 10 minutes, not more often. Anything faster needs real-time events, which only some sources have (see the count above).  [ampersand-description; AMP-READ-DOCS]
- Limit on every source: read filters support only the equals operator.  [ampersand-description; AMP-READ-DOCS]
- Batch write (1 to 100 records in one call) is supported for HubSpot and Salesforce only. HubSpot batch updates always allow partial success, which is a HubSpot limitation.  [ampersand-description; AMP-WRITE-DOCS]
- Deleting a record is one record per call. The write-actions page says it is supported for HubSpot and Salesforce; the catalog also flags it on a few other sources. Where the two differ, ask.  [ampersand-description; AMP-WRITE-DOCS]

For each source you picked:

Salesforce  (salesforce)  [guide page read by hand]
   - Supports: read, write, real-time events, proxy, delete, batch write, bulk write jobs. Does not support: nothing listed. Login type: oauth2.  [public; AMP-CATALOG]
   - Read includes full historic backfill, incremental read and filters. Write includes batch write, bulk write and delete.  [ampersand-description; GUIDE-salesforce]
   - Real-time events cover ten named standard objects (Account, Campaign, Case, Contact, Event, Lead, Opportunity, Product, Task, User) and all custom objects. Other standard objects only where Salesforce itself supports change capture.  [ampersand-description; GUIDE-salesforce]
   - Standard and custom fields are supported on these objects.  [ampersand-description; GUIDE-salesforce]
   - Your end users install your packaged External Client App in their Salesforce before connecting. The guide says Salesforce requires this. For real-time events the Salesforce user who connects needs three system permissions: Modify Metadata Through Metadata API Functions, Customize Application, and View Setup and Configuration (https://docs.ampersand.ai/customer-guides/salesforce). For standard change capture the docs list no Apex code and no step where the end user's admin switches it on. Stated by Ampersand: it selects the objects itself. One optional feature, CDC quota optimization, is opt-in per object and does create a checkbox field and an Apex trigger in the end user's Salesforce (https://www.ampersand.ai/changelog, August 2026).  [ampersand-description; GUIDE-salesforce]
   - Salesforce allows change capture on five objects per org by default, counting any the end user has already selected. Past that the end user needs Salesforce's add-on licence (https://docs.ampersand.ai/troubleshooting-guides/salesforce). A new real-time subscription can take 10 to 30 minutes to start delivering (https://docs.ampersand.ai/subscribe-actions). An Ampersand blog post says changes then arrive typically within a second or two; the docs give no delivery-time figure.  [ampersand-description; GUIDE-salesforce]
   - A second module, Account Engagement, supports read and write, not real-time.  [ampersand-description; GUIDE-salesforce]

HubSpot  (hubspot)  [guide page read by hand]
   - Supports: read, write, real-time events, proxy, delete, batch write. Does not support: bulk write jobs. Login type: oauth2.  [public; AMP-CATALOG]
   - Read includes full historic backfill, incremental reads and filters. Real-time events need a webhook set up in your HubSpot app.  [ampersand-description; GUIDE-hubspot]
   - Real-time events for standard fields come from the subscriptions on your HubSpot app. For custom fields, each end user creates a private app in their own HubSpot account; login, reads and writes stay on your HubSpot app.  [ampersand-description; GUIDE-hubspot]
   - HubSpot associations (the links between records) are a private preview feature; you ask Ampersand's support to use it.  [ampersand-description; GUIDE-hubspot]
   - Standard and custom CRM objects, with custom fields, can be read and written. Lists, users and owners, and the marketing, conversation, communication and scheduler objects are read only. Lists have no incremental read.  [ampersand-description; GUIDE-hubspot]
   - Write includes batch write (create and update, up to 100 records a call) and delete. The guide page calls this bulk write. The catalog marks bulk write jobs as not supported and batch write as supported, so read the guide's wording as batch write.  [ampersand-description; GUIDE-hubspot]
   - A new HubSpot project app is limited to 25 installs until it is listed on HubSpot's marketplace. This is HubSpot's rule and applies however you build.  [ampersand-description; GUIDE-hubspot]

AFTER A CONNECTOR SHIPS: WHAT OPEN-SOURCE CONNECTORS SHOW
- Three open-source projects publish every change to their connectors: Airbyte and Singer (data pipelines) and n8n (workflow automation). None is a customer-facing integration for many end users. They are the nearest public record of what a connector needs after it is first built, and they call the same provider APIs.  [reading]
- Airbyte: 113 connectors for providers in Ampersand's catalog, 8,491 changes after each connector's first 90 days (one row per released version of a connector). Keeping it current: 6,398. Keeping it working: 1,337. Making it do more: 513. Not sorted: 243.  [checkable-data; CONNECTOR-CHANGES]
- Singer: 51 connectors for providers in Ampersand's catalog, 2,783 changes after each connector's first 90 days (one row per change on the main line of a tap's repository). Keeping it current: 1,223. Keeping it working: 613. Making it do more: 382. Not sorted: 565.  [checkable-data; CONNECTOR-CHANGES]
- n8n: 58 connectors for providers in Ampersand's catalog, 476 changes after each connector's first 90 days (one row per merged change that names a node, from March 2022). Keeping it current: 18. Keeping it working: 287. Making it do more: 171. Not sorted: 0.  [checkable-data; CONNECTOR-CHANGES]
- Keeping-it-working changes per connector per year, for connectors at least a year old. The median connector: 1.0 (Airbyte), 1.3 (Singer), 0.6 (n8n). The busiest tenth: above 6.7 (Airbyte), 4.4 (Singer), 4.0 (n8n).  [checkable-data; CONNECTOR-CHANGES]
- For your selection, Salesforce: keeping-it-working changes: Airbyte 11.4 a year (57 in 5.0 years); Singer 4.0 a year (36 in 9.0 years); n8n 4.3 a year (19 in 4.4 years).  [checkable-data; CONNECTOR-CHANGES]
- For your selection, HubSpot: keeping-it-working changes: Airbyte 21.9 a year (124 in 5.7 years); Singer 5.3 a year (51 in 9.6 years); n8n 4.6 a year (20 in 4.4 years).  [checkable-data; CONNECTOR-CHANGES]
- How the connectors were chosen: every connector in these three projects whose provider is also in Ampersand's public catalog, matched by name. None was picked by hand for its numbers.  [checkable-data; CONNECTOR-CHANGES]
- What the groups mean. Keeping it current: dependency, version and tooling updates. Keeping it working: fixes, login changes, provider API changes, limits, field and schema changes. Making it do more: new capabilities.  [checkable-data; CONNECTOR-CHANGES]
- How the sorting was checked. A reader checked 114 rows, 38 from each group across the three projects, against the row's one line of text. The sorting was right on 36 of 38 keeping-it-current rows, 33 of 38 keeping-it-working rows and 25 of 38 making-it-do-more rows. Most misses in the last group were fixes, so keeping-it-working is more likely undercounted than overcounted. One reader; the code changes behind the rows were not read. A later check looked up the files each change touched, for the 371 Salesforce and HubSpot rows first sorted as keeping it working: 303 touched code, 50 touched only tests, 14 touched only docs, packaging or CI files, and 4 could not be placed. 49 of the 50 tests-only rows were Singer rows. Rows that touched no code were moved to keeping it current. Whether each change to code is a fix and not a new capability was not judged.  [checkable-data; CONNECTOR-CHANGES]
- These count changes, not hours. A change can be one line or a rewrite.  [reading]

THE WORK (12 items, the same in both columns)

1. The provider ships a release or changes its API  (per system)
   How big:
   - Salesforce ships three releases a year (Spring, Summer, Winter). Each adds an API version. Each version is supported for at least 3 years, with at least 1 year of notice before it is retired.  [public; SF-EOL]
   - API versions 21 to 30 were retired in Summer '25. Versions 31 to 40 are unsupported from Summer '27 and retired from Summer '28.  [public; SF-EOL]
   - HubSpot ships breaking changes twice a year (March and September) since March 30, 2026. Each API version is supported for at least 18 months.  [public; HS-DBV]
   - Support for the older v1 to v3 APIs ends with enforcement in September 2027. Support for v4 ends on March 30, 2027.  [public; HS-LEGACY]
   - For your selection: 5 scheduled change windows a year to review (3 Salesforce + 2 HubSpot).  [derived]
   - On Ampersand, one change to the Salesforce connector serves 638 live installations.  [ampersand-figure; AMP-SERVICE]
   - On Ampersand, one change to the HubSpot connector serves 1,125 live installations.  [ampersand-figure; AMP-SERVICE]
   - Hours of work per release: not measured.  [not-measured]
   Build it all yourself: You watch the provider's release notes, work out what touches your integration, change the code and test it against real accounts.
   Build with Ampersand tooling: Ampersand changes its connector once and the change reaches every customer on that system. You check whether the objects and fields you use are affected.  [ampersand-description; AMP-DOCS]

2. The provider sets a deadline (security rules, retiring an old API)  (per system)
   How big:
   - Salesforce: From the Spring '26 release, new Connected Apps cannot be created; External Client Apps replace them. Partner apps had to turn on PKCE, refresh token rotation, a 30-day idle limit on refresh tokens and an IP allowlist by May 11, 2026.  [public; SF-ECA]
   - HubSpot: Integrations on HubSpot's v1 to v4 APIs must move to the date-based versions before those dates. HubSpot says the response shape changes on some endpoints, not only the URL.  [public; HS-LEGACY]
   - Hours of work per deadline: not measured.  [not-measured]
   Build it all yourself: You do all of it: the code change, the change to your own app registration with the provider, and telling your end users what they need to do.
   Build with Ampersand tooling: The work splits three ways. Ampersand makes the code change once. You still change your own app registration and update its credentials in Ampersand. Your end users may still have to approve or reconnect.  [reading; SF-ECA]
   Note: This split is our reading of the Salesforce app change of 2026. Whether end users had to reconnect is not confirmed.

3. The provider has an outage or returns errors  (per system)
   How big:
   - On the public status pages of 43 business software companies (6,925 incidents), integration incidents were 9.5% of all incidents (range 8.1% to 11.5%) and 14.6% of incident hours. Each incident is a row in status-study.csv with a link.  [checkable-data; STATUS-STUDY]
   - The median company had 37 incidents a year, so about 3.0 to 4.3 public integration incidents a year (37 x 8.1% to 11.5%). This is a floor: it counts only incidents big enough for a status page.  [derived]
   - Where the integration was the subject of the incident (452 incidents), it lasted a median of 2.4 hours, against 1.4 hours for incidents with no integration involved.  [checkable-data; STATUS-STUDY]
   - The study does not say how each company built its integrations.  [not-measured]
   - Providers' own status pages, January 2024 to December 2026: 53 providers in Ampersand's catalog list 5,501 incidents. 1,247 name the API, logins, webhooks, sync or integrations. The median provider had 26.3 incidents a year, 5.3 of them naming those. Counts are a floor: a page may not list every incident.  [checkable-data; PROVIDER-INCIDENTS]
   - How these providers were chosen: every provider that has an open-source connector in the three projects above and whose own status page publishes a history feed that looked complete. None was picked by hand for its numbers.  [checkable-data; PROVIDER-INCIDENTS]
   - For your selection, HubSpot: 132 incidents in 3 years on its status page (https://status.hubspot.com), 16 naming the API, logins, webhooks, sync or integrations.  [checkable-data; PROVIDER-INCIDENTS]
   - Salesforce is not in the provider incident file. The figures above, across the 53 providers that are, are the nearest guide. The providers held in the public datasets are mostly large ones that publish their rules and incidents. For a provider that publishes less, this tool has no evidence either way. A lack of published incidents or rules is not evidence that the work is smaller.  [reading]
   Build it all yourself: You need your own monitoring to notice, and someone to decide whether to retry, pause or tell customers.
   Build with Ampersand tooling: Ampersand's tooling retries and records the errors. Your end users can still be affected while the provider is down, and you decide what to tell them.  [ampersand-description; AMP-DOCS]

4. Rate limits and quotas  (per end user)
   How big:
   - Documented rule. Salesforce: each customer's org has a total number of API requests per 24 hours, shared by every integration that customer runs. Over the limit, calls fail with REQUEST_LIMIT_EXCEEDED until usage drops. Production orgs also allow only 25 long-running requests at once.  [public-rule; SF-LIMITS]
   - Documented rule. Salesforce: on Enterprise Edition the daily allowance starts at 100,000 requests and grows with the customer's licences.  [public-rule; SF-LIMITS-BLOG]
   - Documented rule. HubSpot: an app distributed publicly gets 110 requests per 10 seconds for each account that installs it. For private apps the burst limit is per app and a daily limit is shared across all apps in the account. Over a limit, every following call gets a 429 error.  [public-rule; HS-LIMITS]
   - How often limits are hit per end user: not measured.  [not-measured]
   Build it all yourself: You pace calls for each end user's account, back off when the provider throttles, and keep one end user's volume from using up another's allowance.
   Build with Ampersand tooling: Ampersand's tooling paces and retries calls. A flood of writes from your own product can still use up an end user's allowance.  [ampersand-description; AMP-DOCS]

5. An end user's login breaks (token revoked, expired, password changed)  (per end user)
   How big:
   - Documented rule. Salesforce: a refresh token that is not used for 30 days expires, and the connection must be authorised again. The 30 days restart when the refresh token is used, not when the app calls Salesforce. Rollout to production orgs started on November 4, 2026.  [public-rule; SF-IDLE]
   - Documented rule. Salesforce: each customer's admin sets how long refresh tokens last for an app, and can revoke them.  [public-rule; SF-ECA]
   - Documented rule. HubSpot: an access token expires after 30 minutes, so every connection must refresh about 48 times a day (24 hours / 30 minutes). HubSpot's page does not say how long a refresh token lasts or what revokes it.  [public-rule; HS-TOKENS]
   - Salesforce: 3.2 to 4.5 logins break per 100 connected end users per month (June to November 2026; single months ranged from 2.3 to 7.1). The higher figure includes one large project that had 83 of the 198 breaks; the lower figure leaves it out.  [ampersand-customers; PROD-LOGINS]
   - Salesforce, by month: June 2.3, July 3, August 6.1, September 3.5, October 4.4, November 7.1.  [ampersand-customers; PROD-LOGINS]
   - November, the month this rule reached production orgs, had the highest Salesforce rate (7.1). Whether the rule caused that was not analysed.  [reading]
   - At 100 end users on Salesforce: about 3.2 to 4.5 broken logins a month, 38 to 54 a year (100 x 3.2 to 4.5 / 100, then x 12).  [derived]
   - Salesforce: of 140 broken logins at least 30 days old, 59 were reconnected within 30 days (42%), 8 were reconnected later, 37 were still broken on December 4, 2026, 31 had been deleted with no replacement, and 5 were working again with no new login recorded.  [ampersand-customers; PROD-LOGINS]
   - At 100 end users on Salesforce: about 22 to 31 of the year's broken logins would still not be reconnected 30 days later, at the share above (38 to 54 x (1 - 59 / 140)).  [derived]
   - Salesforce: when a login was reconnected, the median wait was 44 hours (104 reconnects). A quarter within 9 hours, three quarters within 7 days, nine in ten within 17 days. Without the one large project the median was 5.1 days.  [ampersand-customers; PROD-LOGINS]
   - HubSpot: 1.3 logins break per 100 connected end users per month (June to November 2026; single months ranged from 0.8 to 2.2).  [ampersand-customers; PROD-LOGINS]
   - HubSpot, by month: June 1.6, July 0.9, August 0.8, September 1.1, October 2.2, November 1.2.  [ampersand-customers; PROD-LOGINS]
   - At 100 end users on HubSpot: about 1.3 broken logins a month, 16 a year (100 x 1.3 / 100, then x 12).  [derived]
   - HubSpot: of 81 broken logins at least 30 days old, 9 were reconnected within 30 days (11%), 1 was reconnected later, 39 were still broken on December 4, 2026, 23 had been deleted with no replacement, and 9 were working again with no new login recorded.  [ampersand-customers; PROD-LOGINS]
   - At 100 end users on HubSpot: about 14 of the year's broken logins would still not be reconnected 30 days later, at the share above (16 x (1 - 9 / 81)).  [derived]
   - HubSpot: time to reconnect is not reliable yet (only 10 reconnects on record).  [not-measured]
   - Why the logins broke was not analysed.  [ampersand-customers; PROD-LOGINS]
   - A login that was marked broken, recovered by itself and was marked again counts as one break.  [ampersand-customers; PROD-LOGINS]
   - 14 of the 221 breaks (5 Salesforce, 9 HubSpot) show as working again with no new login recorded, so a mark may not always be a real break.  [ampersand-customers; PROD-LOGINS]
   Build it all yourself: You detect it, stop the syncs that depend on it, and get the end user to reconnect. Getting them to reconnect is the slow part.
   Build with Ampersand tooling: Ampersand marks the connection as broken and can send you a connection.error notification, if you set up a destination for it. You still get the end user to reconnect, and that is the slow part.  [ampersand-description; AMP-OPS-DOCS]

6. A read fails  (per end user)
   How big:
   - How often a read fails, per end user per month: not measured.  [not-measured]
   Build it all yourself: You retry, record the failure and decide when a person needs to look.
   Build with Ampersand tooling: Ampersand's tooling retries and records the failure. You look at the ones that keep failing.  [ampersand-description; AMP-DOCS]

7. A write fails  (per end user)
   How big:
   - Documented rule. HubSpot: error responses should not exceed 5% of an app's daily requests, and an app listed in HubSpot's marketplace must stay under that to be certified.  [public-rule; HS-LIMITS]
   - How often a write fails, per end user per month: not measured.  [not-measured]
   Build it all yourself: You record why it failed, decide whether it is safe to retry, and make sure a retry does not write the record twice.
   Build with Ampersand tooling: Ampersand's tooling records the failure and retries where it can. You decide what your product does with a write that the end user's system rejected.  [ampersand-description; AMP-DOCS]

8. A sync pauses or stops and nobody notices  (per end user)
   How big:
   - 14 requests for help in about six months (June 1 to December 4, 2026) mention a paused sync.  [ampersand-customers; SUPPORT]
   - How often a sync stops without a request for help, and how long before someone notices: not measured.  [not-measured]
   Build it all yourself: You build a check that tells you when an end user's data has stopped moving.
   Build with Ampersand tooling: Ampersand pauses a read schedule when runs keep failing, and can send you a read.schedule.paused notification by webhook or Slack. You set that destination up and act on it; after the end user reconnects, you unpause the reads. It still goes unnoticed in practice (see the count above).  [ampersand-description; AMP-OPS-DOCS]

9. An end user changes a field, a permission or their setup  (per end user)
   How big:
   - How often an end user changes a field, a permission or their setup: not measured.  [not-measured]
   Build it all yourself: You detect the change and fix the mapping for that end user.
   Build with Ampersand tooling: Ampersand's tooling keeps each end user's configuration and detects some of these changes. The fix is shared between you and the tooling.  [ampersand-description; AMP-DOCS]

10. Change notifications (webhooks) and first-time loads of old data  (per end user)
   How big:
   - Notification failures and first-load failures: not measured.  [not-measured]
   Build it all yourself: You receive, order and de-duplicate notifications, and load each new end user's history without hitting their limits.
   Build with Ampersand tooling: Ampersand's tooling delivers change notifications and runs the first load. You handle what arrives.  [ampersand-description; AMP-DOCS]

11. Someone asks for help: something is broken, missing, or unclear  (ongoing)
   How big:
   - About 600 requests for help reached the tooling support desk in about six months (June 1 to December 4, 2026).  [ampersand-customers; SUPPORT]
   - Requests a team answers without the vendor, and all requests on a self-built integration: not measured. Hours of work per request: not measured.  [not-measured]
   Build it all yourself: Your end users ask your team, and your team asks your engineers.
   Build with Ampersand tooling: Your end users still ask your team. Your team asks Ampersand's support for what it cannot answer itself.  [reading; SUPPORT]

12. Dependencies, security patches and tooling go out of date  (per system)
   How big:
   - Across 113 open-source Airbyte connectors for providers in Ampersand's catalog, 6,398 releases after each connector's first 90 days were dependency, version and tooling updates. The median connector had 14.8 a year.  [checkable-data; CONNECTOR-CHANGES]
   - That project ships most of them with an automated job, not by hand. One example is linked in the sources.  [public; AIRBYTE-AUTOMATION]
   - Singer taps: 1,223 such changes across 51 connectors; the median connector had 2.2 a year. n8n updates dependencies for the whole product at once, so it records almost none per connector.  [checkable-data; CONNECTOR-CHANGES]
   - Salesforce: 69 in 5.0 years (Airbyte); 92 in 9.0 years (Singer).  [checkable-data; CONNECTOR-CHANGES]
   - HubSpot: 113 in 5.7 years (Airbyte); 124 in 9.6 years (Singer).  [checkable-data; CONNECTOR-CHANGES]
   - How long each update takes: not measured. A dependency update is usually small; the point is how often it comes up and that someone has to own it.  [not-measured]
   Build it all yourself: You keep each connector's libraries, runtime and build tooling current, apply security patches, and test again after each update. Or you build automation that does it.
   Build with Ampersand tooling: Ampersand keeps the connector code and its dependencies current. Your side is Ampersand's v1 API, your amp.yaml file and, if you use it, the UI library. Stated by Ampersand: an older version of each keeps working.  [ampersand-description; AMP-API-DOCS]

STAYS WITH YOU IN BOTH COLUMNS
- Your product's own logic: which record wins when two systems disagree, and what your product does with the data.  [reading]
- Registering your own app with the provider. The end user's consent screen shows your name, not Ampersand's.  [ampersand-description; AMP-APP]
- Getting an end user to click Allow, or to reconnect when their login breaks.  [reading]
- Faults in your own configuration, code or data.  [reading]
- Questions from your own customers.  [reading]
- For Salesforce, registering your app takes about 22 steps across two Salesforce accounts, once.  [ampersand-figure; SF-SETUP]

QUESTIONS TO ASK ANY VENDOR, INCLUDING THIS ONE
Put these to every option, including this one and including your own build. They run in the order a buyer explores: does it fit, then the details, then whether you can trust it. Ampersand's answer is given with a link; check it, then ask the others the same thing. A sentence marked 'Stated by Ampersand' has no public page yet.

DOES IT FIT

1. Does it read, write and subscribe to changes, on the systems my customers run?
   Why it matters: This is the first test of fit. A tool that cannot do what you need on your customers' systems is not an option, whatever else it does.
   Ampersand's answer: It depends on the system, and the answer for each one is public. Ampersand's catalog has 251 entries: 161 support read, 146 support write and 18 support real-time changes (subscribe). The section 'What Ampersand's connectors do today' above shows the systems you picked, including what is not supported. Where a system has no real-time changes, a scheduled read can run as often as every 10 minutes.  [ampersand-description; AMP-CATALOG]

2. How does it work, and what does the vendor take care of for me? What is left for me to build?
   Why it matters: It tells you which of the 12 work items above leave your team and which stay.
   Ampersand's answer: Ampersand takes care of the connection layer: each end user's login and token refresh, scheduled reads and first loads of old data, writes, change notifications, retries and pacing against the provider's limits, and keeping the connector code and its dependencies current. You declare what you want in one file, amp.yaml, and receive the data at your own endpoint. Left for you: your data model and what your product does with the data; your app registration with each provider; getting an end user to reconnect when their login breaks; your end users' requests for help. The work list above shows the split item by item.  [ampersand-description; AMP-DOCS]

3. How much control do I have? Is everything available through an API, or am I consuming a fixed interface?
   Why it matters: A product you can only use through the vendor's own screens limits what you can build and what your end users see.
   Ampersand's answer: You control the frontend. An end user can be connected with no Ampersand screen. By API: the Platform API manages integrations and each customer's installation (https://docs.ampersand.ai/api/overview), and one endpoint generates the login URL for the end user (https://docs.ampersand.ai/reference/oauth/generate-oauth-authorization-url). By SDK: React hooks for building your own screens (https://docs.ampersand.ai/headless). Ampersand's prebuilt components are optional.  [ampersand-description; AMP-API-DOCS]

4. Do I get a fixed common model, my own model, or each provider's native shape?
   Why it matters: A fixed common model is quick to start with and hides what differs between systems and between end users. Each provider's native shape shows everything and leaves the mapping to you. Know which you are getting, and whether you can choose.
   Ampersand's answer: Your choice. You can work with each provider's own objects and fields. You can also define your own model and map each provider to it, which Ampersand calls building your own unified API: for example, Salesforce accounts and HubSpot companies both arrive as your 'company'. Each delivery carries your mapped fields, the fields you did not map and the provider's raw response. The same mapping is used for writes. Ampersand does not supply a ready-made common model; you define it. It publishes starter examples for a unified CRM and for unified ticketing.  [ampersand-description; AMP-UNIFIED]

5. Is it flexible enough for unusual needs I have now or may have later? Can I still reach the provider's API directly through it?
   Why it matters: Requirements change, and no product covers every endpoint of every system. What matters is what you can do when it does not.
   Ampersand's answer: Yes, through Proxy. You can call any endpoint of the provider's API through Ampersand, sending the same request you would send to the provider. Ampersand attaches the end user's login and refreshes tokens, and manages the provider's rate limits if you switch that on. The catalog marks Proxy as supported on 227 of 251 entries.  [ampersand-description; AMP-PROXY]

THE DETAILS

6. Is there per-tenant configuration: each end user's own custom objects, custom fields and mappings?
   Why it matters: 7 of the 12 work items above happen per end user: their login, their fields, their failures. A tool built around one shared setup leaves that work to you.
   Ampersand's answer: Yes. Each of your customers gets one installation, with its own connection and its own configuration. The configuration holds that customer's selected fields, field and value mappings, schedule, first-load settings and filters. Where it sets a value, that value wins for that customer; otherwise your default applies. You can read and change it by API. It reads and writes each end user's custom objects and custom fields; each system's guide says what is supported there (for example https://docs.ampersand.ai/provider-guides/salesforce and https://docs.ampersand.ai/provider-guides/hubspot). Your end users can map their own custom fields to your field names when they connect (https://docs.ampersand.ai/object-and-field-mapping). Limits: end users can define field mappings but not object mappings yet. A customer's configuration can add fields but cannot remove one you marked required. On HubSpot, real-time changes to custom fields need a private app in each end user's HubSpot account.  [ampersand-description; AMP-CONCEPTS]

7. What is the unit of pricing?
   Why it matters: A price per connected customer rises with every customer you win.
   Ampersand's answer: Ampersand measures usage in actions: read, write, subscribe, search and proxy. Its pricing page names no charge per connected customer. It lists no prices; plans are quoted. Tier prices you may find on older posts or third-party pages are out of date: the pricing page is the current source.  [ampersand-description; AMP-PRICING]

8. Am I locked in? Can I take my end users' logins with me if I leave?
   Why it matters: If you switch tools, every end user reconnecting is the cost.
   Ampersand's answer: Ampersand says you can read your end users' tokens by API and take them with you, so they do not have to reconnect. The connector code is public under the MIT licence (https://github.com/amp-labs/connectors).  [ampersand-description; AMP-SECURITY]

CAN I TRUST IT

9. Where do my end users' logins and records go, and what security does the vendor show for that?
   Why it matters: A vendor between you and your customers' systems is a question for their security teams on every deal.
   Ampersand's answer: Logins (access tokens) are held by Ampersand, encrypted, and refreshed automatically. Records pass through and are not kept; retry data is deleted within 7 days. Ampersand states SOC 2 Type II and ISO 27001:2022; audit reports and its list of sub-processors are in its trust center (https://trust.ampersand.ai). It runs a US cloud and an EU cloud, and can be deployed in your own AWS or Google Cloud account on the enterprise tier.  [ampersand-description; AMP-SECURITY]

10. When one end user's sync fails, what can I see, and who can see it?
   Why it matters: Requests for help are on the work list above. If only an engineer can find the cause, every request reaches engineering.
   Ampersand's answer: You can see it per end user. Ampersand sends a notification to a webhook, Slack, Kinesis or S3 when a read fails, a read schedule pauses, a connection breaks or a delivery fails (https://docs.ampersand.ai/notifications/overview). Each operation is listed per installation with a status (https://docs.ampersand.ai/reference/operation/list-operations), and its log carries the provider's own error (https://docs.ampersand.ai/reference/operation/list-logs-for-an-operation). Failed asynchronous writes are retried for 1 hour by default, up to 48 hours if you set it (https://docs.ampersand.ai/write-actions#retry-policy-for-async-writes). The dashboard has a view of every operation across your customers' installations, with status and logs, filtered by status, action or object (https://www.ampersand.ai/changelog, June 2026). Stated by Ampersand: that view also has a search, and a support person can use it without an engineer. Operation logs are kept for the plan's retention period, which is 30 days on most paid plans (https://www.ampersand.ai/security, read 2026-12-09). Not documented: re-running a failed operation by hand.  [ampersand-description; AMP-OPS-DOCS]

RELIABILITY: WHAT IS MEASURED
With Ampersand tooling:
- Ampersand publishes uptime for each component of its service on its status page. Read on 2026-12-09, beside bars that run from 90 days ago to today, the page showed: Platform 99.31%, Read 100%, Write 100%, Proxy 100%; in the EU region, Platform 100%, Read 100%, Write 100%, Proxy 99.98%. The figures move daily, so open the page for today's. The page has no separate component for subscriptions (webhooks).  [public; AMP-STATUS]
Build it all yourself:
- No figures exist for an integration you build yourself. The nearest evidence held is the status-page study: integration incidents were 14.6% of incident hours and lasted a median of 2.4 hours.  [checkable-data; STATUS-STUDY]
- Your own uptime and your own time to fix depend on your monitoring and on who is on call. This tool cannot know them.  [not-measured]
Not measured:
- Why logins break, and whether a broken login is fixed faster in one column than the other.
- Failures caught before an end user reports them, in either column.
- Wrong or duplicate writes, in either column.
- Any side-by-side comparison of the two columns. None has been run.

WHAT THIS DOES NOT KNOW
- The raw monthly counts behind the login rates. The monthly rates and the six-month totals are shown.
- Why logins break. The causes were not analysed.
- Hours of work per event, for either column.
- Anything measured on a self-built, customer-facing integration. No side-by-side build has been run. The open-source connector record is the nearest public evidence, and it is a proxy.
- How much work each open-source change took. The dataset counts changes, not hours.
- How often reads or writes fail, rate limits are hit, end users change their setup, or notifications fail.
- Ampersand's prices. Its pricing page lists none.
- How many days Ampersand keeps operation logs on plans other than most paid plans. Its security page says the plan's retention period, which is 30 days on most paid plans, and does not list the exceptions.
- Whether a failed operation can be re-run by hand. Automatic retries are documented; a manual replay is not.
- Measured sizes for any source other than Salesforce and HubSpot. Documented rules are held for a first set of providers only (see provider-rules.csv).
- For sources outside the eight read by hand, the connector notes were taken from the guide page by a script and not checked by a reader.
- Incidents on Salesforce's own status pages. Salesforce publishes status for each instance separately, and it is not in the provider incident file.

NO VERDICT. This list does not say which option to choose.

SOURCES
- SF-EOL: Salesforce, API End-of-Life Policy https://developer.salesforce.com/docs/platform/api-rest/guide/api-rest-eol.html Note: Salesforce may refuse automated requests (HTTP 403). Open the link in a browser.
- SF-ECA: Salesforce, Secure Your Connected Apps and External Client Apps https://developer.salesforce.com/docs/atlas.en-us.packagingGuide.meta/packagingGuide/secure_code_ac_eca.htm Note: Salesforce may refuse automated requests (HTTP 403). Open the link in a browser.
- HS-DBV: HubSpot Developer Changelog, Introducing date-based API versioning (March 30, 2026) https://developers.hubspot.com/changelog/introducing-date-based-api-versioning
- HS-LEGACY: HubSpot Developer Changelog, Legacy APIs and Apps: What's Going Unsupported and When https://developers.hubspot.com/changelog/legacy-apis-and-legacy-apps-whats-going-unsupported-and-when
- AMP-STATUS: Ampersand status page https://status.withampersand.com/ Note: Ampersand's own published figures.
- AMP-DOCS: Ampersand documentation, overview https://docs.ampersand.ai/docs/overview
- STATUS-STUDY: Study of public status pages: 43 business software companies, 6,925 incidents, January 2023 to November 2026 (file: status-study.csv) Note: Every incident is a row in status-study.csv with a link to the public status page it came from. Each row carries the share we count as an integration incident (in_scope_probability), set by rules and corrected by a hand check of 150 incidents. Run node manifest.js --check-study to recompute every figure quoted from it.
- SF-SETUP: Count of steps to register a Salesforce app, from Ampersand's setup guide, November 2026 (Ampersand's own data)
- SUPPORT: Requests for help from Ampersand's customers, June 1 to December 4, 2026 (Ampersand's own data) Note: Requests from customers only.
- PROD-LOGINS: Ampersand customers' production installations, June to November 2026: logins marked broken and later reconnected (Ampersand's own data) Note: A break is the moment a connection's credentials are marked bad; several marks before a reconnect count as one. A reconnect is a new login on the same connection, or a new connection for the same customer group. Reconnect shares use only breaks at least 30 days old. Causes were not analysed.
- AMP-SERVICE: Ampersand's own count of its live installations, to December 4, 2026 (Ampersand's own data)
- AMP-APP: Ampersand documentation, provider guides (the HubSpot guide is linked) https://docs.ampersand.ai/provider-guides/hubspot Note: The guides have you create your own app with the provider and give its credentials to Ampersand.
- SF-IDLE: Salesforce Ben, Salesforce’s 30-Day Token Limit: Are Your Integrations at Risk? https://www.salesforceben.com/salesforces-30-day-token-limit-are-your-integrations-at-risk/ Note: An independent explainer of the rule in SF-ECA. Salesforce's own page may refuse automated requests.
- SF-LIMITS: Salesforce, API Request Limits and Allocations https://developer.salesforce.com/docs/platform/salesforce-app-limits-cheatsheet/guide/salesforce-app-limits-platform-api.html Note: Salesforce may refuse automated requests (HTTP 403). Open the link in a browser.
- SF-LIMITS-BLOG: Salesforce Developers Blog, API Limits and Monitoring Your API Usage (November 2024) https://developer.salesforce.com/blogs/2024/11/api-limits-and-monitoring-your-api-usage
- HS-TOKENS: HubSpot, Manage OAuth access tokens with the 2026-03 API https://developers.hubspot.com/docs/api-reference/2026-03/authentication/manage-oauth-tokens
- HS-LIMITS: HubSpot, API usage guidelines and limits https://developers.hubspot.com/docs/developer-tooling/platform/usage-guidelines
- AMP-SECURITY: Ampersand, Security https://www.ampersand.ai/security Note: Ampersand's own public page. Audit reports and the sub-processor list are in its trust center, https://trust.ampersand.ai
- AMP-PRICING: Ampersand, Pricing https://www.ampersand.ai/pricing Note: Ampersand's own public page. It lists no prices.
- AMP-CATALOG: Ampersand's connector catalog, generated from its public connector code (catalog dated 2026-12-01) https://github.com/amp-labs/connectors/blob/655359a9db6e1b7a4712f4ca446e2179f1a63576/internal/generated/catalog.json Note: connectors.json in this folder is a copy of the support flags in that file, at the commit in the link.
- AMP-REPO: Ampersand's connector library on GitHub, MIT licence https://github.com/amp-labs/connectors/blob/main/LICENSE Note: The repository is https://github.com/amp-labs/connectors. Its README describes the Ampersand server as a managed service.
- AMP-READ-DOCS: Ampersand docs: Read actions https://docs.ampersand.ai/read-actions
- AMP-WRITE-DOCS: Ampersand docs: Write actions https://docs.ampersand.ai/write-actions
- AMP-OPS-DOCS: Ampersand docs: notifications (with the operations, operation logs and general troubleshooting pages, each linked in the text) https://docs.ampersand.ai/notifications/overview
- CONNECTOR-CHANGES: Changes to open-source connectors after they first shipped: Airbyte, n8n and Singer, 13,503 rows, January 2017 to December 2026 (file: connector-changes.csv) Note: Every row is one released version (Airbyte) or one merged change (n8n, Singer) with a link to the public pull request or commit. Included: every connector whose provider is also in Ampersand's public catalog, matched by name. The ampersand_entries column says which catalog entries a row stands for. Each row is sorted into a group by written rules on its one line of text. Where the files a change touched were looked up, the touched column says so, and a row that touched no code is not counted as keeping it working. Run node manifest.js --check-changes to recompute every figure quoted from it.
- AIRBYTE-REPO: Airbyte, open-source repository (release tables under docs/integrations/sources) https://github.com/airbytehq/airbyte
- N8N-REPO: n8n, open-source repository (commit history) https://github.com/n8n-io/n8n
- SINGER-REPO: Singer taps, open-source repositories (one per connector) https://github.com/singer-io
- AIRBYTE-AUTOMATION: Airbyte pull request 90713: an automated dependency update for the Salesforce connector https://github.com/airbytehq/airbyte/pull/90713
- AMP-API-DOCS: Ampersand documentation, REST APIs overview https://docs.ampersand.ai/api/overview
- PROVIDER-INCIDENTS: Incidents on providers' own public status pages: 53 providers, 5,501 incidents, January 2024 to December 2026 (file: provider-incidents.csv) Note: One row per incident with a link to the provider's status page. Each provider's own public status page, where it is hosted on Atlassian Statuspage and publishes a history feed. Scheduled maintenance is left out. An incident is flagged when its title or summary names the API, webhooks, logins, sync, imports, exports or integrations; that flag is a word match and was not checked by a reader. A feed may not list every incident, so counts are a floor. Left out as likely incomplete: four providers for which the status-page study holds more than twice as many incidents, and any page listing fewer than ten incidents in the three years. Run node manifest.js --check-incidents to recompute every figure quoted from it.
- GUIDE-MAP: Ampersand's provider guides, 202 pages, laid out by a script https://docs.ampersand.ai/llms.txt Note: For each catalog entry with a guide: the actions the guide lists, how many objects it lists, and up to eight sentences that state a limit or a requirement, taken from the page by a script and cleaned of links. Not checked by a reader. The guide page is the source.
- AMP-UNIFIED: Ampersand docs: Build your own unified API https://docs.ampersand.ai/unified-api Note: Read through a cached copy dated 2026-10-05.
- AMP-PROXY: Ampersand docs: Proxy actions https://docs.ampersand.ai/proxy-actions
- AMP-CONCEPTS: Ampersand docs: Concepts (with the object and field mapping page and the provider guides, each linked in the text) https://docs.ampersand.ai/concepts
- GUIDE-salesforce: Ampersand provider guide, Salesforce https://docs.ampersand.ai/provider-guides/salesforce
- GUIDE-hubspot: Ampersand provider guide, HubSpot https://docs.ampersand.ai/provider-guides/hubspot

LABELS
- public: A public page. Open the link and check it.
- public-rule: A rule the provider documents, which explains why this work exists. Open the link and check it.
- checkable-data: The data ships with this tool, one row per item, each with a link to a public page. Recompute it with node manifest.js --check-study, --check-changes or --check-incidents. The sorting into categories is ours.
- ampersand-customers: What Ampersand sees across its customer base, in production. Totals only: no customer is identified.
- ampersand-figure: A figure about Ampersand's own service, from Ampersand.
- derived: Arithmetic on numbers shown here. The formula is given.
- ampersand-description: How Ampersand's tooling works, from Ampersand's documentation or from Ampersand directly.
- reading: Our reasoning from the sources. Not confirmed.
- not-measured: No number exists yet.
```
