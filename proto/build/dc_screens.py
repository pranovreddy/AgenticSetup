"""Enterprise console screens (Home, Analytics, Brands & LOBs, Promo Template Mapping, GTM Partners, User Management,
Audit Trail) from base/enterprise_screens.html, opened in a frame over the main area from our own sidebar."""
import base64, gzip, os

HIDE = ('<style id="dcEmbed">#dc-app{grid-template-columns:minmax(0,1fr)!important;--sb:0px!important}'
        '#dc-app>.sb,#dc-app .mob{display:none!important}body{background:#f6f8fc}</style>'
        '<style id="dcMotion">@keyframes dcIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}'
        '#main.pg-in>*{animation:dcIn .32s cubic-bezier(.2,.7,.2,1) both}'
        '#main.pg-in>*:nth-child(2){animation-delay:.04s}#main.pg-in>*:nth-child(3){animation-delay:.08s}#main.pg-in>*:nth-child(4){animation-delay:.12s}'
        '#main.pg-in>*:nth-child(5){animation-delay:.16s}#main.pg-in>*:nth-child(n+6){animation-delay:.2s}'
        '.btn,.chip,.nb,.card,.lobi,.trow{transition:background-color .15s ease,border-color .15s ease,color .15s ease,box-shadow .15s ease}'
        '@media (prefers-reduced-motion:reduce){#main.pg-in>*{animation:none!important}}</style>'
        '<script>/* a new page rises in once; redraws inside the same page (filters, tabs, selections) stay still */'
        'window.__pgIn=function(){var m=document.getElementById("main");if(!m)return;m.classList.remove("pg-in");void m.offsetWidth;m.classList.add("pg-in");clearTimeout(window.__pgT);window.__pgT=setTimeout(function(){m.classList.remove("pg-in")},800)};'
        'addEventListener("hashchange",function(){window.__pgIn()});</script>'
        '<script>/* buttons that lead outside the console open that screen in the setup app */'
        'addEventListener("click",function(e){var b=e.target.closest&&e.target.closest("[data-go=migration]");if(!b)return;'
        'e.preventDefault();e.stopImmediatePropagation();try{parent.__dcOut&&parent.__dcOut("Migration")}catch(x){}},true)</script>')

