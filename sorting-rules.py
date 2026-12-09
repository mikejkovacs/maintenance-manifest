# The rules that sorted every row of connector-changes.csv into a category and a group.
#
# Run it:  python3 sorting-rules.py
# It needs Python 3 and nothing else. It reads connector-changes.csv in this folder, applies the
# rules below to each row's one line of text again, and reports how many rows get the category the
# file gives them. It writes nothing and makes no network calls.
#
# Rules are applied in order; the first that matches wins. A row that matches none is 'other'.
# The rules read only the row's text. They do not read the code change behind it.
#
# One step comes after the rules. For some rows the files the change touched were looked up in the
# project's public repository: every Singer row, and the Salesforce and HubSpot rows of Airbyte and
# n8n. The 'touched' column holds the result: 'code', 'tests only', 'docs, packaging or CI only',
# 'not found', or empty when the row was not looked up. A row the rules put in 'keeping it working'
# that touched only tests, docs, packaging or CI files is moved to 'keeping it current'. Its category
# is left as the rules gave it.
import csv, os, re, collections

RULES = [
    ('routine', r'^update dependencies\.?$|\[autopull\]|base image|poetry|\bcdk\b|airbyte[- ]lib|airbyte-ci|docker|manifest-only|manifest only|low[- ]code|connector builder|compatible with builder|release candidate|promoted? .*\bga\b|\bbump|\bpin(ned)?\b|python 3\.|\blint|\bformat(ting)? (code|fix)|unit test|integration test|acceptance test|\btests?\b only|^add tests|^docs?[:(]|documentation|metadata|licen[sc]e|airbytelogger|\bicon\b|connector cards?|title/description|schema descriptions|\bqa checks?|source-declarative-manifest|pyproject|certif(y|ied)|inline schemas|\bstrict[- ]encrypt|migrat\w+ to (python|pip|manifest|inline)|configuration copy|\btooltip|test[- ]only|test coverage|per-stream state|deprecated (authenticator|state method|authspecification|messagerepresentation\w*|class|package)|authspecification|deadlineaction|upgradedeadline|availabilitystrategy'),
    ('login', r'\boauth|\bauth(entication|orization|enticat\w+|oriz\w+)?\b|\btokens?\b|credential|\bscopes?\b|\blog[- ]?in\b|api[- ]key|\bjwt\b|client[- ](id|secret)|refresh token|\bsso\b|service (account|key)|private app'),
    ('provider-api-change', r'api version|\bsunset|end[- ]of[- ]life|\beol\b|\bretir(e|ed|ing)\b|api deprecat|deprecat\w* (api|endpoint|field|metric|stream|scope|parameter)|(api|endpoint|field|metric|stream|scope)s? (is |are |was |were )?(being )?deprecat|due to .{0,40}deprecat|api v\d|\bto v\d+(\.\d+)? of the|upgrade (the )?api|migrat\w+ to (the )?(new |v\d|graphql|rest|api)|new api|legacy api|no longer (supported|available|returns)|removed? (by|from) (the )?(api|provider)|api change|changed? in the api|endpoint (was |is )?(removed|changed|replaced)'),
    ('limits', r'rate[- ]?limit|\b429\b|throttl|back[- ]?off|\bquota|too many requests|request limit|api limit|daily limit'),
    ('fix', r'\bfix|\bbug|\berror|\bfail|\bretr(y|ies)|time[- ]?out|\bcrash|\bcorrect|\bresolve|\bmissing|\bwrong|\bhang|\bduplicate|\bhandle[sd]?\b|\bhandling|\bexception|\bbroken|\bissue|\bworkaround|\bprevent|\binvalid|\bincorrect|\bedge case|\bregression|\bpatch|\bnull\b|\bempty|not (set|found|working|returned)|\b(4\d\d|5\d\d)\b|\bskip'),
    ('fields-and-schemas', r'\bschema|\bfields?\b|\bcolumns?\b|data ?type|\bproperty|\bproperties|\bcursor|primary key|\bnullable|\btype of\b|date[- ]?time|date format|\benum'),
    ('new-capability', r'\badd(s|ed|ing)?\b|\bnew\b|\bsupport|\bintroduc|\bimplement|\benable|\ballow|incremental|\bstreams?\b|initial release|\bcreate|\boption|\bparameter|\bconfigur|\bimprove|\bperformance|\bspeed|\bfaster'),
]
RULES = [(n, re.compile(p, re.I)) for n, p in RULES]

# Singer only: a row matching this is 'routine' before the rules above are tried.
SINGER_ROUTINE = re.compile(r'^bump\b|\bbump(ed|ing)? (to|version|tap|the version)|version bump|^version \d|\bchangelog\b|\breadme\b|\.md\b|\bcircle(ci)?\b|\.gitkeep|setup\.py|\bpylint|\bpin(ned)?\b|\bdependenc|best practices|\bcodeowners|pull request template|\blicen[sc]e|^initial commit|^first commit|\bbump\b.*\b(requests|singer|urllib|backoff|python)\b|upgrade (python|singer)|\buv\b|^release ', re.I)

# n8n only: the project labels each change itself (fix, feat, test, docs and so on) in its commit
# title. That label was used first: test, refactor, docs, chore, ci, build and style are 'routine';
# feat is 'new-capability'; otherwise the login, provider-api-change and limits rules are tried;
# otherwise fix and perf are 'fix' and anything else is 'other'. The label is not a column in
# connector-changes.csv, so n8n rows cannot be sorted again from this file. To check one, open its link.

# Each category belongs to one group.
GROUP = {
    'routine': 'keeping it current',
    'fix': 'keeping it working', 'login': 'keeping it working', 'provider-api-change': 'keeping it working',
    'limits': 'keeping it working', 'fields-and-schemas': 'keeping it working',
    'new-capability': 'making it do more',
    'other': 'not sorted',
}


NO_CODE = ('tests only', 'docs, packaging or CI only')


def group_of(category, touched):
    g = GROUP[category]
    if g == 'keeping it working' and touched in NO_CODE:
        return 'keeping it current'
    return g


def sort_text(project, text):
    if project == 'singer' and SINGER_ROUTINE.search(text):
        return 'routine'
    for name, pattern in RULES:
        if pattern.search(text):
            return name
    return 'other'


if __name__ == '__main__':
    path = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'connector-changes.csv')
    rows = list(csv.DictReader(open(path, encoding='utf8')))
    print('Read', len(rows), 'rows from connector-changes.csv.')
    for project in ('airbyte', 'singer'):
        mine = [r for r in rows if r['project'] == project]
        same = sum(1 for r in mine if sort_text(project, r['text']) == r['category'] and group_of(r['category'], r['touched']) == r['group'])
        print('%s: %d of %d rows get the same category and group when the rules are applied again.' % (project, same, len(mine)))
    n8n = [r for r in rows if r['project'] == 'n8n']
    ok = sum(1 for r in n8n if group_of(r['category'], r['touched']) == r['group'])
    print('n8n: %d rows. Not sorted again here: they were sorted first by the project\'s own label, which is not in the file. Group follows category on %d of %d.' % (len(n8n), ok, len(n8n)))
    moved = collections.Counter(r['project'] for r in rows if GROUP[r['category']] == 'keeping it working' and r['touched'] in NO_CODE)
    print('Moved from keeping it working to keeping it current because the change touched no code: ' + ', '.join('%s %d' % (p, moved[p]) for p in ('airbyte', 'n8n', 'singer')) + '.')
    print('This shows the file follows the rules. It does not show the rules are right; open row links to judge that.')
