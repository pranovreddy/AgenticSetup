import gzip, base64, sys
import os; S=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'
cm=open(S+'src/cm.html',encoding='utf-8').read()
import sys; sys.path.insert(0,S+'build'); import patch_cm; cm=patch_cm.patch(cm)
import acq_upload; cm=acq_upload.patch(cm)
br=open(S+'build/bridge.html',encoding='utf-8').read()
assert br.count("  post('ready');\n")==1
br=br.replace("  post('ready');\n",'')
br+=open(S+'build/dlgen.html',encoding='utf-8').read()+open(S+'build/acq2.html',encoding='utf-8').read()+open(S+'build/ops.html',encoding='utf-8').read()+"<script>/* every page script has run: tell the setup app */try{parent.postMessage({afcm:'ready'},'*')}catch(e){}</script>"
import sys as _s; _s.path.insert(0,S+'build'); import sidebar as _sb
_a=cm.index('<aside class="sidebar">'); _b=cm.index('</aside>',_a); cm=cm[:_a]+_sb.fix_nav(cm[_a:_b])+cm[_b:]
i=cm.rfind('</body>'); cm=cm[:i]+br+cm[i:]
cm=cm.replace('migrate them into WiselyConsent','migrate them into DigiConsent')

# light theme only: device dark mode never restyles the pages, their inputs, buttons or checkboxes
import re as _re
LIGHT='<style id="lightOnly">:root,html{color-scheme:light!important}input,select,textarea,button{color-scheme:light}</style>'
def light_only(t):
    t=_re.sub(r'@media\s*\(prefers-color-scheme:\s*dark\)','@media not all',t)
    i=t.find('</head>')
    return t[:i]+LIGHT+t[i:] if i>=0 else t
cm=light_only(cm)
import dlshim as _dl; cm=_dl.into_head(cm,_dl.CM)
# Wisely Consent is DigiConsent wherever people can see it (names, headers, folders, file names); wiselyxt.com hosts stay
for _x,_y in [('WISELY CONSENT','DIGICONSENT'),('Wisely Consent','DigiConsent'),('WiselyConsent','DigiConsent'),('Wisely Webhook','DigiConsent Webhook'),
              ('wisely-consent','digiconsent'),('x-wisely-signature','x-digiconsent-signature'),('wisely-webhook','digiconsent-webhook'),('/data/wisely','/data/digiconsent')]:
    cm=cm.replace(_x,_y)
open(S+'build/cm_embed.html','w',encoding='utf-8').write(cm)
b64=base64.b64encode(gzip.compress(cm.encode('utf-8'),9)).decode()
af=open(S+'src/af.html',encoding='utf-8').read()
import json as _j
for _o,_n in _j.load(open(S+'build/sbi_lines.json',encoding='utf-8')):  # enterprise data: SBI (from the onboarding file)
    assert af.count(_o)==1,_o[:80]
    af=af.replace(_o,_n)
for _o,_n in _j.load(open(S+'build/upnext_lines.json',encoding='utf-8')):  # up-next bar: pause / play (from the onboarding file)
    assert af.count(_o)==1,_o[:80]
    af=af.replace(_o,_n)
for _o,_n in _j.load(open(S+'build/port_lines.json',encoding='utf-8')):  # templates total 107, Anjali Desai, ready screen, agreements, animation note (from the onboarding file)
    assert af.count(_o)==1,_o[:80]
    af=af.replace(_o,_n)
af=af.replace('Karix','VMIPL')
af=af.replace('WISELY CONSENT','DIGICONSENT').replace('Wisely Consent','DigiConsent')  # product name in the Terms of Use and Privacy Notice
# team selection lock must not re-enable footer buttons that are gated (checkboxes)
_o='if(b.dataset.a==="accdoc") return; b.disabled=!!lock})}'
assert af.count(_o)==1
af=af.replace(_o,'if(b.dataset.a==="accdoc") return; if(lock){if(!b.disabled){b.disabled=true; b.dataset.sl="1"}} else if(b.dataset.sl){b.disabled=false; delete b.dataset.sl}})}')
# templates card: drop the "71 need review" note
_o="+(un?'<p class=\"chg\" style=\"margin-top:6px\">71 need review. Check them first, or send them as they are. The '+un+' with no line of business do not hold up migration.</p>':'');"
assert af.count(_o)==1, af.count(_o)
af=af.replace(_o,";")  # GTM partner renamed
assert af.count("'<div class=\"xamb\">100 templates and '")==1
af=af.replace("'<div class=\"xamb\">100 templates and '","'<div class=\"xamb\">'+TPLN+' templates and '")
af=af.replace('</head>','<style>.btn[data-a="accdoc"]:disabled{background:#e3e8f3!important;color:#8b96ad!important;border-color:#d5ddec!important;opacity:.7!important;box-shadow:none!important;filter:none!important;cursor:not-allowed}.btn[data-a="accdoc"]:disabled svg{opacity:.6}</style>\n</head>',1)
def rep(old,new,count=1):
    global af
    n=af.count(old)
    assert n==count,(old[:80],n)
    af=af.replace(old,new)