JS = r'''<style id="dcCss">.app .main .pg{padding-top:24px!important}.app .main .pg>h2{font-size:30px!important;font-weight:600!important;letter-spacing:-.025em!important;line-height:1.15!important;margin-top:0!important}.app .main .pg>h2+*{font-size:13px!important;line-height:1.45!important;color:#5c6781!important;margin-top:4px!important}.dcf{position:absolute;top:0;bottom:0;height:100%;border:0;background:#f6f8fc;z-index:3;display:block;opacity:0;visibility:hidden;transition:opacity .24s ease,visibility 0s linear .24s}.app.dcon .dcf{opacity:1;visibility:visible;transition:opacity .24s ease,visibility 0s}
.app .cmf{transition:opacity .24s ease,left .45s cubic-bezier(.2,.8,.2,1),width .45s cubic-bezier(.2,.8,.2,1),visibility 0s linear .24s!important}.app.cmon .cmf{transition:opacity .24s ease,left .45s cubic-bezier(.2,.8,.2,1),width .45s cubic-bezier(.2,.8,.2,1),visibility 0s!important}
.app .sidebar .nav-item,.app .sidebar .nav-sub-item{transition:background-color .15s ease,color .15s ease}
@keyframes pgIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}.app.pgin .main .pg>*{animation:pgIn .32s cubic-bezier(.2,.7,.2,1) both}.app.pgin .main .pg>*:nth-child(2){animation-delay:.04s}.app.pgin .main .pg>*:nth-child(3){animation-delay:.08s}.app.pgin .main .pg>*:nth-child(n+4){animation-delay:.12s}
@media (prefers-reduced-motion:reduce){.dcf,.app .cmf{transition:none!important}.app.pgin .main .pg>*{animation:none!important}}</style>
<script id="dcJs">(function(){
  /* our sidebar label -> the console screen (its own hash route) */
  var DC={"Home":"home","Analytics":"analytics","Brands & LOBs":"brands","Promo Template Mapping":"promo","GTM Partners":"gtm","User Management":"users","Audit Trail":"audit"};
  var SRC=null;
  function frame(){var a=document.getElementById("app");if(!a)return null;var f=a.querySelector(".dcf");if(f)return f;
    f=document.createElement("iframe");f.className="dcf";f.title="Enterprise console";a.appendChild(f);
    try{var bin=atob(document.getElementById("dcSrc").textContent.trim()),u8=new Uint8Array(bin.length);for(var k=0;k<bin.length;k++)u8[k]=bin.charCodeAt(k);
      new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream("gzip"))).text().then(function(t){SRC=t;f.srcdoc=t;f.addEventListener("load",function(){if(f._h)go(f._h)},{once:true})})}catch(e){console.error(e)}
    return f}
  function place(f){var sb=document.querySelector(".app .sidebar"),x=sb?Math.round(sb.getBoundingClientRect().right):240;f.style.left=x+"px";f.style.width="calc(100% - "+x+"px)"}
  function go(h){var f=frame();if(!f)return;f._h=h;place(f);try{if(SRC&&f.contentWindow&&f.contentWindow.location){var w=f.contentWindow;if(w.location.hash==="#"+h){w.__pgIn&&w.__pgIn()}else w.location.hash=h}}catch(e){}}
  function mark(el){var sb=el.closest(".sidebar");sb.querySelectorAll(".nav-item.active,.nav-sub-item.active").forEach(function(x){x.classList.remove("active");x.removeAttribute("aria-current")});
    sb.querySelectorAll(".nav-parent.active").forEach(function(x){x.classList.remove("active")});el.classList.add("active");el.setAttribute("aria-current","page")}
  window.addEventListener("click",function(e){var el=e.target.closest&&e.target.closest(".app .sidebar a.nav-item,.app .sidebar .nav-sub-item,.app .sidebar button.nav-item");if(!el)return;
    var t=(el.textContent||"").replace(/\s+/g," ").trim(),h=DC[t],a=document.getElementById("app");
    if(!h){if(el.getAttribute("data-sb")!=="navIntegrationsToggle"){var was=a.classList.contains("dcon");a.classList.remove("dcon");
      if(was&&t==="Migration"&&!a.classList.contains("cmon")){a.classList.remove("pgin");void a.offsetWidth;a.classList.add("pgin");setTimeout(function(){a.classList.remove("pgin")},700)}}return}
    e.preventDefault();e.stopImmediatePropagation();mark(el);a.classList.add("dcon");go(h)},true);
  window.__dcOut=function(label){var el=[].slice.call(document.querySelectorAll(".app .sidebar a.nav-item")).filter(function(x){return (x.textContent||"").replace(/\s+/g," ").trim()===label})[0];if(el)el.click()};
  var ML=null;function mlText(){if(!ML){var bin=atob(document.getElementById("mlSrc").textContent.trim()),u8=new Uint8Array(bin.length);for(var k=0;k<bin.length;k++)u8[k]=bin.charCodeAt(k);
    ML=new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream("gzip"))).text()}return ML}
  /* Matching: about 10 s of mapping, then "Templates matched"; the suggestions open just after */
  window.__mlLoad=function(f,done){mlText().then(function(t){if(!f.isConnected)return;f.srcdoc=t;f.addEventListener("load",function(){setTimeout(done,11800)},{once:true})}).catch(function(){setTimeout(done,600)})};
  window.addEventListener("resize",function(){var f=document.querySelector(".app .dcf");if(f)place(f)});
})();</script>'''

import re

def no_review(t):
    """Brands & LOBs: no under-review state (no submitted-update rows, no under-review brand or LOB, no Under Review chip or legend row)"""
    n0 = len(t)
    t = re.sub(r",upd:'[^']*'", '', t)
    t = re.sub(r"\n \{n:'asd',[^\n]*\},", '', t)
    t = t.replace("'underreview','2617", "'approved','2617")
    o = "['underreview','Under Review',ca.underreview],"; assert t.count(o) == 1, 'chip'
    t = t.replace(o, '')
    o = "const K=['approved','underreview','rejected','deactivated','blacklisted'];"; assert t.count(o) == 1, 'legend'
    t = t.replace(o, "const K=['approved','rejected','deactivated','blacklisted'];")
    assert "upd:'" not in t and "n:'asd'" not in t and "'underreview','2617" not in t
    return t

