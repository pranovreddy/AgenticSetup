"""Builds agentic-onboarding-plus-score.html: a copy of the prototype where the enterprise is THE FUTURE TECH
(from Graph Intelligence) instead of SBI, with the enterprise trust score after KYC and a dispute form.
The original agentic-flipcards-consent-migration.html is not touched.

python3 build/make_score.py
"""
import os, re, gzip, base64, subprocess, sys
S = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'
# python3 build/make_score.py        -> The Future Tech, score 5 with dispute
# python3 build/make_score.py sbi    -> SBI, score 100 / 100, no dispute
# python3 build/make_score.py [sbi] --base proto/base/Migration_plus_onboarding_1.html
#   builds on a finished prototype file instead of build/; only the KYC and enterprise changes are applied
SBI = 'sbi' in sys.argv[1:]
BASE = sys.argv[sys.argv.index('--base') + 1] if '--base' in sys.argv else None
ROOT = os.path.dirname(S.rstrip('/'))
if BASE:
    OUT = os.path.join(ROOT, 'migration-plus-onboarding-' + ('sbi' if SBI else 'future-tech') + '.html')
else:
    OUT = os.path.join(ROOT, 'agentic-onboarding-sbi-score.html' if SBI else 'agentic-onboarding-plus-score.html')
    subprocess.run([sys.executable, S + 'build/make.py'], check=True, stdout=subprocess.DEVNULL)

DATA = re.compile(r'data:[a-z/+.-]+;base64,[A-Za-z0-9+/=]+')
def outside_data(text, fn):
    """apply fn to the text but never inside base64 data URIs"""
    out, last = [], 0
    for m in DATA.finditer(text):
        out.append(fn(text[last:m.start()])); out.append(m.group(0)); last = m.end()
    out.append(fn(text[last:])); return ''.join(out)

TFT_SVG = ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" rx="24" fill="#fff"/>'
           '<path d="M24 74a38 38 0 0 1 72-30" fill="none" stroke="#c8102e" stroke-width="7" stroke-linecap="round"/>'
           '<path d="M96 46a38 38 0 0 1-60 44" fill="none" stroke="#111" stroke-width="7" stroke-linecap="round"/>'
           '<text x="60" y="71" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="30" font-weight="700" fill="#111">T<tspan fill="#c8102e">F</tspan>T</text></svg>')
TFT_LOGO = 'data:image/svg+xml;base64,' + base64.b64encode(TFT_SVG.encode()).decode()

COMMON = [  # longest first
    ('STATE BANK OF INDIA', 'THE FUTURE TECH'), ('State Bank of India', 'THE FUTURE TECH'),
    ('State Bank Bhavan, Madame Cama Road, Nariman Point, Mumbai 400021', 'B-14, Sector 63, Noida, Uttar Pradesh 201301'),
    ('AAACS4821D', 'BBACG5678K'), ('https://www.sbi.co.in', 'https://www.thefuturetech.in'), ('www.sbi.co.in', 'www.thefuturetech.in'),
    ('@sbi.co.in', '@thefuturetech.in'), ('sbi.example', 'thefuturetech.example'), ('api.sbi.bank', 'api.thefuturetech.in'),
    ('["Entity Type","Public Limited"', '["Entity Type","Private Limited"'),
    ('"Banking & Financial Services"', '"Information Technology"'), ('"Scheduled Commercial Bank"', '"Digital Services"'),
    ('SBI Life', 'FT Play'), ('SBI LIFE', 'FT PLAY'), ('SBI General', 'FT Pay'), ('SBI Securities', 'FT Rewards'),
    ('SBIBNK', 'FUTTEC'), ('SBILIF', 'FTPLAY'), ('SBIGEN', 'FTPAYS'), ('SBISEC', 'FTRWDS'),
    ('logo:["SBI","BANK","#1166dd"]', 'logo:["TFT","TECH","#c8102e"]'), ('logo:["SBI","LIFE"', 'logo:["FT","PLAY"'),
    ('logo:["SBI","GEN"', 'logo:["FT","PAY"'), ('logo:["SBI","SEC"', 'logo:["FT","RWD"'),
    ('SBI-ENTERPRISE', 'FUTURETECH-ENTERPRISE'), ('sbi-daily', 'ft-daily'),
]
def digi(t):
    """Wisely Consent is DigiConsent everywhere people can see it (names, headers, folders, file names); wiselyxt.com hosts stay"""
    for x, y in [('WISELY CONSENT', 'DIGICONSENT'), ('Wisely Consent', 'DigiConsent'), ('WiselyConsent', 'DigiConsent'), ('Wisely Webhook', 'DigiConsent Webhook'),
                 ('wisely-consent', 'digiconsent'), ('x-wisely-signature', 'x-digiconsent-signature'), ('wisely-webhook', 'digiconsent-webhook'), ('/data/wisely', '/data/digiconsent')]:
        t = t.replace(x, y)
    return t
