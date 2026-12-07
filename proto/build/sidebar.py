import re, json
import os; S=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'

APPR_IC='<svg class="nav-ic" viewBox="0 0 24 24" fill="none" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11"/></svg>'
def fix_nav(h):
    """Operate: Migration, Approvals, Integrations (Overview, API, Webhook, SFTP), Consent Acquisition, GTM Partners. No Connectors."""
    a=h.index('<a class="nav-item" href="#" id="navAcquisition">'); b=h.index('</a>',a)+4
    acq=h[a:b].replace('> Acquisition</a>','> Consent Acquisition</a>'); h=h[:a]+h[b:]
    g0=h.index('<div class="nav-group" id="navIntegrationsGroup">')
    s0=h.index('<div class="nav-sub" id="navIntegrationsSub">',g0); s1=h.index('</div>',s0)
    sub='<div class="nav-sub" id="navIntegrationsSub">'+''.join('<a href="#" class="nav-sub-item" id="%s">%s</a>'%x for x in (('navIntOverview','Overview'),('navIntApi','API'),('navIntWebhook','Webhook'),('navIntSftp','SFTP')))
    h=h[:s0]+sub+h[s1:]
    g1=h.index('</div>',h.index('</div>',s0)+6)+6   # end of nav-group
    h=h[:g1]+acq+h[g1:]
    m=h.index('id="navMigration"'); me=h.index('</a>',m)+4
    h=h[:me]+'<a class="nav-item" href="#" id="navApprovals">'+APPR_IC+' Approvals</a>'+h[me:]
    import re
    h=re.sub(r'<a class="nav-item" href="#">(<img[^>]*>) Promo Template Mapping</a>',r'<a class="nav-item" href="#" id="navTemplateMapping">\1 Promo Template Mapping</a>',h,1)
    h=re.sub(r'<a class="nav-item" href="#">(<img[^>]*>) GTM Partners</a>',r'<a class="nav-item" href="#" id="navGtm">\1 GTM Partners</a>',h,1)
    for k in ('navTemplateMapping','navGtm','navApprovals','navIntOverview','navIntWebhook'): assert h.count('id="%s"'%k)==1,k
    assert 'navIntConn' not in h
    return h
def sidebar_parts():
    cm=open(S+'src/cm.html',encoding='utf-8').read()
    a=cm.index('<aside class="sidebar">'); b=cm.index('</aside>',cm.index('class="sidebar-user"'))+len('</aside>')
    html=fix_nav(cm[a:b])
    for lab,sec,close in (('Workspace',0,''),('Operate',1,'</div>'),('Admin',3,'</div>')):
        old='<div class="nav-section-label">%s</div>'%lab
        assert html.count(old)==1
        html=html.replace(old,close+'<div class="nsec" data-sec="%d">'%sec+old)
    html=html.replace('</nav>','</div></nav>',1)
    html=re.sub(r'\s+id="(nav[A-Za-z]+|ps[A-Za-z]+)"',lambda m:' data-sb="%s"'%m.group(1),html)
    html=re.sub(r'>\s+<','><',html)
    lines=cm.split('\n')
    css=[]
    for rng in ((40,61),(72,77),(874,887)):
        css+=lines[rng[0]:rng[1]]
    out=[]
    for ln in css:
        ln=ln.strip()
        if not ln or ln.startswith('@') or '{' not in ln: continue
        sel,body=ln.split('{',1)
        sels=[]
        for s in sel.split(','):
            s=s.strip()
            sels.append('.app .sidebar' if s=='.sidebar' else '.app .sidebar '+s)
        out.append(','.join(sels)+'{'+body)
    r0=cm.index(':root{\n  --navy'); root=cm[r0+6:cm.index('}',r0)]
    pre=('.app .sidebar{'+root+'}\n.app .sidebar *,.app .sidebar *::before,.app .sidebar *::after{box-sizing:border-box;margin:0;padding:0}\n'
         '.app .sidebar{font-family:"Geist",Inter,-apple-system,BlinkMacSystemFont,sans-serif;-webkit-font-smoothing:antialiased;color:var(--ink)}\n')
    post=('\n.app .sidebar{position:relative;height:100%;width:auto;min-height:0;overflow:hidden}'
          '\n.app .sidebar .nsec{padding:0;border-radius:10px;position:relative;transition:box-shadow .4s,background .4s}'
          '\n.app .sidebar .nav-item{cursor:pointer;font-family:inherit}'
          '\n.app .sidebar .nav-group.open .nav-parent .nav-chev{transform:rotate(90deg)}'
          '\n.app .sidebar .ps-card{cursor:pointer}')
    return html, pre+'\n'.join(out)+post