# the console's QA-tenant companies become the enterprise's own brands and lines of business (the SBI group)
ENT = [  # old brand, new brand, {old LOB: new LOB}
    ('National Telecom', 'SBI', {'Telecom and Communication Services': 'Credit Cards', 'TRAI': 'Personal Loan', 'Home Broadband': 'Education Loan'}),
    ('Tanla', 'SBI Life', {'Karix': 'Savings Plans', 'Value First': 'Term Insurance', 'Wisely Consent': 'Health Insurance'}),
    ('AIRCEL', 'SBI General', {'4G': 'Motor Insurance', '5G': 'Travel Insurance', 'Broadband': 'Home Insurance', 'Roaming': 'Fire Insurance'}),
    ('Aritel', 'SBI Securities', {'2G': 'Demat Accounts', '5G': 'Mutual Funds'}),
    ('Axis Bank', 'SBI Card', {'Debig Card': 'Credit Cards'}),
    ('BSNL India', 'YONO SBI', {'2G': 'Savings Account', '3G': 'Fixed Deposit', '4G': 'Recurring Deposit'}),
    ('BSNL', 'SBI Mutual Fund', {'Mobile': 'Equity Funds', 'FTTH': 'Debt Funds', 'Landline': 'SIP', 'Enterprise': 'ELSS'}),
    ('HDFC Netbanking', 'SBI Pension Funds', {'FD Online': 'NPS'}),
    ('PNB Ltd.', 'SBI Caps', {'Loans': 'Advisory', 'Deposits': 'Bonds'}),
    ('Union Bank', 'SBI Payments', {}),
    ('VI Ltd', 'SBI Global Factors', {'5G': 'Factoring'}),
    ('Western Union', 'SBI DFHI', {'Debit Card': 'Treasury Bills', 'Credit Card': 'Govt Securities', 'Personal Loan': 'Call Money'}),
]

USERS_ENT = [  # old email, name, email, department, designation
    ('sameerqaent@yopmail.com', 'Sameer Kulkarni', 'sameer.kulkarni@sbi.co.in', 'Legal & Compliance', 'Chief Manager'),
    ('pavan_ntc_fa@yopmail.com', 'Pavan Reddy', 'pavan.reddy@sbi.co.in', 'Finance Operations', 'Finance Admin'),
    ('pranov.dammannagari@tanla.com', 'Priya Nair', 'priya.nair@sbi.co.in', 'Marketing', ''),
    ('aarav_pd@yopmail.com', 'Aarav Jain', 'aarav.jain@sbi.co.in', 'Operations', 'Product Lead'),
    ('arif_ntc@yopmail.com', 'Arif Chauhan', 'arif.chauhan@sbi.co.in', 'Technology / IT', 'Engineering Manager'),
    ('ntc_vi5@yopmail.com', 'Neha Sharma', 'neha.sharma@sbi.co.in', 'Operations', 'Deputy Manager'),
    ('ntc_vi4@yopmail.com', 'Rahul Verma', 'rahul.verma@sbi.co.in', 'Marketing', 'Campaign Manager'),
    ('ntc_vi3@yopmail.com', 'Anudeep', 'anudeep@sbi.co.in', 'Operations', 'Senior Manager'),
    ('ntc_vi2@yopmail.com', 'Kavya Iyer', 'kavya.iyer@sbi.co.in', 'Technology / IT', 'Platform Admin'),
    ('ntc_vapt@yopmail.com', 'Sreehari Menon', 'sreehari.menon@sbi.co.in', 'Technology / IT', 'Security Lead'),
    ('ntc_vi@yopmail.com', 'STATE BANK OF INDIA ENT', 'consent.admin@sbi.co.in', '', ''),
]

def enterprise(t):
    lines = t.split('\n')
    for i, l in enumerate(lines):  # each brand row: its own LOB names
        for ob, nb, lm in ENT:
            if l.startswith(" {n:'" + ob + "',"):
                for ol, nl in lm.items(): l = l.replace("L_('" + ol + "',", "L_('" + nl + "',")
                lines[i] = l.replace("{n:'" + ob + "',", "{n:'" + nb + "',", 1)
    t = '\n'.join(lines)
    for ob, nb, lm in ENT:  # brand|LOB keys, then the brand name wherever it is quoted
        for ol, nl in lm.items(): t = t.replace("'" + ob + '|' + ol + "'", "'" + nb + '|' + nl + "'")
        t = t.replace("'" + ob + "'", "'" + nb + "'")
        t = re.sub(r'([{,])' + re.escape(ob) + r":'#", lambda m: m.group(1) + "'" + nb + "':'#", t)
    t = t.replace("'NATIONAL TELECOM COMPANY ENT'", "'STATE BANK OF INDIA ENT'").replace("org:'NATIONAL TELECOM COMPANY'", "org:'STATE BANK OF INDIA'")
    # User Management: the enterprise's people, on its own email domain (Future Tech: @thefuturetech.in); the signed-in user is Anudeep
    for old, name, email, dept, des in USERS_ENT:
        o = re.search(r"\['[^']*','" + re.escape(old) + r"','[^']*','[^']*'", t); assert o, old
        t = t.replace(o.group(0), "['" + name + "','" + email + "','" + dept + "','" + des + "'", 1)
    t = t.replace("'NTC VI 3'", "'Anudeep'").replace('ntc_vi3@yopmail.com', 'anudeep@sbi.co.in')
    assert 'yopmail' not in t and 'tanla.com' not in t, re.findall(r'.{30}(?:yopmail|tanla\.com).{10}', t)[:3]
    for ob, nb, lm in ENT:
        assert not re.search(r"'" + re.escape(ob) + r"[|']", t), ob
    return t