css='''@media (max-width:820px){.app{grid-template-columns:1fr}.nav{display:none}.csv-c{grid-template-columns:1fr}}
/* Consent Migration: after New Upload, the full migration page (upload wizard, loaders, file list) runs in the main area */
.cmf{position:absolute;top:0;bottom:0;left:248px;width:calc(100% - 248px);height:100%;border:0;background:#f6f8fc;z-index:1;
  opacity:0;visibility:hidden;transition:opacity .45s ease,left .45s cubic-bezier(.2,.8,.2,1),width .45s cubic-bezier(.2,.8,.2,1),visibility 0s linear .45s}
.app.cmon .cmf{opacity:1;visibility:visible;transition:opacity .45s ease,left .45s cubic-bezier(.2,.8,.2,1),width .45s cubic-bezier(.2,.8,.2,1),visibility 0s}
.app.cmon .main{visibility:hidden}
.app.cmfull .cmf{left:0;width:100%;z-index:30}
body.cmfull .proto,body.cmfull #closes{opacity:0;pointer-events:none}
/* a pop-up inside the migration frame: dim the setup app's sidebar with the same backdrop */
.cmdim{position:absolute;inset:0;z-index:40;background:rgba(11,26,51,.42);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);opacity:0;pointer-events:none;transition:opacity .2s}
.app.cmdimon .cmdim{opacity:1;pointer-events:auto}
.app.cmdimon .cmf{z-index:41}
body.cmdimon .proto,body.cmdimon #closes{opacity:0;pointer-events:none}
@media (max-width:820px){.cmf{left:0;width:100%}}'''
rep('@media (max-width:820px){.app{grid-template-columns:1fr}.nav{display:none}.csv-c{grid-template-columns:1fr}}',css)

js='''var CMW=null, CMQ=false, CMURL=null;
/* the Consent Migration page ships inside this file (gzip + base64) and opens in a frame over the main area */
function cmPrep(){var a=$("app"); if(a.querySelector(".cmf")) return;
  var f=document.createElement("iframe"); f.className="cmf"; f.title="Consent Migration"; a.appendChild(f); CMW=null;
  var go=function(t){if(f.isConnected) f.srcdoc=t};
  if(CMURL){go(CMURL); return}
  try{var bin=atob(document.getElementById("cmSrc").textContent.trim()), u8=new Uint8Array(bin.length); for(var k=0;k<bin.length;k++) u8[k]=bin.charCodeAt(k);
    new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream("gzip"))).text().then(function(t){CMURL=t; go(t)});
  }catch(e){console.error(e)}}
function cmUpload(){var a=$("app"); cmPrep(); CMQ=true; if(CMW) cmGo()}
function cmGo(){CMQ=false; var a=$("app"), f=a.querySelector(".cmf"); if(!f||!f.contentWindow.cmStartUpload) return; a.classList.add("cmon"); f.contentWindow.cmStartUpload()}
window.addEventListener("message",function(e){var d=e.data&&e.data.afcm, a=$("app"), f=a&&a.querySelector(".cmf"); if(!d||!f||e.source!==f.contentWindow) return;
  if(d==="ready"){CMW=f.contentWindow; if(CMQ) cmGo()}
  else if(d==="full"){a.classList.add("cmfull"); document.body.classList.add("cmfull")}
  else if(d==="fit"){a.classList.remove("cmfull"); document.body.classList.remove("cmfull")}
  else if(d==="dim"||d==="undim"){var dm=a.querySelector(".cmdim"); if(!dm){dm=document.createElement("div"); dm.className="cmdim"; a.appendChild(dm)} a.classList.toggle("cmdimon",d==="dim"); document.body.classList.toggle("cmdimon",d==="dim")}
  else if(d==="empty"){a.classList.remove("cmon","cmfull"); document.body.classList.remove("cmfull"); sbActive("navMigration")}
  else if(typeof d==="string"&&d.indexOf("nav:")===0){sbActive(d.slice(4))}
});
function openApp(tour){document.body.classList.add("appon"); var a=$("app"); a.innerHTML=appHTML(); a.classList.add("on"); a.setAttribute("aria-hidden","false"); F.mode="app"; a.classList.remove("cmon","cmfull"); document.body.classList.remove("cmfull"); CMQ=false; cmPrep();'''
rep('function openApp(tour){document.body.classList.add("appon"); var a=$("app"); a.innerHTML=appHTML(); a.classList.add("on"); a.setAttribute("aria-hidden","false"); F.mode="app";',js)
rep('function closeApp(){document.body.classList.remove("appon"); $("app").classList.remove("on","touring");',
    'function closeApp(){document.body.classList.remove("appon","cmfull","cmdimon"); $("app").classList.remove("on","touring","cmon","cmfull","cmdimon"); var cf=$("app").querySelector(".cmf"); if(cf) cf.remove(); CMW=null; CMQ=false;')