def ft(t):
    for a, b in COMMON: t = t.replace(a, b)
    t = re.sub(r'\bSBI_', 'FutureTech_', t)
    t = re.sub(r'\bsbi_', 'ft_', t)
    t = re.sub(r'\bSBIG_', 'FT_', t)
    t = re.sub(r'\bSBI([A-Z]{3})\b', r'FT\1', t)
    t = re.sub(r'\bSBI\b', 'Future Tech', t)
    return t

src = open(BASE if BASE else S + 'build/Agentic_flipcards_with_consent_migration.html', encoding='utf-8').read()
a = src.index('<script type="application/octet-stream" id="cmSrc">'); b = src.index('</script>', a)
af_head, af_tail = src[:a], src[b + 9:]

# embedded Consent Migration app
cm = gzip.decompress(base64.b64decode(src[a + len('<script type="application/octet-stream" id="cmSrc">'):b])).decode('utf-8') if BASE else open(S + 'build/cm_embed.html', encoding='utf-8').read()
if BASE:  # our latest app (Approvals, Integrations, Consent Acquisition), keeping the base file's GTM Partners page and Download menu
    sys.path.insert(0, S + 'build'); import port_base
    cm = port_base.port(open(S + 'build/cm_embed.html', encoding='utf-8').read(), cm)
if not SBI:
    cm = outside_data(cm, ft)
    assert not re.search(r'\bSBI\b', DATA.sub('', cm)), 'SBI left in CM'
cm = outside_data(cm, digi)
sys.path.insert(0, S + 'build'); import dlshim
if BASE and 'id="afdl"' not in cm: cm = dlshim.into_head(cm, dlshim.CM)
if BASE and '.fld:has(#aqLobPop)' not in cm:  # the LOB list must open above the consent file area
    assert cm.count('</head>') >= 1
    cm = cm.replace('</head>', '<style>#aqS1Card .fld:has(#aqLobPop){z-index:30}</style></head>', 1)
GK0 = "if(x==='genkey'){X.api.key=newKey();wizard(1);return}"
if BASE and GK0 in cm:  # Generate key shows its work on the button, then the credentials dialog opens
    cm = cm.replace(GK0, "if(x==='genkey'){if(b.disabled)return;b.disabled=true;b.classList.add('busy');b.innerHTML='<span class=\"x-spin\"></span>Generating key…';setTimeout(function(){X.api.key=newKey();wizard(1)},1400);return}")
b64 = base64.b64encode(gzip.compress(cm.encode('utf-8'), 9)).decode()