def matching(t):
    """Promo Template Mapping > AI suggestions: the Matching animation (Agent Loaders v35) instead of the video, then the suggestions"""
    o = '<div class="aivid"><video id="aivid" src="${AIVID}" autoplay muted playsinline preload="auto" aria-label="AI reading templates and lines of business, then suggesting mappings"></video>'
    assert t.count(o) == 1, 'aivid'
    t = t.replace(o, '<div class="aivid aimatch"><iframe id="aimatch" title="Matching your templates" tabindex="-1"></iframe>')
    o = "const v=$('#aivid');if(v){"
    assert t.count(o) == 1, 'aivid hook'
    t = t.replace(o, "const mf=$('#aimatch');if(mf){const done=()=>{if(!S.pm.ai.loaded&&route()==='promo-ai'){S.pm.ai.loaded=1;render()}};"
                     "try{parent.__mlLoad(mf,done)}catch(e){setTimeout(done,600)}clearTimeout(window.__aiT);window.__aiT=setTimeout(done,16000)}" + o)
    t = t.replace('</head>', '<style>.aivid.aimatch{aspect-ratio:auto;height:min(660px,calc(100vh - 120px));max-width:1120px;margin-top:8px}.aivid.aimatch iframe{width:100%;height:100%;border:0;display:block;background:transparent}'
                  '.aivid.aimatch .skip{display:none}</style></head>', 1)
    return t

def loader_src():
    d = os.path.dirname(os.path.abspath(__file__))
    t = open(os.path.join(d, '..', 'base', 'agent_loaders_v35.html'), encoding='utf-8').read()
    o = '\nboot();\n</script>'
    assert t.count(o) == 1, 'loader boot'
    t = t.replace(o, "\ndocument.documentElement.classList.add('embed');document.documentElement.setAttribute('data-theme','light');\nboot();\ngo('match',0,true);\n</script>", 1)
    o = "if (location.hash !== h) history.replaceState(null, '', `${location.search}${h}`);"
    assert t.count(o) == 1, 'replaceState'
    t = t.replace(o, 'try { ' + o + ' } catch (e) {}')  # a frame cannot rewrite its address
    t = t.replace('</head>', '<style>html.embed,html.embed body{background:transparent!important}</style></head>', 1)
    return t

def add(af, digi=lambda t: t, ft=None):
    d = os.path.dirname(os.path.abspath(__file__))
    t = open(os.path.join(d, '..', 'base', 'enterprise_screens.html'), encoding='utf-8').read()
    t = digi(t)
    t = no_review(t)
    t = enterprise(t)
    if ft:  # Future Tech: its own names, outside the embedded video and map data
        parts = re.split(r'(<script>window.__AIVID=[^\n]*|<script type="application/json" id="india">[^\n]*)', t)
        t = ''.join(x if i % 2 else ft(x) for i, x in enumerate(parts))
  # the signed-in user is Anudeep, as in our sidebar
    t = matching(t)
    import cm_std
    t = cm_std.screens(t)
    t = t.replace('</head>', HIDE + '</head>', 1)
    b = base64.b64encode(gzip.compress(t.encode('utf-8'), 9)).decode()
    k = af.rindex('</body>')
    lb = base64.b64encode(gzip.compress(loader_src().encode('utf-8'), 9)).decode()
    return af[:k] + '<script type="application/octet-stream" id="dcSrc">' + b + '</script><script type="application/octet-stream" id="mlSrc">' + lb + '</script>' + JS + af[k:]