rep('else if(a==="upload"){tourEnd(); toast("New Upload: choose a CSV file to start an assisted migration")}',
    'else if(a==="upload"){tourEnd(); cmUpload()}')
i=af.rfind('</body>')
af=af[:i]+'<script type="application/octet-stream" id="cmSrc">'+b64+'</script>\n'+af[i:]
import sys; sys.path.insert(0,S+'build'); import sidebar, json
sbh,sbc=sidebar.sidebar_parts()
a0=af.index("return '<aside class=\"nav\">"); a1=af.index("</aside>'+",a0)+len("</aside>'+")
af=af[:a0]+"return SIDEBAR+"+af[a1:]
rep('function appHTML(){','var SIDEBAR='+json.dumps(sbh).replace('</','<\\/')+';\nfunction appHTML(){')
rep('.pg{padding:30px 32px 40px;max-width:1080px;','.pg{padding:30px 32px 40px;max-width:none;')
rep('display:grid;grid-template-columns:248px 1fr;','display:grid;grid-template-columns:240px 1fr;')
af=af.replace('left:248px;width:calc(100% - 248px)','left:240px;width:calc(100% - 240px)')
rep('/* Consent Migration: after New Upload','/* sidebar: the same as the Consent Migration page */\n'+sbc+'\n/* Consent Migration: after New Upload')
rep('<style id="hybrid-css">','<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Geist:wght@400..700&display=swap" rel="stylesheet">\n<style id="hybrid-css">')
rep('window.addEventListener("message",function(e){var d=e.data&&e.data.afcm,','''document.addEventListener("click",function(e){var sb=e.target.closest&&e.target.closest(".app .sidebar"); if(!sb) return; var a=e.target.closest("a,button"); if(!a) return; e.preventDefault();
  if(a.getAttribute("data-sb")==="navIntegrationsToggle"){a.parentNode.classList.toggle("open"); return}
  var k=a.getAttribute("data-sb");
  if(k==="navMigration"){sbActive(k); var ap=$("app"), f=ap.querySelector(".cmf"); if(ap.classList.contains("cmon")&&f&&f.contentWindow.cmShowDash) f.contentWindow.cmShowDash(); return}
  var RT={navAcquisition:"v:acq",navIntOverview:"v:intov",navIntApi:"v:intapi",navIntWebhook:"v:intwh",navIntSftp:"v:intsftp",navApprovals:"v:appr"}; /* GTM Partners and Promo Template Mapping are not clickable: only Migration, Approvals, Integrations and Consent Acquisition open */
  if(RT[k]){sbActive(k); cmJump(RT[k])}
});
function sbActive(k){var sb=document.querySelector(".app .sidebar"); if(!sb) return; sb.querySelectorAll(".nav-item.active,.nav-sub-item.active").forEach(function(x){x.classList.remove("active"); x.removeAttribute("aria-current")}); var t=sb.querySelector('[data-sb="'+k+'"]'); if(!t) return; t.classList.add("active"); t.setAttribute("aria-current","page"); var g=t.closest(".nav-group"); if(g){g.classList.add("open"); g.querySelector(".nav-parent").classList.add("active")}}
window.addEventListener("message",function(e){var d=e.data&&e.data.afcm,''')

# ---- templates: 88,756 total, 0 unsuggested ----
_ci=af.index('id="cmSrc"'); _A,_B=af[:_ci],af[_ci:]
def R(o,n,c=1):
    global _A
    k=_A.count(o); assert k==c,(o,k); _A=_A.replace(o,n)