# onboarding app
af = af_head + '\u0000CM\u0000' + af_tail
if not SBI: af = outside_data(af, ft)
assert af.count('var UPN=null, UPSECS=5;') == 1
if not BASE: af = af.replace('var UPN=null, UPSECS=5;', 'var UPN=null, UPSECS=8;')  # Up next waits 8 seconds before it moves on
if not SBI: af = re.sub(r'HDFC_LOGO="data:[^"]+"', 'HDFC_LOGO="' + TFT_LOGO + '"', af, count=1)
if not BASE: af = af.replace('<title>Agentic flipcards specchanges · shortened animations</title>', '<title>'+('Agentic onboarding SBI score' if SBI else 'Agentic onboarding plus score')+'</title>', 1)
# prototype menu: the trust score states at the top of "KYC details", which is the first group and opens by default
o = '["KYC details",[["Profile approved by none"'
assert af.count(o) == 1
af = af.replace(o, '["KYC details",[["Trust score: on KYC approved","ts-score"],["Trust score: score and analysis","ts-panel"],["Profile approved by none"' if SBI else '["KYC details",[["Trust score: on KYC approved","ts-score"],["Trust score: score and analysis","ts-panel"],["Trust score: dispute, step 1 empty","ts-form"],["Trust score: dispute, step 1 filled in","ts-form-filled"],["Trust score: dispute, step 2 ready to submit","ts-form-review"],["Trust score: dispute submitted","ts-submitted"],["Trust score: dispute under review","ts-review"],["Trust score: dispute upheld, score revised","ts-resolved"],["Profile approved by none"', 1)
o = 'var ORDER=["Flow","Card animation","Agreements","Agent messages","AI processing","KYC details",'
assert af.count(o) == 1
af = af.replace(o, 'var ORDER=["KYC details","Flow","Card animation","Agreements","Agent messages","AI processing",', 1)
o = "XMENU.map(function(g){return '<details class=\"pmg\"><summary>'"
assert af.count(o) == 1, 'menu template'
af = af.replace(o, "XMENU.map(function(g){return '<details class=\"pmg\"'+(g[0]===\"KYC details\"?' open':'')+'><summary>'", 1)
# brands and lines of business that fit The Future Tech (a digital services company with a games app),
# instead of the bank, insurance and securities brands carried over from the SBI version
def swap(a, b):
    global af
    assert af.count(a) == 1, a[:60]
    af = af.replace(a, b, 1)
if not SBI:
    i = af.index('var BRANDS=['); j = af.index('];', i) + 2
    af = af[:i] + 'var BRANDS=[{name:"Future Tech",hdr:"FUTTEC",logo:["TFT","TECH","#c8102e"],lobs:["Digital Services","Offers & Rewards"]},{name:"FT Play",hdr:"FTPLAY",logo:["FT","PLAY","#0b4fb3"],lobs:["Online Games"]}];' + af[j:]
    i = af.index('var TLOB_META={'); j = af.index('};', i) + 2
    af = af[:i] + 'var TLOB_META={"Digital Services":["Future Tech",5],"Offers & Rewards":["Future Tech",4],"Online Games":["FT Play",3]};' + af[j:]
    i = af.index('var TLOBS=['); j = af.index(']];', i) + 3
    af = af[:i] + 'var TLOBS=[["Digital Services",38420],["Offers & Rewards",29870],["Online Games",20466]];' + af[j:]
    i = af.index('var TPLS=['); j = af.index(']];', i) + 3
    af = af[:i] + ('var TPLS=[["APP_REQ_DONE","Your Future Tech service request #48213 is complete. Open the app for details.","Digital Services","h"],'
      '["APP_LOGIN_ALERT","New sign-in to your Future Tech account from Chrome on Windows. Not you? Reset your password in the app.","Digital Services","m"],'
      '["SUB_RENEW_DUE","Your Future Tech Pro plan renews on the 5th. Manage it in the app.","Digital Services","m"],'
      '["RWD_2X_WKND","Earn 2X reward points on every recharge this weekend with Future Tech.","Offers & Rewards","h"],'
      '["RWD_REFER","Refer a friend and get Rs 100 in your Future Tech wallet when they sign up.","Offers & Rewards","m"],'
      '["PLAY_QUIZ_SAT","The FT Play weekend quiz starts Saturday at 7 PM. Join from the app.","Online Games","h"],'
      '["PLAY_STREAK","You are on a 5-day streak on FT Play. Play today to keep it going.","Online Games","m"]];') + af[j:]
    swap('var PM_LOB={', 'var PM_LOB={"Digital Services":["Core app and account messaging. Service updates and security alerts keep consent opt-in steady.",["Service request updates","Account and security alerts"]],'
      '"Offers & Rewards":["Wallet, recharge and referral offers. Reward-led messaging drives the most promotional opt-ins.",["Reward point offers","Referral bonuses"]],'
      '"Online Games":["Casual and quiz games in FT Play. Tournament and streak reminders bring players back.",["Tournament reminders","Streak and level-up nudges"]],"Gift Cards":["Digital gift cards bought in the app.",["Gift card offers","Balance reminders"]],')
    swap('such as Credit Cards or Home Loan. Consent is asked for per line of business, so a customer can say yes to loan offers and no to card offers.',
         'such as Digital Services or Online Games. Consent is asked for per line of business, so a customer can say yes to reward offers and no to game reminders.')
    swap('BRANDS[0].lobs.push("Gold Loan")', 'BRANDS[0].lobs.push("Gift Cards")')

