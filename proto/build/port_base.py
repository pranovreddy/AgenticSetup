"""Base versions (SBI / Future Tech built on Migration_plus_onboarding_1.html): use our latest Consent Migration app
(Approvals, Integrations, Consent Acquisition), and keep what only the base file's app has:
the GTM Partners page (live-portal look, partners from onboarding) and the split Download menu on the upload summary."""
import re

def _lines(t): return t.split('\n')

def _between(t, a, b):
    i = t.index(a); j = t.index(b, i); return i, j

def _css_drop(css, bad):
    """drop selectors that name the base file's own Approvals / Integrations overview, keep the rest"""
    out = []
    for m in re.finditer(r'([^{}]+)\{([^{}]*)\}|(\s+)', css):
        if m.group(3) is not None: out.append(m.group(3)); continue
        sel = [s for s in m.group(1).split(',') if not any(x in s for x in bad)]
        if sel: out.append(','.join(sel) + '{' + m.group(2) + '}')
    return ''.join(out)

def port(main, base):
    m = main
    # 1. GTM Partners page: the base file's version (it reads the partners chosen in onboarding)
    G0, A0 = '/* =================== GTM PARTNERS =================== */', '/* =================== APPROVALS =================== */'
    bi, bj = _between(base, G0, A0); mi, mj = _between(m, G0, '/* =================== APPROVALS')
    m = m[:mi] + base[bi:bj] + m[mj:]
    o = "  var facts=[['In business since',p.since],['Headquarters',p.hq]].filter(function(f){return f[1]});"; assert m.count(o) == 1, 'facts'
    m = m.replace(o, '  var facts=[];')  # no "In business since" / city on the partner cards, as in onboarding
    o = "var AVC=['#1e3a8a','#0f766e','#7c3aed','#b45309','#be123c'];"; assert m.count(o) == 1, 'AVC'
    m = m.replace(o, "var AVC=['#2563eb','#0ea5e9','#dc2626','#7c3aed','#0f766e'];")
    o = "  case 'gtab':G.tab=b.dataset.t;R.gtm();break;\n"; assert m.count(o) == 1, 'gtab'
    m = m.replace(o, o + "  case 'gph':G.ph=b.dataset.t;R.gtm();break;\n")
    # its styles: the live-portal header and shared bits, and the GTM Partners section (not Approvals / Integrations overview)
    s0 = base.index('/* ===== Live-portal look for Approvals'); s1 = base.index('/* ---------- Approvals ---------- */', s0)
    g0 = base.index('/* ---------- GTM Partners ---------- */', s1); g1 = base.index('/* ---------- Integrations overview ---------- */', g0)
    css = _css_drop(base[s0:s1] + base[g0:g1], ('#xAppr', '#xIntOv'))
    # 2. upload summary: Download split button with the "more" menu
    bl = _lines(base)
    split = [l for l in bl if '<div class="s4-split">' in l]; assert len(split) == 1, 'split'
    ml = _lines(m)
    k = [i for i, l in enumerate(ml) if 'id="dlReport"' in l]; assert len(k) == 1, 'dlReport'
    ml[k[0]] = split[0]
    md = [l for l in bl if l.startswith('const MD_NAMES=')]; k = [i for i, l in enumerate(ml) if l.startswith('const MD_NAMES=')]
    assert len(md) == 1 and len(k) == 1, 'MD_NAMES'; ml[k[0]] = md[0]
    m = '\n'.join(ml)
    i = base.index("(function(){\n  const more=$('dlMore');"); j = base.index('})();', i) + 5
    more = base[i:j]
    c0 = base.index('<style id="liveui">') + len('<style id="liveui">'); c1 = base.index('body:has(#xAcqHist', c0)
    css = base[c0:c1] + '\n' + css
    o = '<script id="opsjs">'; assert m.count(o) == 1, 'opsjs'
    m = m.replace(o, '<style id="baseui">' + css + '</style>\n' + o, 1)
    o = "<script>/* every page script has run: tell the setup app */"; assert m.count(o) == 1, 'ready'
    m = m.replace(o, '<script>' + more + '</script>\n' + o, 1)
    # partner cards: the same card as the onboarding GTM partners step
    import os
    d = os.path.dirname(os.path.abspath(__file__))
    i = m.index('function gqCard(x,kind,i){'); j = m.index('R.gtm=function(){', i)
    m = m[:i] + open(os.path.join(d, 'gtm_cards_cm.js'), encoding='utf-8').read() + m[j:]
    o = '<style id="baseui">'; m = m.replace(o, '<style id="gtmcards">' + open(os.path.join(d, 'gtm_cards_cm.css'), encoding='utf-8').read() + '</style>\n' + o, 1)
    m = m.replace("<section class=\"gq-sec\"><div class=\"gq-g\">", "<section class=\"gq-sec\"><div class=\"gq-g\">")
    import cm_std
    m = cm_std.apply(m)  # one page-title standard; no breadcrumb on sidebar pages
    return m

def af_nav(af, main_af):
    """sidebar: Migration, Approvals, Integrations, Consent Acquisition and GTM Partners open their screens; the Prototype
    menu lists their states, with our latest Approvals / Integrations / Consent Acquisition entries"""
    i = af.index('<script id="navlockjs">'); j = af.index('</script>', i) + 9
    lock = af[i:j]
    pr = re.search(r'function prune\(\)\{.*?\}\s*prune\(\);', lock, re.S).group(0)
    pr = pr.replace('t!=="Migration"&&', 't!=="Migration"&&t!=="Approvals"&&t!=="Integrations"&&t!=="Consent Acquisition"&&t!=="Promo Template Mapping"&&')
    af = af[:i] + '<script id="navlockjs">(function(){' + pr + '})();</script>' + af[j:]
    o = '.app .sidebar .nav-group .nav-sub{display:none!important}\n'; assert af.count(o) == 1, 'navsub'
    af = af.replace(o, '', 1)  # the Integrations group opens to Overview, API, Webhook and SFTP
    o = 'navApprovals:"v:appr",navGtm:"v:gtm",navTemplateMapping:"v:tpl"};'; assert af.count(o) == 1, 'RT'
    af = af.replace(o, o, 1)  # every screen, Promo Template Mapping included
    a, b = '<details class="pmg"><summary>Approvals<i>', '<details class="pmg"><summary>GTM Partners<i>'
    mi, mj = _between(main_af, a, b); bi, bj = _between(af, a, b)
    return af[:bi] + main_af[mi:mj] + af[bj:]