R('var TPLN=107;','var TPLN=88756; function nf(n){return Number(n).toLocaleString("en-IN")}')
R('var TLOBS=[["Credit Cards",24],["Personal Loan",20],["Home Loan",15],["Term Insurance",13],["Health Insurance",13],["Motor Insurance",12],["Savings Plans",9]];',
  'var TLOBS=[["Credit Cards",20096],["Personal Loan",16746],["Home Loan",12560],["Term Insurance",10858],["Health Insurance",10912],["Motor Insurance",10048],["Savings Plans",7536]];')
R('Open the app to view.","","u"]','Open the app to view.","Savings Plans","m"]')
R('for(var k=0;k<TPLN;k++) if(UN','for(var k=0;k<100;k++) if(UN')
R('rv=Math.min(71,sg)','rv=Math.min(58894,sg)')
R('review=71,','review=58894,')
R('var mx=22, rows=TLOBS','var mx=Math.max.apply(null,TLOBS.map(function(l){return l[1]})), rows=TLOBS')
R("<em>Total scanned</em><b>'+tot+'</b>","<em>Total scanned</em><b>'+nf(tot)+'</b>")
R("<b>'+sg+'<sup>","<b>'+nf(sg)+'<sup>")
R("<b>'+hi+'</b> high conf.","<b>'+nf(hi)+'</b> high conf.")
R("<b>'+rv+'</b> need review","<b>'+nf(rv)+'</b> need review")
R("<b>'+un+'<sup>","<b>'+nf(un)+'<sup>")
R("<em>'+l[1]+'</em>","<em>'+nf(l[1])+'</em>")
R("<i>'+l[1]+'</i>","<i>'+nf(l[1])+'</i>")
R("' · '+l[1]+'","' · '+nf(l[1])+'")
_A=_A.replace("'+TPLN+'","'+nf(TPLN)+'").replace('"+TPLN+"','"+nf(TPLN)+"').replace('+TPLN]','+nf(TPLN)]')
_A=_A.replace('(TPLN-unmapped())+"','nf(TPLN-unmapped())+"').replace('String(TPLN-unmapped())','nf(TPLN-unmapped())').replace("'+(TPLN-u)+'","'+nf(TPLN-u)+'")
R('rh:"106 of 107 templates have a line of business",rs:"I read each message to find its line of business. For 1 of them I could not find a suitable match.",',
  'rh:"All 88,756 templates have a line of business",rs:"I read each message to find its line of business and found a match for every one.",')
R('need:"2 templates have no line of business yet. They do not hold up migration."','need:"Every template has a line of business. Review the suggestions before you confirm."')
R('templates:["106 out of 107 templates mapped"','templates:["88,756 out of 88,756 templates mapped"')
R('Suggested a line of business for 106 of 107 templates.','Suggested a line of business for all 88,756 templates.')
af=_A+_B
_o='STEPS[F.active].k==="brands")?1040:820,av)'
assert af.count(_o)==1
af=af.replace(_o,'STEPS[F.active].k==="brands")?1040:(F.mode==="review"&&!face&&STEPS[F.active].k==="templates"?900:820),av)')
af=af.replace('</head>','<style>#card .tst{grid-template-columns:118px 1fr 1.7fr 1fr}.tst-k{flex-wrap:wrap;row-gap:4px;column-gap:12px;white-space:normal}.tst-k span{white-space:nowrap}</style>\n</head>',1)