score = open(S + 'build/score.html', encoding='utf-8').read().replace("TFT_LOGO", "HDFC_LOGO")
if BASE: score = score.replace('.test(o.line)?10:8;', '.test(o.line)?10:5;')  # the base file's own Up next timing, except on the KYC outcome
if not SBI:  # Future Tech: Airtel and BSNL approve, Jio and Vi reject
    af = af.replace('complete(0,"KYC details approved")', 'complete(0,"KYC details partly approved")')
    af = af.replace('<h3>KYC details approved</h3>', '<h3>KYC details partly approved</h3>')
    af = af.replace('<h3>KYC details approved</h3><p>7 fields filled · Approved by 4 out of 4 operators', '<h3>KYC details approved</h3><p>7 fields filled · Approved by 2 out of 4 operators')
    af = af.replace('Approved by 4 out of 4 telecom operators', 'Approved by Airtel and BSNL · rejected by Jio and Vi')
if SBI:
    def ssw(a, b):
        global score
        assert score.count(a) >= 1, a[:60]
        score = score.replace(a, b)
    a = score.index("var TS={"); b = score.index("\nvar D=null;", a)
    score = score[:a] + ("var TS={ent:'STATE BANK OF INDIA',pe:'1101400000000010001',dlt:'airtel.in',status:'Verified',base:100,"
        "analysis:'Verified scheduled commercial bank. No blacklisted links, brand impersonation, risky director or PAN links, or flagged business activity found across your DLT headers, templates and consent traffic.',reasons:[],"
        "pos:[{s:'Clean links',t:'Links in your templates are clean',d:'Every link in your DLT templates points to verified sbi.co.in and onlinesbi.sbi domains.',sig:'Link (CTA) check'},"
        "{s:'Brand verified',t:'Brand registered to you',d:'Your SBI and YONO headers are registered to your PE ID, with matching trademark records.',sig:'Brand check'},"
        "{s:'Directors clear',t:'No risky director links',d:'None of your directors is linked to a flagged or critical-risk enterprise.',sig:'Director network'},"
        "{s:'PAN unique',t:'PAN used only by you',d:'PAN AAACS4821D maps to one DLT entity: yours.',sig:'PAN cluster'},"
        "{s:'7 years clean',t:'Long, clean sending history',d:'On DLT since 2019, with no blacklisting and no upheld spam complaints.',sig:'Sending history'}]};") + score[b:]
    ssw("var VAR='ft';", "var VAR='sbi';")
    # the bank is already onboarded: no operator approval wording in the summaries
    assert af.count('"Approved by "+opsN()+" out of 4 telcos"') >= 1
    af = af.replace('"Approved by "+opsN()+" out of 4 telcos"', '"Pre-approved by all 4 telcos"')
    af = af.replace('Every telco has approved your KYC details. Nothing more to do here.', 'Your KYC details match operator records, so no new approval was needed.')
    af = af.replace('complete(0,"KYC details approved")', 'complete(0,"Your profile is pre-onboarded")')
    af = af.replace('<h3>KYC details approved</h3><p>7 fields filled · Approved by 4 out of 4 operators', '<h3>Your profile is pre-onboarded</h3><p>7 fields filled · Pre-approved by all 4 operators')
    af = af.replace('Approved by 4 out of 4 telecom operators', 'Pre-approved by all 4 telecom operators')
    af = af.replace('When you submit, your KYC details are sent to telecom operators for approval.', 'When you submit, we check your KYC details against your DLT registration.')
    # no dispute anywhere
    ssw("(D?'':'<button class=\"btn\" data-ts=\"dispute\">Dispute score</button>')", "''")
    ssw("(D?'':'<button class=\"btn\" data-ts=\"dispute\">Dispute this score</button>')", "''")
    ssw("</style>", ".tp-none{display:flex;gap:12px;align-items:center;padding:6px 0;font-size:13.5px;color:var(--s-muted)}.tp-none .i{width:34px;height:34px;padding:9px;box-sizing:border-box;border-radius:10px;background:#e5f6ee;color:#0f8a5f;flex:none}.tp-none b{display:block;font-size:14px;color:var(--s-ink)}.tp-q{border-left-color:#0f8a5f!important}</style>")
