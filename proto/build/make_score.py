"""Builds agentic-onboarding-plus-score.html: a copy of the prototype where the enterprise is THE FUTURE TECH
(from Graph Intelligence) instead of SBI, with the enterprise trust score after KYC and a dispute form.
The original agentic-flipcards-consent-migration.html is not touched.

python3 build/make_score.py
"""
import os, re, gzip, base64, subprocess, sys
S = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'
OUT = os.path.join(os.path.dirname(S.rstrip('/')), 'agentic-onboarding-plus-score.html')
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
def ft(t):
    for a, b in COMMON: t = t.replace(a, b)
    t = re.sub(r'\bSBI_', 'FutureTech_', t)
    t = re.sub(r'\bsbi_', 'ft_', t)
    t = re.sub(r'\bSBIG_', 'FT_', t)
    t = re.sub(r'\bSBI([A-Z]{3})\b', r'FT\1', t)
    t = re.sub(r'\bSBI\b', 'Future Tech', t)
    return t

src = open(S + 'build/Agentic_flipcards_with_consent_migration.html', encoding='utf-8').read()
a = src.index('<script type="application/octet-stream" id="cmSrc">'); b = src.index('</script>', a)
af_head, af_tail = src[:a], src[b + 9:]

# embedded Consent Migration app
cm = open(S + 'build/cm_embed.html', encoding='utf-8').read()
cm = outside_data(cm, ft)
assert not re.search(r'\bSBI\b', DATA.sub('', cm)), 'SBI left in CM'
b64 = base64.b64encode(gzip.compress(cm.encode('utf-8'), 9)).decode()

# onboarding app
af = af_head + '\u0000CM\u0000' + af_tail
af = outside_data(af, ft)
assert af.count('var UPN=null, UPSECS=5;') == 1
af = af.replace('var UPN=null, UPSECS=5;', 'var UPN=null, UPSECS=8;')  # Up next waits 8 seconds before it moves on
af = re.sub(r'HDFC_LOGO="data:[^"]+"', 'HDFC_LOGO="' + TFT_LOGO + '"', af, count=1)
af = af.replace('<title>Agentic flipcards specchanges · shortened animations</title>', '<title>Agentic onboarding plus score</title>', 1)
# prototype menu: the trust score states at the top of "KYC details", which is the first group and opens by default
o = '["KYC details",[["Profile approved by none"'
assert af.count(o) == 1
af = af.replace(o, '["KYC details",[["Trust score: on KYC approved","ts-score"],["Trust score: score and analysis","ts-panel"],["Trust score: dispute, step 1 empty","ts-form"],["Trust score: dispute, step 1 filled in","ts-form-filled"],["Trust score: dispute, step 3 review","ts-form-review"],["Trust score: dispute submitted","ts-submitted"],["Trust score: dispute under review","ts-review"],["Trust score: dispute upheld, score revised","ts-resolved"],["Profile approved by none"', 1)
o = 'var ORDER=["Flow","Card animation","Agreements","Agent messages","AI processing","KYC details",'
assert af.count(o) == 1
af = af.replace(o, 'var ORDER=["KYC details","Flow","Card animation","Agreements","Agent messages","AI processing",', 1)
o = "XMENU.map(function(g){return '<details class=\"pmg\"><summary>'"
assert af.count(o) == 1, 'menu template'
af = af.replace(o, "XMENU.map(function(g){return '<details class=\"pmg\"'+(g[0]===\"KYC details\"?' open':'')+'><summary>'", 1)
score = open(S + 'build/score.html', encoding='utf-8').read().replace("TFT_LOGO", "HDFC_LOGO")
css = score[score.index('<style id="tsCss">'):score.index('</style>') + 8]
js = score[score.index('<script id="tsJs">') + len('<script id="tsJs">'):score.rindex('</script>')]
h = af.index('</head>'); af = af[:h] + css + af[h:]
# the onboarding app's code lives in one closure: the score code goes inside it, so it can use say, F, XS and toast
e = af.index('</script>', af.index('function say(')); k = af.rindex('})()', 0, e)
af = af[:k] + '\n/* ===== enterprise trust score ===== */\n' + js + '\n' + af[k:]
af = af.replace('\u0000CM\u0000', '<script type="application/octet-stream" id="cmSrc">' + b64 + '</script>', 1)
left = re.findall(r'.{30}\bSBI\b.{30}', DATA.sub('', af[:af.index('id="cmSrc"')] + af[af.index('</script>', af.index('id="cmSrc"')):]))
assert not left, left[:5]
open(OUT, 'w', encoding='utf-8').write(af)
print(OUT, len(af))