# ---- prototype menu: Migration group with its steps ----
rep('if(d==="ready"){CMW=f.contentWindow; if(CMQ) cmGo()}','if(d==="ready"){CMW=f.contentWindow; if(CMQ) cmGo(); else if(CMJ) cmRunJump()}')
rep('var CMW=null, CMQ=false, CMURL=null;','var CMW=null, CMQ=false, CMURL=null, CMJ=null;\nfunction cmJump(n){cmPrep(); CMJ=n; if(CMW) cmRunJump()}\nfunction cmRunJump(){var n=CMJ; CMJ=null; var a=$("app"), f=a.querySelector(".cmf"); if(!f||!f.contentWindow.cmJump) return; a.classList.add("cmon"); f.contentWindow.cmJump(n)}')
rep('else if(w==="app"){F.status=["done","done","done","done","done"]; final(); openApp(true)}','else if(w==="app"){F.status=["done","done","done","done","done"]; final(); openApp(true)}\n  else if(w.indexOf("mg-")===0){F.status=["done","done","done","done","done"]; final(); openApp(false); cmJump(w.slice(3))}')
MG=[("dash","Dashboard (uploads)"),("upload","1 · Upload: secure gate"),("upload-ready","1 · Upload: file ready"),("dv-processing","2 · Validation: processing"),("dv-result","2 · Validation: results with errors"),("dv-clean","2 · Validation: clean file"),("ac-processing","3 · Verification: processing"),("ac-result","3 · Verification: results"),("ac-allpass","3 · Verification: all passed"),("ac-proofonly","3 · Verification: needs proof only"),("ac-alloptout","3 · Verification: all opted out"),("ac-allfail","3 · Verification: all failed"),("contest","3 · Verification: contest tray"),("summary","4 · Upload Summary")]
import json as _j
mg_html=''.join('<button data-j="mg-%s">%s</button>'%(k,v) for k,v in MG)
AXG=[("Approvals",[("appr","Approvals hub"),("appr-files","Hub: LOB expanded with files"),("appr-pending","Hub: Pending filter"),("appr-selected","Hub: multi-select (bulk bar)"),("appr-failed","Hub: file failed to approve"),("appr-review","Invoice: single file"),("appr-review-gtm","Invoice: GTM split expanded"),("appr-review-multi","Invoice: multi file, multi LOB"),("appr-approved","Invoice: approved"),("appr-rejected","Invoice: rejected"),("appr-fetch-error","Invoice: error fetching"),("appr-approve","Approve: single confirmation"),("appr-approve-multi","Approve: multi confirmation"),("appr-partial","Approve: partial failure"),("appr-reject","Reject with reason"),("appr-empty","Empty state")]),
 ("Integrations",[("int-ov","Overview: nothing set up"),("int-ov-live","Overview: API live"),("api","API: generate key"),("api-wizard","API: setup wizard"),("api-live","API: key, usage and docs"),("api-ratelimit","API: request more rate limit"),("api-reset","API: reset key"),("api-security","API: security tab"),("wh","Webhook: none yet"),("wh-create","Webhook: create dialog"),("wh-live","Webhook: endpoints"),("sftp","SFTP: none yet"),("sftp-setup","SFTP: connection dialog"),("sftp-live","SFTP: connected"),("sftp-security","SFTP: security tab")]),
 ("Consent Acquisition",[("acq","Home: uploads list"),("acq-upload","Upload: choose file"),("acq-ready","Upload: file ready, auto-fix"),("acq-confirm","Upload: start processing?"),("acq-uploaded","Upload: uploaded, back home"),("acq-sftp","Home: SFTP tab"),("acq-api","Home: API tab"),("acq-filters","Home: filters"),("acq-tray","Appeal: select records (pop-up)"),("acq-appeal-details","Appeal: add details (side tray)"),("acq-history","Appeal history")]),
 ("GTM Partners",[("gtm","No partners linked"),("gtm-select","1 · Map GTM partners"),("gtm-alloc","2 · Set distribution"),("gtm-review","3 · Review & confirm"),("gtm-terms","3 · Rate Card Terms"),("gtm-active","Active partners"),("gtm-requests","Requests"),("gtm-ratecard","Requests: rate card"),("gtm-history","History")]),
 ("Promo Template Mapping",[("tpl","Hub: drag to map"),("tpl-ai","AI mapping: in progress"),("tpl-ai-results","AI mapping: results"),("tpl-review","AI mapping: review suggestions"),("tpl-bulk","Bulk upload"),("tpl-bulk-ready","Bulk upload: ready to send"),("tpl-history","Bulk upload history")])]
ax_html=''.join('<details class="pmg"><summary>%s<i>%d</i></summary>%s</details>'%(t,len(it),''.join('<button data-j="mg-%s">%s</button>'%(k,v) for k,v in it)) for t,it in AXG)
rep("""'</details><details class="pmg"><summary>Card animation</summary>'""","""'</details><details class="pmg"><summary>Migration<i>%d</i></summary>%s</details>%s<details class="pmg"><summary>Card animation</summary>'"""%(len(MG),mg_html,ax_html.replace("'","\\'")))
out=S+'build/Agentic_flipcards_with_consent_migration.html'
# Space toggles the animation pause only outside text fields (it was swallowing spaces typed in textareas)
_o='if(e.code==="Space"&&!/INPUT|SELECT|BUTTON/.test(document.activeElement.tagName))'
assert af.count(_o)==1
af=af.replace(_o,'if(e.code==="Space"&&!/INPUT|SELECT|BUTTON|TEXTAREA/.test(document.activeElement.tagName)&&!document.activeElement.isContentEditable)')
af=light_only(af)
af=_dl.into_head(af,_dl.AF)
open(out,'w',encoding='utf-8').write(af)
print(len(af))