css = score[score.index('<style id="tsCss">'):score.index('</style>') + 8]
js = score[score.index('<script id="tsJs">') + len('<script id="tsJs">'):score.rindex('</script>')]
h = af.index('</head>'); af = af[:h] + css + af[h:]
if BASE:  # GTM partners step: service chips on the partners who asked to serve you
    g = open(S + 'build/gtm_services.html', encoding='utf-8').read()
    gcss = g[g.index('<style id="gsvCss">'):g.index('</style>') + 8]
    gjs = g[g.index('<script id="gsvJs">') + len('<script id="gsvJs">'):g.rindex('</script>')]
    assert af.count('function gtmPart(') == 1, 'gtmPart'
    h = af.index('</head>'); af = af[:h] + gcss + af[h:]
    js = js + '\n' + gjs
# the onboarding app's code lives in one closure: the score code goes inside it, so it can use say, F, XS and toast
e = af.index('</script>', af.index('function say(')); k = af.rindex('})()', 0, e)
af = af[:k] + '\n/* ===== enterprise trust score ===== */\n' + js + '\n' + af[k:]
if BASE:  # GTM partner cards: no "In business since" / "Headquarters" line (onboarding step and the View details page)
    o = 'facts=[["In business since",p.since],["Headquarters",p.hq]].filter(function(f){return f[1]});'
    assert af.count(o) == 2, 'gtm facts'
    af = af.replace(o, 'facts=[];')
if BASE:  # the base file hides the Prototype menu and trims it; show it, with the KYC and GTM states
    o = '<style id="noproto">.proto{display:none!important}</style>'
    assert af.count(o) == 1, 'noproto'
    af = af.replace(o, '', 1)
    o = 'if(t!=="Flow"&&t!=="Migration"&&t!=="GTM Partners")d.remove()'
    assert af.count(o) == 1, 'prune'
    af = af.replace(o, 'if(t!=="Flow"&&t!=="KYC details"&&t!=="GTM partners"&&t!=="Migration"&&t!=="GTM Partners")d.remove()', 1)
    # every sidebar screen opens (not Promo Template Mapping), and the Prototype menu has our latest states for them
    af = port_base.af_nav(af, open(S + 'build/Agentic_flipcards_with_consent_migration.html', encoding='utf-8').read())
af = outside_data(af, digi)
if BASE and 'id="afdl"' not in af: af = dlshim.into_head(af, dlshim.AF)
if BASE:  # Home, Analytics, Brands & LOBs, Promo Template Mapping, GTM Partners, User Management and Audit Trail: the enterprise console screens
    import dc_screens
    af = dc_screens.add(af, digi, None if SBI else ft)
af = af.replace('\u0000CM\u0000', '<script type="application/octet-stream" id="cmSrc">' + b64 + '</script>', 1)
left = [] if SBI else re.findall(r'.{30}\bSBI\b.{30}', DATA.sub('', af[:af.index('id="cmSrc"')] + af[af.index('</script>', af.index('id="cmSrc"')):]))
assert not left, left[:5]
open(OUT, 'w', encoding='utf-8').write(af)
if BASE:  # a copy without the Prototype menu, like the base file
    h = af.index('</head>')
    open(os.path.join(ROOT, ('SBI' if SBI else 'Future Tech') + ' without prototype.html'), 'w', encoding='utf-8').write(af[:h] + '<style id="noproto">.proto{display:none!important}</style>' + af[h:])
print(OUT, len(af))
