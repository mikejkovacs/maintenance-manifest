#!/usr/bin/env node
// The Maintenance Manifest
// One script, no dependencies. It reads model.json (in the same folder) and prints
// the work of keeping an integration running, for your inputs.
// Every number comes from model.json. Every formula is in buildManifest() below.
//
//   node manifest.js --systems salesforce,hubspot --direction read-write --end-users 100
//   node manifest.js --json        (same result as JSON)
//   node manifest.js --sources     (the list of sources)

// <core>
function buildManifest(model, input) {
  var F = model.facts;
  var systems = input.systems;
  var N = input.endUsers;
  var write = input.direction === 'read-write';
  var measured = systems.filter(function (s) { return F[s] && F[s].logins; });
  var unmeasured = systems.filter(function (s) { return measured.indexOf(s) === -1; });
  var C = (model.connectors && model.connectors.connectors) || {};
  function displayName(s) { return (F[s] && F[s].display) || (C[s] && C[s].display) || s; }

  function num(x) { return Number(x).toLocaleString('en-US'); }
  function pct(a, b, d) { return (100 * a / b).toFixed(d === undefined ? 1 : d) + '%'; }
  function line(text, label, source) { return { text: text, label: label, source: source || null }; }
  function notMeasured(text) { return line(text || 'Not measured.', 'not-measured'); }

  var size = {};
  function rules(id) {
    return (model.rules[id] || []).filter(function (r) {
      return r.systems.some(function (x) { return measured.indexOf(x) !== -1; });
    }).map(function (r) { return line('Documented rule. ' + r.text, 'public-rule', r.source); });
  }

  var PR = F.provider_rules || [], PI = F.provider_incidents || null;
  function providerRules(kind) {
    var out = [];
    systems.forEach(function (s) {
      PR.forEach(function (r) { if (r.kind === kind && !r.shown_above && r.entries.indexOf(s) !== -1) out.push(line('Documented rule. ' + r.text + ' (' + r.url + ')', 'public-rule', 'PROVIDER-RULES')); });
    });
    var PS = F.provider_rules_summary;
    var missing = systems.filter(function (s) { return !PR.some(function (r) { return r.kind === kind && r.entries.indexOf(s) !== -1; }); });
    if (PS && missing.length) {
      out.push(line('No documented rule is held for ' + missing.map(displayName).join(', ') + '. The pattern across the providers that are held: ' + PS[kind], 'public-rule', 'PROVIDER-RULES'));
      out.push(line(PS.chosen + ' ' + model.dataset_caution, 'reading'));
    }
    return out;
  }

  size['provider-releases'] = function () {
    var out = [], total = 0, parts = [];
    measured.forEach(function (s) {
      var f = F[s];
      out.push(line(f.scheduled_changes_text, 'public', f.scheduled_changes_source));
      out.push(line(f.retirements_text, 'public', f.retirements_source || f.scheduled_changes_source));
      total += f.scheduled_changes_per_year;
      parts.push(f.scheduled_changes_per_year + ' ' + f.display);
    });
    if (measured.length) out.push(line('For your selection: ' + total + ' scheduled change windows a year to review (' + parts.join(' + ') + ').', 'derived'));
    out = out.concat(providerRules('versions'));

    measured.forEach(function (s) {
      var f = F[s];
      out.push(line('On Ampersand, one change to the ' + f.display + ' connector serves ' + num(f.installations) + ' live installations.', 'ampersand-figure', 'AMP-SERVICE'));
    });
    out.push(notMeasured('Hours of work per release: not measured.'));
    return out;
  };

  size['provider-mandates'] = function () {
    var out = measured.map(function (s) { return line(F[s].display + ': ' + F[s].mandate_text, 'public', F[s].mandate_source); });
    out.push(notMeasured('Hours of work per deadline: not measured.'));
    return out;
  };

  function incidentLines() {
    if (!PI) return [];
    var out = [line('Providers\' own status pages, ' + PI.period + ': ' + PI.providers + ' providers in Ampersand\'s catalog list ' + num(PI.rows) + ' incidents. ' + num(PI.naming_api_or_login) + ' name the API, logins, webhooks, sync or integrations. The median provider had ' + Number(PI.median_per_provider_per_year).toFixed(1) + ' incidents a year, ' + Number(PI.median_naming_per_provider_per_year).toFixed(1) + ' of them naming those. Counts are a floor: a page may not list every incident.', 'checkable-data', 'PROVIDER-INCIDENTS')];
    out.push(line('How these providers were chosen: every provider that has an open-source connector in the three projects above and whose own status page publishes a history feed that looked complete. None was picked by hand for its numbers.', 'checkable-data', 'PROVIDER-INCIDENTS'));
    var notIn = [];
    systems.forEach(function (s) {
      var e = PI.by_entry[s];
      if (e) out.push(line('For your selection, ' + e.provider + ': ' + e.incidents + ' incidents in ' + PI.years + ' years on its status page (' + e.page + '), ' + e.naming_api_or_login + ' naming the API, logins, webhooks, sync or integrations.', 'checkable-data', 'PROVIDER-INCIDENTS'));
      else notIn.push(displayName(s));
    });
    if (notIn.length) out.push(line(notIn.join(', ') + (notIn.length > 1 ? ' are' : ' is') + ' not in the provider incident file. The figures above, across the ' + PI.providers + ' providers that are, are the nearest guide. ' + model.dataset_caution, 'reading'));
    return out;
  }

  size['provider-incidents'] = function () {
    var S = F.status_study;
    var lo = S.median_incidents_per_company_per_year * S.integration_share_low;
    var hi = S.median_incidents_per_company_per_year * S.integration_share_high;
    return [
      line('On the public status pages of ' + S.companies + ' business software companies (' + num(S.incidents) + ' incidents), integration incidents were ' + pct(S.integration_share_of_incidents, 1) + ' of all incidents (range ' + pct(S.integration_share_low, 1) + ' to ' + pct(S.integration_share_high, 1) + ') and ' + pct(S.integration_share_of_incident_hours, 1) + ' of incident hours. Each incident is a row in status-study.csv with a link.', 'checkable-data', 'STATUS-STUDY'),
      line('The median company had ' + S.median_incidents_per_company_per_year + ' incidents a year, so about ' + lo.toFixed(1) + ' to ' + hi.toFixed(1) + ' public integration incidents a year (' + S.median_incidents_per_company_per_year + ' x ' + pct(S.integration_share_low, 1) + ' to ' + pct(S.integration_share_high, 1) + '). This is a floor: it counts only incidents big enough for a status page.', 'derived'),
      line('Where the integration was the subject of the incident (' + S.integration_subject_incidents + ' incidents), it lasted a median of ' + S.median_hours_integration_incident + ' hours, against ' + S.median_hours_other_incident + ' hours for incidents with no integration involved.', 'checkable-data', 'STATUS-STUDY'),
      notMeasured('The study does not say how each company built its integrations.')
    ].concat(incidentLines());
  };

  size['rate-limits'] = function () {
    return rules('rate-limits').concat([notMeasured('How often limits are hit per end user: not measured.')]);
  };

  size['logins-break'] = function () {
    var out = rules('logins-break').concat(providerRules('logins'));
    measured.forEach(function (s) {
      var f = F[s], g = f.logins;
      var lowRate = g.breaks_per_100_per_month_without_largest_project || g.breaks_per_100_per_month;
      var highRate = g.breaks_per_100_per_month;
      var rateText = lowRate === highRate ? String(highRate) : lowRate + ' to ' + highRate;
      out.push(line(f.display + ': ' + rateText + ' logins break per 100 connected end users per month (June to November 2026; single months ranged from ' + g.monthly_low + ' to ' + g.monthly_high + ').' + (lowRate === highRate ? '' : ' The higher figure includes one large project that had ' + g.largest_project_breaks + ' of the ' + g.all_breaks + ' breaks; the lower figure leaves it out.'), 'ampersand-customers', 'PROD-LOGINS'));
      out.push(line(f.display + ', by month: ' + Object.keys(g.monthly_rates).map(function (k) { return k + ' ' + g.monthly_rates[k]; }).join(', ') + '.', 'ampersand-customers', 'PROD-LOGINS'));
      if (g.note_on_november) out.push(line(g.note_on_november, 'reading'));
      var lo = N * lowRate / 100, hi = N * highRate / 100;
      function r(x) { return x < 10 ? x.toFixed(1) : String(Math.round(x)); }
      var monthText = lowRate === highRate ? r(hi) : r(lo) + ' to ' + r(hi);
      var yearText = lowRate === highRate ? String(Math.round(hi * 12)) : Math.round(lo * 12) + ' to ' + Math.round(hi * 12);
      out.push(line('At ' + num(N) + ' end users on ' + f.display + ': about ' + monthText + ' broken logins a month, ' + yearText + ' a year (' + num(N) + ' x ' + rateText + ' / 100, then x 12).', 'derived'));
      var notBack = 1 - g.reconnected_within_30_days / g.breaks_30_days_old;
      var leftText = lowRate === highRate ? String(Math.round(hi * 12 * notBack)) : Math.round(lo * 12 * notBack) + ' to ' + Math.round(hi * 12 * notBack);
      out.push(line(f.display + ': of ' + g.breaks_30_days_old + ' broken logins at least 30 days old, ' + g.reconnected_within_30_days + ' were reconnected within 30 days (' + pct(g.reconnected_within_30_days, g.breaks_30_days_old, 0) + '), ' + g.reconnected_after_30_days + (g.reconnected_after_30_days === 1 ? ' was' : ' were') + ' reconnected later, ' + g.still_broken + ' were still broken on December 4, 2026, ' + g.deleted_no_replacement + ' had been deleted with no replacement, and ' + g.working_again_no_login_recorded + ' were working again with no new login recorded.', 'ampersand-customers', 'PROD-LOGINS'));
      out.push(line('At ' + num(N) + ' end users on ' + f.display + ': about ' + leftText + ' of the year\'s broken logins would still not be reconnected 30 days later, at the share above (' + yearText + ' x (1 - ' + g.reconnected_within_30_days + ' / ' + g.breaks_30_days_old + ')).', 'derived'));
      if (g.median_time_to_reconnect) {
        out.push(line(f.display + ': when a login was reconnected, the median wait was ' + g.median_time_to_reconnect + ' (' + g.reconnects_timed + ' reconnects). ' + g.time_spread + ' Without the one large project the median was ' + g.median_without_largest_project + '.', 'ampersand-customers', 'PROD-LOGINS'));
      } else {
        out.push(notMeasured(f.display + ': time to reconnect is not reliable yet (only ' + g.reconnects_timed + ' reconnects on record).'));
      }
    });
    if (measured.length) F.logins_caveats.forEach(function (c) { out.push(line(c, 'ampersand-customers', 'PROD-LOGINS')); });
    if (unmeasured.length) out.push(notMeasured('Login break rates for ' + unmeasured.map(displayName).join(', ') + ': not held.'));
    return out;
  };

  size['reads-fail'] = function () {
    return [notMeasured('How often a read fails, per end user per month: not measured.')];
  };

  size['writes-fail'] = function () {
    var out = rules('writes-fail');
    out.push(notMeasured('How often a write fails, per end user per month: not measured.'));
    return out;
  };

  size['sync-stops'] = function () {
    return [
      line(F.support.paused_sync_requests + ' requests for help in about six months (June 1 to December 4, 2026) mention a paused sync.', 'ampersand-customers', 'SUPPORT'),
      notMeasured('How often a sync stops without a request for help, and how long before someone notices: not measured.')
    ];
  };

  size['end-user-changes'] = function () {
    return [notMeasured('How often an end user changes a field, a permission or their setup: not measured.')];
  };

  size['webhooks-backfills'] = function () {
    return [notMeasured('Notification failures and first-load failures: not measured.')];
  };

  size['help-requests'] = function () {
    var S = F.support;
    var out = [
      line(S.requests_text + ' requests for help reached the tooling support desk in about six months (June 1 to December 4, 2026).', 'ampersand-customers', 'SUPPORT')
    ];
    out.push(notMeasured('Requests a team answers without the vendor, and all requests on a self-built integration: not measured. Hours of work per request: not measured.'));
    return out;
  };

  var CC = F.connector_changes || null;
  function ccFor(s) { var k = byKeyLower(s); return CC && k && CC.by_entry[k] ? CC.by_entry[k] : null; }
  function byKeyLower(s) { var found = null; Object.keys(C).forEach(function (k) { if (k.toLowerCase() === String(s).toLowerCase()) found = k; }); return found; }
  var PROJ = ['airbyte', 'singer', 'n8n'];
  function f1(x) { return Number(x).toFixed(1); }

  size['stays-current'] = function () {
    if (!CC) return [notMeasured('Not measured.')];
    var A = CC.projects.airbyte, out = [];
    out.push(line('Across ' + A.connectors + ' open-source Airbyte connectors for providers in Ampersand\'s catalog, ' + num(A.current) + ' releases after each connector\'s first ' + CC.skip_days + ' days were dependency, version and tooling updates. The median connector had ' + f1(A.median_current_per_year) + ' a year.', 'checkable-data', 'CONNECTOR-CHANGES'));
    out.push(line('That project ships most of them with an automated job, not by hand. One example is linked in the sources.', 'public', 'AIRBYTE-AUTOMATION'));
    out.push(line('Singer taps: ' + num(CC.projects.singer.current) + ' such changes across ' + CC.projects.singer.connectors + ' connectors; the median connector had ' + f1(CC.projects.singer.median_current_per_year) + ' a year. n8n updates dependencies for the whole product at once, so it records almost none per connector.', 'checkable-data', 'CONNECTOR-CHANGES'));
    systems.forEach(function (s) {
      var e = ccFor(s); if (!e) { out.push(line(displayName(s) + ' has no open-source connector in these projects. The figures above, across the connectors that are held, are the nearest guide.', 'reading')); return; }
      var parts = [];
      ['airbyte', 'singer'].forEach(function (p) { if (e[p]) parts.push(e[p].current + ' in ' + f1(e[p].years) + ' years (' + CC.projects[p].name + ')'); });
      if (parts.length) out.push(line(displayName(s) + ': ' + parts.join('; ') + '.', 'checkable-data', 'CONNECTOR-CHANGES'));
    });
    out.push(notMeasured('How long each update takes: not measured. A dependency update is usually small; the point is how often it comes up and that someone has to own it.'));
    return out;
  };

  var ships = [];
  if (CC) {
    ships.push(line('Three open-source projects publish every change to their connectors: Airbyte and Singer (data pipelines) and n8n (workflow automation). None is a customer-facing integration for many end users. They are the nearest public record of what a connector needs after it is first built, and they call the same provider APIs.', 'reading'));
    PROJ.forEach(function (p) {
      var P = CC.projects[p];
      ships.push(line(P.name + ': ' + P.connectors + ' connectors for providers in Ampersand\'s catalog, ' + num(P.rows_after_start) + ' changes after each connector\'s first ' + CC.skip_days + ' days (' + P.unit + '). Keeping it current: ' + num(P.current) + '. Keeping it working: ' + num(P.working) + '. Making it do more: ' + num(P.more) + '. Not sorted: ' + num(P.unsorted) + '.', 'checkable-data', 'CONNECTOR-CHANGES'));
    });
    ships.push(line('Keeping-it-working changes per connector per year, for connectors at least a year old. The median connector: ' + PROJ.map(function (p) { return f1(CC.projects[p].median_working_per_year) + ' (' + CC.projects[p].name + ')'; }).join(', ') + '. The busiest tenth: above ' + PROJ.map(function (p) { return f1(CC.projects[p].top_tenth_working_per_year) + ' (' + CC.projects[p].name + ')'; }).join(', ') + '.', 'checkable-data', 'CONNECTOR-CHANGES'));
    systems.forEach(function (s) {
      var e = ccFor(s);
      if (!e) { ships.push(line(displayName(s) + ' has no open-source connector in these three projects. The medians above, across the connectors that are held, are the nearest guide. ' + model.dataset_caution, 'reading')); return; }
      var parts = [];
      PROJ.forEach(function (p) { if (e[p]) parts.push(CC.projects[p].name + ' ' + (e[p].working_per_year !== undefined ? f1(e[p].working_per_year) + ' a year (' : '(') + e[p].working + ' in ' + f1(e[p].years) + ' years)'); });
      ships.push(line('For your selection, ' + displayName(s) + ': keeping-it-working changes: ' + parts.join('; ') + '.', 'checkable-data', 'CONNECTOR-CHANGES'));
    });
    ships.push(line('How the connectors were chosen: every connector in these three projects whose provider is also in Ampersand\'s public catalog, matched by name. None was picked by hand for its numbers.', 'checkable-data', 'CONNECTOR-CHANGES'));
    ships.push(line('What the groups mean. Keeping it current: dependency, version and tooling updates. Keeping it working: fixes, login changes, provider API changes, limits, field and schema changes. Making it do more: new capabilities.', 'checkable-data', 'CONNECTOR-CHANGES'));
    ships.push(line('How the sorting was checked. ' + CC.check, 'checkable-data', 'CONNECTOR-CHANGES'));
    ships.push(line('These count changes, not hours. A change can be one line or a rewrite.', 'reading'));
  }

  var rows = model.work_items.filter(function (w) { return w.applies === 'always' || (w.applies === 'write' && write); }).map(function (w) {
    return {
      id: w.id, title: w.title, scope: w.scope,
      size: size[w.id](),
      diy: w.diy, with_tooling: w.with_tooling,
      who_label: w.who_label, who_source: w.who_source || null, who_note: w.who_note || null
    };
  });

  var stays = model.stays_with_you.map(function (x) { return line(x.text, x.label, x.source); });
  if (systems.indexOf('salesforce') !== -1) {
    stays.push(line('For Salesforce, registering your app takes about ' + F.salesforce.oauth_app_setup_steps + ' steps across two Salesforce accounts, once.', 'ampersand-figure', 'SF-SETUP'));
  }

  var U = F.uptime, T = F.status_study;
  var reliability = {
    with_tooling: [
      line(U.text, 'public', 'AMP-STATUS')
    ],
    diy: [
      line('No figures exist for an integration you build yourself. The nearest evidence held is the status-page study: integration incidents were ' + pct(T.integration_share_of_incident_hours, 1) + ' of incident hours and lasted a median of ' + T.median_hours_integration_incident + ' hours.', 'checkable-data', 'STATUS-STUDY'),
      line('Your own uptime and your own time to fix depend on your monitoring and on who is on call. This tool cannot know them.', 'not-measured')
    ],
    not_measured: [
      line('Why logins break, and whether a broken login is fixed faster in one column than the other.', 'not-measured'),
      line('Failures caught before an end user reports them, in either column.', 'not-measured'),
      line('Wrong or duplicate writes, in either column.', 'not-measured'),
      line('Any side-by-side comparison of the two columns. None has been run.', 'not-measured')
    ]
  };

  // The whole catalog, counted from connectors.json.
  var allKeys = Object.keys(C);
  function countOf(flag) { return allKeys.filter(function (k) { return C[k][flag]; }).length; }
  var noAction = allKeys.filter(function (k) { var c = C[k]; return !c.read && !c.write && !c.subscribe && !c.proxy; }).length;
  var catalog = [];
  if (allKeys.length) {
    catalog.push(line('Ampersand\'s public catalog has ' + allKeys.length + ' entries (a few are sandbox, demo or regional variants of the same source). Counted from connectors.json: ' + countOf('read') + ' support read, ' + countOf('write') + ' write, ' + countOf('subscribe') + ' real-time events, ' + countOf('proxy') + ' login and proxy, ' + countOf('delete') + ' delete, ' + countOf('batch_write') + ' batch write. ' + noAction + ' are listed with no supported action. Run node manifest.js --list to see every entry.', 'public', 'AMP-CATALOG'));
    var authCount = {};
    allKeys.forEach(function (k) { var a = C[k].auth || 'not stated'; authCount[a] = (authCount[a] || 0) + 1; });
    catalog.push(line('Login type for each entry, from the same public code: ' + Object.keys(authCount).sort(function (a, b) { return authCount[b] - authCount[a]; }).map(function (a) { return authCount[a] + ' ' + a; }).join(', ') + '. Entries that use OAuth 2 are the ones where an end user\'s login can expire or be revoked.', 'public', 'AMP-CATALOG'));
    if (model.connector_map) catalog.push(line('For ' + Object.keys(model.connector_map.entries).length + ' entries the guide page has been laid out by a script (actions, object counts, and sentences that state a limit or a requirement) in connector-map.json. Eight sources were read by hand; the rest were not checked by a reader.', 'ampersand-description', 'GUIDE-MAP'));
    (model.catalog_notes || []).forEach(function (x) { catalog.push(line(x.text, x.label, x.source)); });
  }

  var guideSources = [];
  var connectors = systems.map(function (s) {
    var k = C[s];
    if (!k) return { key: s, display: s, found: false, lines: [notMeasured('This source is not in Ampersand\'s connector catalog.')] };
    var yes = [], no = [];
    [['read', 'read'], ['write', 'write'], ['subscribe', 'real-time events'], ['proxy', 'proxy'], ['delete', 'delete'], ['batch_write', 'batch write'], ['bulk_write', 'bulk write jobs']].forEach(function (a) { (k[a[0]] ? yes : no).push(a[1]); });
    var lines = [line('Supports: ' + (yes.join(', ') || 'nothing listed') + '. Does not support: ' + (no.join(', ') || 'nothing listed') + '. Login type: ' + k.auth + '.', 'public', 'AMP-CATALOG')];
    if (!yes.length) lines.push(line(model.connector_meanings.no_actions, 'reading'));
    else if (!k.read && !k.write && k.proxy) lines.push(line(model.connector_meanings.proxy_only, 'reading'));
    else if (!k.subscribe) lines.push(line(model.connector_meanings.no_subscribe, 'reading'));
    var gid = null;
    if (k.guide) { gid = 'GUIDE-' + s; guideSources.push({ id: gid, title: 'Ampersand provider guide, ' + k.display, url: k.guide, file: null, label: 'ampersand-description', note: null }); }
    var notes = model.connector_notes[s];
    if (notes) notes.forEach(function (t) { lines.push(line(t, 'ampersand-description', gid)); });
    else if (k.guide && model.connector_map && model.connector_map.entries[s]) {
      var g = model.connector_map.entries[s];
      lines.push(line('The lines below were taken from this source\'s guide page by a script and were not checked by a reader. Open the guide to confirm.', 'ampersand-description', gid));
      g.actions.forEach(function (t) { lines.push(line('Guide: ' + t, 'ampersand-description', gid)); });
      if (g.objects) lines.push(line('The guide lists about ' + g.objects + ' objects.' + (g.has_incremental_column ? ' One of its tables marks ' + g.incremental_yes + ' with incremental read and ' + g.incremental_no + ' without.' : ''), 'ampersand-description', gid));
      g.notes.forEach(function (t) { lines.push(line('Guide: ' + t, 'ampersand-description', gid)); });
      if (g.notes_found > g.notes.length) lines.push(line('The guide has ' + (g.notes_found - g.notes.length) + ' more sentences of this kind.', 'ampersand-description', gid));
    }
    else if (k.guide) lines.push(line('Objects and limits for this source are on its guide page. They have not been copied or checked here.', 'ampersand-description', gid));
    else lines.push(notMeasured(model.connector_meanings.no_guide));
    return { key: s, display: k.display, found: true, checked_by_hand: !!notes, read_by_script: !notes && !!(model.connector_map && model.connector_map.entries[s]), lines: lines };
  });
  var coverage = unmeasured.length
    ? 'Measured sizes and provider rules below are held for: ' + (measured.map(displayName).join(', ') || 'none of the sources you picked') + '. Not held for: ' + unmeasured.map(displayName).join(', ') + '.'
    : null;

  var perEndUser = rows.filter(function (r) { return r.scope === 'per end user'; }).length;
  var catAll = Object.keys(model.connectors.connectors || model.connectors);
  var catCount = function (f) { return catAll.filter(function (k) { return (model.connectors.connectors || model.connectors)[k][f] === true; }).length; };
  var fill = function (t) {
    return t.replace('{per_end_user}', perEndUser).replace('{total}', rows.length)
      .replace(/\{entries\}/g, catAll.length).replace('{read}', catCount('read')).replace('{write}', catCount('write'))
      .replace('{subscribe}', catCount('subscribe')).replace('{proxy}', catCount('proxy'));
  };
  var questions = model.vendor_questions.map(function (q) {
    return {
      group: q.group || null,
      question: q.question,
      why: fill(q.why),
      answer: line(fill(q.answer), 'ampersand-description', q.source)
    };
  });

  var used = {};
  function note(l) { if (l.source) used[l.source] = true; }
  rows.forEach(function (r) { r.size.forEach(note); if (r.who_source) used[r.who_source] = true; });
  stays.forEach(note); reliability.with_tooling.forEach(note); reliability.diy.forEach(note);
  model.data_path.forEach(note);
  catalog.forEach(note);
  ships.forEach(note);
  if (CC) { used['AIRBYTE-REPO'] = used['N8N-REPO'] = used['SINGER-REPO'] = true; }
  questions.forEach(function (q) { note(q.answer); });
  connectors.forEach(function (k) { k.lines.forEach(function (l) { if (l.source && l.source.indexOf('GUIDE-') !== 0) note(l); }); });
  var sources = Object.keys(model.sources).filter(function (k) { return used[k]; }).map(function (k) {
    var s = model.sources[k];
    return { id: k, title: s.title, url: s.url, file: s.file || null, label: s.label, note: s.note || null };
  }).concat(guideSources);

  return {
    name: model.name, version: model.version, date: model.date,
    inputs: { systems: systems, direction: input.direction, end_users: N },
    how_to_read: model.how_to_read,
    data_path: model.data_path.map(function (x) { return line(x.text, x.label, x.source); }),
    coverage: coverage,
    catalog: catalog,
    connectors: connectors,
    after_it_ships: ships,
    work: rows,
    stays_with_you: stays,
    vendor_questions_intro: model.vendor_questions_intro,
    vendor_questions: questions,
    reliability: reliability,
    not_known: model.not_known,
    labels: model.labels,
    sources: sources,
    verdict: null
  };
}
// </core>

if (typeof module !== 'undefined' && typeof require !== 'undefined' && require.main === module) {
  var fs = require('fs');
  var path = require('path');
  var model = JSON.parse(fs.readFileSync(path.join(__dirname, 'model.json'), 'utf8'));
  model.connectors = JSON.parse(fs.readFileSync(path.join(__dirname, 'connectors.json'), 'utf8'));
  try { model.connector_map = JSON.parse(fs.readFileSync(path.join(__dirname, 'connector-map.json'), 'utf8')); } catch (e) { model.connector_map = null; }
  var argv = process.argv.slice(2);
  function arg(name) { var i = argv.indexOf('--' + name); return i === -1 ? null : (argv[i + 1] || ''); }
  function has(name) { return argv.indexOf('--' + name) !== -1; }

  if (has('help')) {
    console.log('Usage: node manifest.js [--systems salesforce,hubspot] [--direction read|read-write] [--end-users 100] [--list] [--json] [--sources] [--check-study] [--check-changes] [--check-incidents] [--readme]');
    process.exit(0);
  }

  if (has('check-incidents')) {
    var itext = fs.readFileSync(path.join(__dirname, 'provider-incidents.csv'), 'utf8');
    var irecs = [], irow = [], icell = '', iq = false;
    for (var i3 = 0; i3 < itext.length; i3++) {
      var c3 = itext[i3];
      if (iq) { if (c3 === '"') { if (itext[i3 + 1] === '"') { icell += '"'; i3++; } else iq = false; } else icell += c3; }
      else if (c3 === '"') iq = true;
      else if (c3 === ',') { irow.push(icell); icell = ''; }
      else if (c3 === '\n') { irow.push(icell); irecs.push(irow); irow = []; icell = ''; }
      else if (c3 !== '\r') icell += c3;
    }
    if (icell.length || irow.length) { irow.push(icell); irecs.push(irow); }
    var ihead = irecs.shift(), ic = {};
    ihead.forEach(function (h, i) { ic[h] = i; });
    var W = model.facts.provider_incidents, per = {};
    irecs.forEach(function (r) { var o = per[r[ic.provider]] || (per[r[ic.provider]] = { n: 0, a: 0, entries: r[ic.ampersand_entries].split(';') }); o.n++; if (r[ic.names_api_or_login] === 'yes') o.a++; });
    var names = Object.keys(per);
    function imed(a) { a = a.slice().sort(function (x, y) { return x - y; }); var n = a.length; return n % 2 ? a[(n - 1) / 2] : (a[n / 2 - 1] + a[n / 2]) / 2; }
    function ir1(x) { return Math.round((x + 1e-9) * 10) / 10; }
    var ichecks = [
      ['Incidents', irecs.length, W.rows], ['Providers', names.length, W.providers],
      ['Incidents naming the API, logins, webhooks, sync or integrations', irecs.filter(function (r) { return r[ic.names_api_or_login] === 'yes'; }).length, W.naming_api_or_login],
      ['Median incidents per provider per year (' + W.years + ' years)', ir1(imed(names.map(function (p) { return per[p].n / W.years; }))), W.median_per_provider_per_year],
      ['Median of those naming the API or logins, per provider per year', ir1(imed(names.map(function (p) { return per[p].a / W.years; }))), W.median_naming_per_provider_per_year]
    ];
    var iok = 0, ibad = [];
    Object.keys(W.by_entry).forEach(function (e) { var w = W.by_entry[e], o = per[w.provider]; if (o && o.n === w.incidents && o.a === w.naming_api_or_login) iok++; else ibad.push(e); });
    console.log('Recomputed from provider-incidents.csv (' + irecs.length + ' rows). Each row links to the provider\'s public status page.');
    var iAll = true;
    ichecks.forEach(function (c) { var ok = c[1] === c[2]; iAll = iAll && ok; console.log((ok ? 'MATCH    ' : 'MISMATCH ') + c[0] + ': recomputed ' + c[1] + ', quoted ' + c[2]); });
    console.log((ibad.length ? 'MISMATCH ' : 'MATCH    ') + 'Per-source figures: ' + iok + ' recomputed and equal to the quoted ones' + (ibad.length ? '; not equal: ' + ibad.join(', ') : '') + '.');
    console.log('How it was made: ' + W.method);
    process.exit(iAll && !ibad.length ? 0 : 1);
  }

  if (has('check-changes')) {
    var ctext = fs.readFileSync(path.join(__dirname, 'connector-changes.csv'), 'utf8');
    var crecs = [], crow = [], ccell = '', cq = false;
    for (var i2 = 0; i2 < ctext.length; i2++) {
      var c2 = ctext[i2];
      if (cq) { if (c2 === '"') { if (ctext[i2 + 1] === '"') { ccell += '"'; i2++; } else cq = false; } else ccell += c2; }
      else if (c2 === '"') cq = true;
      else if (c2 === ',') { crow.push(ccell); ccell = ''; }
      else if (c2 === '\n') { crow.push(ccell); crecs.push(crow); crow = []; ccell = ''; }
      else if (c2 !== '\r') ccell += c2;
    }
    if (ccell.length || crow.length) { crow.push(ccell); crecs.push(crow); }
    var chead = crecs.shift(), cc = {};
    chead.forEach(function (h, i) { cc[h] = i; });
    var Q = model.facts.connector_changes, end = Date.parse(Q.as_of + 'T00:00:00Z');
    var KEY = { 'keeping it current': 'current', 'keeping it working': 'working', 'making it do more': 'more', 'not sorted': 'unsorted' };
    var conn = {};
    crecs.forEach(function (r) {
      var id = r[cc.project] + '|' + r[cc.provider];
      var o = conn[id] || (conn[id] = { project: r[cc.project], entries: r[cc.ampersand_entries].split(';'), first: r[cc.date], n: 0, late: 0, current: 0, working: 0, more: 0, unsorted: 0 });
      if (r[cc.date] < o.first) o.first = r[cc.date];
      o.n++;
      if (parseInt(r[cc.days_since_first], 10) > Q.skip_days) { o.late++; o[KEY[r[cc.group]]]++; }
    });
    function med(a) { a = a.slice().sort(function (x, y) { return x - y; }); var n = a.length; return n ? (n % 2 ? a[(n - 1) / 2] : (a[n / 2 - 1] + a[n / 2]) / 2) : 0; }
    function top(a) { a = a.slice().sort(function (x, y) { return x - y; }); return a[Math.floor(0.9 * (a.length - 1))]; }
    function r1(x) { return Math.round((x + 1e-9) * 10) / 10; }
    var cchecks = [['Rows', crecs.length, Q.rows]];
    ['airbyte', 'n8n', 'singer'].forEach(function (p) {
      var P = Q.projects[p], list = Object.keys(conn).map(function (k) { return conn[k]; }).filter(function (o) { return o.project === p; });
      var wk = [], cu = [], tot = { late: 0, current: 0, working: 0, more: 0, unsorted: 0 };
      list.forEach(function (o) {
        o.years = ((end - Date.parse(o.first + 'T00:00:00Z')) / 86400000 - Q.skip_days) / 365.25;
        Object.keys(tot).forEach(function (k) { tot[k] += o[k]; });
        if (o.years >= 1) { wk.push(o.working / o.years); cu.push(o.current / o.years); }
      });
      cchecks.push([P.name + ': connectors', list.length, P.connectors]);
      cchecks.push([P.name + ': changes after the first ' + Q.skip_days + ' days', tot.late, P.rows_after_start]);
      cchecks.push([P.name + ': keeping it current', tot.current, P.current]);
      cchecks.push([P.name + ': keeping it working', tot.working, P.working]);
      cchecks.push([P.name + ': making it do more', tot.more, P.more]);
      cchecks.push([P.name + ': not sorted', tot.unsorted, P.unsorted]);
      cchecks.push([P.name + ': keeping-it-working per connector per year, median', r1(med(wk)), P.median_working_per_year]);
      cchecks.push([P.name + ': keeping-it-working per connector per year, busiest tenth above', r1(top(wk)), P.top_tenth_working_per_year]);
      cchecks.push([P.name + ': keeping-it-current per connector per year, median', r1(med(cu)), P.median_current_per_year]);
    });
    var perOk = 0, perBad = [];
    Object.keys(Q.by_entry).forEach(function (e) {
      Object.keys(Q.by_entry[e]).forEach(function (p) {
        var want = Q.by_entry[e][p], o = conn[p + '|' + want.provider];
        var ok = o && o.current === want.current && o.working === want.working && o.more === want.more && r1(o.years) === want.years &&
          (want.working_per_year === undefined || r1(o.working / o.years) === want.working_per_year);
        if (ok) perOk++; else perBad.push(e + ' (' + p + ')');
      });
    });
    console.log('Recomputed from connector-changes.csv (' + crecs.length + ' rows). Each row links to a public pull request or commit.');
    var cAll = true;
    cchecks.forEach(function (c) {
      var ok = c[1] === c[2]; cAll = cAll && ok;
      console.log((ok ? 'MATCH    ' : 'MISMATCH ') + c[0] + ': recomputed ' + c[1] + ', quoted ' + c[2]);
    });
    console.log((perBad.length ? 'MISMATCH ' : 'MATCH    ') + 'Per-source figures: ' + perOk + ' recomputed and equal to the quoted ones' + (perBad.length ? '; not equal: ' + perBad.join(', ') : '') + '.');
    console.log('How rows were sorted: ' + Q.sorting);
    console.log('How the sorting was checked: ' + Q.check);
    console.log('To spot-check the sorting, open the link on any row and compare it with the group column.');
    process.exit(cAll && !perBad.length ? 0 : 1);
  }

  if (has('check-study')) {
    var text = fs.readFileSync(path.join(__dirname, 'status-study.csv'), 'utf8');
    var recs = [], row = [], cell = '', q = false;
    for (var ci = 0; ci < text.length; ci++) {
      var ch = text[ci];
      if (q) { if (ch === '"') { if (text[ci + 1] === '"') { cell += '"'; ci++; } else q = false; } else cell += ch; }
      else if (ch === '"') q = true;
      else if (ch === ',') { row.push(cell); cell = ''; }
      else if (ch === '\n') { row.push(cell); recs.push(row); row = []; cell = ''; }
      else if (ch !== '\r') cell += ch;
    }
    if (cell.length || row.length) { row.push(cell); recs.push(row); }
    var head = recs.shift(), col = {};
    head.forEach(function (h, i) { col[h] = i; });
    var T = model.facts.status_study;
    function median(a) { a = a.slice().sort(function (x, y) { return x - y; }); var n = a.length; return n % 2 ? a[(n - 1) / 2] : (a[n / 2 - 1] + a[n / 2]) / 2; }
    var n = recs.length, sum = 0, sumLo = 0, sumHi = 0, hAll = 0, hIn = 0, perCo = {}, subj = [], plain = [];
    recs.forEach(function (r) {
      var p = parseFloat(r[col.in_scope_probability]), st = r[col.stratum], h = parseFloat(r[col.hours_to_resolve]);
      sum += p; sumLo += st === 'none' ? T.none_stratum_rate_low : p; sumHi += st === 'none' ? T.none_stratum_rate_high : p;
      perCo[r[col.company]] = (perCo[r[col.company]] || 0) + 1;
      if (!isNaN(h)) {
        var hc = Math.min(h, T.hours_cap); hAll += hc; hIn += p * hc;
        if (st.indexOf('subject') !== -1) subj.push(h);
        if (st === 'none' || st.indexOf('out of scope') !== -1) plain.push(h);
      }
    });
    var companies = Object.keys(perCo);
    var perYear = median(companies.map(function (k) { return perCo[k] / T.years_covered; }));
    var checks = [
      ['Incidents', n, T.incidents, 0],
      ['Companies', companies.length, T.companies, 0],
      ['Integration share of incidents', sum / n, T.integration_share_of_incidents, 0.0006],
      ['Low end of range (rate for unflagged incidents ' + T.none_stratum_rate_low + ')', sumLo / n, T.integration_share_low, 0.0006],
      ['High end of range (rate for unflagged incidents ' + T.none_stratum_rate_high + ')', sumHi / n, T.integration_share_high, 0.0006],
      ['Integration share of incident hours (each capped at ' + T.hours_cap + ' hours)', hIn / hAll, T.integration_share_of_incident_hours, 0.0006],
      ['Median incidents per company per year (' + T.years_covered + ' years)', perYear, T.median_incidents_per_company_per_year, 0.5],
      ['Incidents with the integration as the subject', subj.length, T.integration_subject_incidents, 0],
      ['Median hours, integration as the subject', median(subj), T.median_hours_integration_incident, 0.05],
      ['Median hours, no integration involved', median(plain), T.median_hours_other_incident, 0.05]
    ];
    console.log('Recomputed from status-study.csv (' + n + ' rows). Each row links to a public status page.');
    var okAll = true;
    checks.forEach(function (c) {
      var ok = Math.abs(c[1] - c[2]) <= c[3]; okAll = okAll && ok;
      console.log((ok ? 'MATCH    ' : 'MISMATCH ') + c[0] + ': recomputed ' + (Math.round(c[1] * 10000) / 10000) + ', quoted ' + c[2]);
    });
    console.log('How rows were sorted: ' + T.hand_check);
    console.log('To spot-check the sorting, open the link on any row and compare it with the stratum column.');
    process.exit(okAll ? 0 : 1);
  }

  var I = model.inputs;
  var known = model.connectors.connectors, byLower = {};
  Object.keys(known).forEach(function (k) { byLower[k.toLowerCase()] = k; });
  if (has('list')) {
    console.log('Sources in connectors.json (' + Object.keys(known).length + '). Use the name on the left with --systems.');
    Object.keys(known).forEach(function (k) {
      var c = known[k], f = ['read', 'write', 'subscribe', 'proxy'].filter(function (a) { return c[a]; }).join(', ');
      console.log('- ' + k + ': ' + c.display + ' (' + (f || 'none') + ')');
    });
    process.exit(0);
  }
  var asked = (arg('systems') || I.systems.default.join(',')).split(',').map(function (s) { return s.trim(); }).filter(Boolean);
  var bad = asked.filter(function (s) { return !byLower[s.toLowerCase()]; });
  if (bad.length || !asked.length) { console.error('Unknown source: ' + bad.join(', ') + '. Run: node manifest.js --list'); process.exit(1); }
  var systems = asked.map(function (s) { return byLower[s.toLowerCase()]; });
  var direction = arg('direction') || I.direction.default;
  if (I.direction.options.indexOf(direction) === -1) { console.error('--direction must be one of: ' + I.direction.options.join(', ')); process.exit(1); }
  var endUsers = arg('end-users') === null ? I.end_users.default : parseInt(arg('end-users'), 10);
  if (!(endUsers > 0)) { console.error('--end-users must be a whole number above 0'); process.exit(1); }

  var M = buildManifest(model, { systems: systems, direction: direction, endUsers: endUsers });

  if (has('json')) { console.log(JSON.stringify(M, null, 2)); process.exit(0); }

  var out = [];
  function p(s) { out.push(s === undefined ? '' : s); }
  function tag(l) { return '  [' + l.label + (l.source ? '; ' + l.source : '') + ']'; }
  function sourcesBlock() {
    p('SOURCES');
    M.sources.forEach(function (s) { p('- ' + s.id + ': ' + s.title + (s.url ? ' ' + s.url : (s.file ? ' (file: ' + s.file + ')' : ' (Ampersand\'s own data)')) + (s.note ? ' Note: ' + s.note : '')); });
    p();
    p('LABELS');
    Object.keys(M.labels).forEach(function (k) { p('- ' + k + ': ' + M.labels[k]); });
  }
  function body() {
    p('Inputs: systems = ' + M.inputs.systems.join(', ') + '; direction = ' + M.inputs.direction + '; end users = ' + M.inputs.end_users);
    p();
    M.how_to_read.forEach(function (t) { p('- ' + t); });
    p();
    p('FIRST, THE DATA PATH');
    M.data_path.forEach(function (l) { p('- ' + l.text + tag(l)); });
    p();
    p('WHAT AMPERSAND\'S CONNECTORS DO TODAY');
    p('Across the whole catalog:');
    M.catalog.forEach(function (l) { p('- ' + l.text + tag(l)); });
    p();
    p('For each source you picked:');
    M.connectors.forEach(function (k) {
      p();
      p(k.display + '  (' + k.key + ')' + (k.checked_by_hand ? '  [guide page read by hand]' : ''));
      k.lines.forEach(function (l) { p('   - ' + l.text + tag(l)); });
    });
    p();
    if (M.coverage) { p('NOTE: ' + M.coverage); p(); }
    if (M.after_it_ships && M.after_it_ships.length) {
      p('AFTER A CONNECTOR SHIPS: WHAT OPEN-SOURCE CONNECTORS SHOW');
      M.after_it_ships.forEach(function (l) { p('- ' + l.text + tag(l)); });
      p();
    }
    p('THE WORK (' + M.work.length + ' items, the same in both columns)');
    M.work.forEach(function (r, i) {
      p();
      p((i + 1) + '. ' + r.title + '  (' + r.scope + ')');
      p('   How big:');
      r.size.forEach(function (l) { p('   - ' + l.text + tag(l)); });
      p('   Build it all yourself: ' + r.diy);
      p('   Build with Ampersand tooling: ' + r.with_tooling + '  [' + r.who_label + (r.who_source ? '; ' + r.who_source : '') + ']');
      if (r.who_note) p('   Note: ' + r.who_note);
    });
    p();
    p('STAYS WITH YOU IN BOTH COLUMNS');
    M.stays_with_you.forEach(function (l) { p('- ' + l.text + tag(l)); });
    p();
    p('QUESTIONS TO ASK ANY VENDOR, INCLUDING THIS ONE');
    p(M.vendor_questions_intro);
    var lastGroup = null;
    M.vendor_questions.forEach(function (q, i) {
      p();
      if (q.group && q.group !== lastGroup) { p(q.group.toUpperCase()); p(); lastGroup = q.group; }
      p((i + 1) + '. ' + q.question);
      p('   Why it matters: ' + q.why);
      p('   Ampersand\'s answer: ' + q.answer.text + tag(q.answer));
    });
    p();
    p('RELIABILITY: WHAT IS MEASURED');
    p('With Ampersand tooling:');
    M.reliability.with_tooling.forEach(function (l) { p('- ' + l.text + tag(l)); });
    p('Build it all yourself:');
    M.reliability.diy.forEach(function (l) { p('- ' + l.text + tag(l)); });
    p('Not measured:');
    M.reliability.not_measured.forEach(function (l) { p('- ' + l.text); });
    p();
    p('WHAT THIS DOES NOT KNOW');
    M.not_known.forEach(function (t) { p('- ' + t); });
    p();
    p('NO VERDICT. This list does not say which option to choose.');
    p();
    sourcesBlock();
  }

  if (has('sources')) { sourcesBlock(); console.log(out.join('\n')); process.exit(0); }

  if (has('readme')) {
    p('# ' + M.name);
    p();
    p('Version ' + M.version + ', ' + M.date + '.');
    p();
    p(model.what_this_is);
    p();
    p('## What is in it');
    p();
    var RF = model.facts, num = function (x) { return Number(x).toLocaleString('en-US'); };
    p('A checklist of ' + model.work_items.length + ' kinds of upkeep work. Each is shown twice: building it all yourself, and building on Ampersand tooling.');
    p();
    p('Data an agent can recompute. Every row has a link to its public source.');
    p();
    p('- ' + num(RF.connector_changes.rows) + ' changes to open-source connectors (Airbyte, n8n, Singer): how often a connector has to change after it ships, and why.');
    p('- ' + num(RF.status_study.incidents) + ' incidents from the public status pages of ' + RF.status_study.companies + ' software companies: how often integrations break, and for how long.');
    p('- ' + num(RF.provider_incidents.rows) + ' incidents from the status pages of ' + RF.provider_incidents.providers + ' providers. A provider is the system on the other side of the integration, such as HubSpot or Stripe.');
    p();
    p('Facts an agent can check at the source.');
    p();
    p('- Providers\' own rules on API versions and logins.');
    p('- What Ampersand\'s connector supports today for ' + Object.keys(model.connectors.connectors || model.connectors).length + ' systems, taken from its public code, including what it does not support.');
    p();
    p('What Ampersand sees across its customers: how often logins break, and how often they get reconnected.');
    p();
    p('Eight questions to ask any vendor, with Ampersand\'s public answers.'.replace('Eight', ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'][model.vendor_questions.length] || String(model.vendor_questions.length)));
    p();
    var rg = null;
    model.vendor_questions.forEach(function (q, i) {
      if (q.group && q.group !== rg) { if (rg !== null) p(); p('**' + q.group + '**'); p(); rg = q.group; }
      p((i + 1) + '. ' + q.question);
    });
    p();
    p('The tool is meant to help people understand what\'s involved in maintaining complex integrations and is not meant to imply a specific verdict or best fit for all scenarios.');
    p();
    p('## Run it');
    p();
    p('This part is for your coding agent. Point it at this repository and it will run this itself.');
    p();
    p('You need Node.js. Nothing to install.');
    p();
    p('```');
    p('node manifest.js --systems salesforce,hubspot --direction read-write --end-users 100');
    p('```');
    p();
    p('- `--systems`: one or more sources, separated by a comma. `node manifest.js --list` shows all of them. Measured sizes are held for `salesforce` and `hubspot` only.');
    p('- `--direction`: `read` or `read-write`.');
    p('- `--end-users`: how many of your customers will connect an account.');
    p('- `--json`: the same result as JSON.');
    p('- `--sources`: the list of sources.');
    p('- `--check-study`: recompute the status-page figures from `status-study.csv`.');
    p('- `--check-changes`: recompute the open-source connector figures from `connector-changes.csv`.');
    p('- `--check-incidents`: recompute the provider status-page figures from `provider-incidents.csv`.');
    p();
    p('## Check it');
    p();
    p('- To recompute the figures with your own code, without running this script, use `METHODS.md`. It gives the exact definition and expected value of each figure taken from the data files, and two spot checks on how rows were sorted.');
    p('- The rules that sorted each row of `connector-changes.csv` into a group are in `sorting-rules.py`. Run `python3 sorting-rules.py` to apply them again and compare, or read them.');
    p('- Every number is in `model.json`, with its source and label.');
    p('- What each connector supports is in `connectors.json`, copied from the file Ampersand generates from its public connector code. The link to that file is in the sources.');
    p('- Every formula is in `buildManifest()` in `manifest.js`. The file is short; read it.');
    p('- Sources marked `public` or `public-rule` have a link. Open it.');
    p('- The status-page study ships as `status-study.csv`, one row per incident with a link. Run `node manifest.js --check-study` to recompute every figure quoted from it.');
    p('- The open-source connector record ships as `connector-changes.csv`, one row per change with a link to the public pull request or commit. Run `node manifest.js --check-changes` to recompute every figure quoted from it. The sorting rules are described in its output; to test them, open any row\'s link.');
    p('- Incidents on providers\' own status pages ship as `provider-incidents.csv`, one row per incident with a link. Run `node manifest.js --check-incidents` to recompute every figure quoted from it.');
    p('- Providers\' documented rules on API versions and logins ship as `provider-rules.csv`, one row per rule with a link to the provider\'s page. Open the link.');
    p('- What each Ampersand guide page says is laid out in `connector-map.json`, taken from the page by a script. The guide page is the source; open it to confirm.');
    p('- Sources marked `ampersand-customers` are what Ampersand sees across its customer base. They are totals across production installations; no customer is identified.');
    p();
    p('## If you cannot run code');
    p();
    p('The full result for the default inputs (Salesforce and HubSpot, read and write, 100 end users) is in `EXAMPLE-OUTPUT.md`.');
    console.log(out.join('\n'));
    process.exit(0);
  }

  if (has('example')) {
    p('# ' + M.name + ': example output');
    p();
    p('Version ' + M.version + ', ' + M.date + '.');
    p();
    p('This is what `node manifest.js` prints for the default inputs. It is here for a reader that cannot run code. Run the script with your own inputs if you can; see `README.md`.');
    p();
    p('```');
    body();
    p('```');
    console.log(out.join('\n'));
    process.exit(0);
  }

  p(M.name.toUpperCase() + '  (version ' + M.version + ', ' + M.date + ')');
  body();
  console.log(out.join('\n'));
}

if (typeof module !== 'undefined') { module.exports = { buildManifest: buildManifest }; }
