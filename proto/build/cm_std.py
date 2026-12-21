"""One page-title standard across the setup app and the console screens (the console's .ph): title 30px/600, letter-spacing
-0.025em, line-height 1.15; subtitle 13px muted, 4px below; page padding 24px 32px. Sidebar (first-level) pages show no
breadcrumb; inner pages reached from a CTA keep it."""

CSS = '''<style id="stdTitles">
main.main h1{font-size:30px!important;font-weight:600!important;letter-spacing:-.025em!important;line-height:1.15!important}
.x-head .x-sub,.hero-copy>p,.content.x2>h1+p,.content.x2>h1+.x-sub,.std-head .x-sub{font-size:13px!important;line-height:1.45!important;color:#5c6781!important;margin-top:4px!important}
body.lvl1 .topbar{display:none!important}
main.main>.content.x2{margin-left:0!important;margin-right:0!important;padding-left:clamp(16px,2.6vw,32px)!important;padding-right:clamp(16px,2.6vw,32px)!important}
#vDash{padding-left:clamp(16px,2.6vw,32px)!important;padding-right:clamp(16px,2.6vw,32px)!important}
body.lvl1 main.main>.content.x2,body.lvl1 #vDash{padding-top:24px!important}
.std-head{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;margin:0 0 18px}
.std-head h1{margin:0}
.std-sub{margin:4px 0 22px!important}
#xIntOv>h1{margin-bottom:0!important}
@keyframes xFadeUp{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
.x-enter{animation-duration:.32s!important;animation-timing-function:cubic-bezier(.2,.7,.2,1)!important}
body.settled .x-enter{animation:none!important}
@media (prefers-reduced-motion:reduce){.x-enter{animation:none!important}}
</style>'''

JS = r'''<script id="stdTitlesJs">(function(){
  /* first-level pages: the section name alone (Integrations pages: section + page), so no breadcrumb */
  function lvl(){var c=document.getElementById("topCrumbs");if(!c||typeof S==="undefined")return;
    var n=c.querySelectorAll("span,a,b").length||1,v=S.view||"";
    var one=n<=1||(/^int/.test(v)&&n<=2);document.body.classList.toggle("lvl1",one)}
  /* API and SFTP had no page title */
  var HEAD={xIntApi:["API","Issue API keys and set security controls for real-time consent calls."],xIntSftp:["SFTP","Send consent files in batches over a secure file transfer."]};
  var SUB={xIntOv:"Connect DigiConsent to your systems over API, webhook and SFTP."};
  function heads(){for(var id in HEAD){var el=document.getElementById(id);if(!el||el.querySelector(".std-head"))continue;
    var d=document.createElement("div");d.className="std-head";d.innerHTML="<div><h1>"+HEAD[id][0]+"</h1><div class=\"x-sub\">"+HEAD[id][1]+"</div></div>";el.insertBefore(d,el.firstChild)}}
  function subs(){for(var id in SUB){var el=document.getElementById(id),h=el&&el.querySelector(":scope>h1");if(!h||(h.nextElementSibling&&h.nextElementSibling.classList.contains("std-sub")))continue;
    var p=document.createElement("p");p.className="x-sub std-sub";p.textContent=SUB[id];h.insertAdjacentElement("afterend",p)}}
  function tick(){lvl();heads();subs()}
  var mo=new MutationObserver(function(){clearTimeout(tick.t);tick.t=setTimeout(tick,0)});
  function start(){var m=document.querySelector("main.main");if(m)mo.observe(m,{childList:true,subtree:true,characterData:true});var c=document.getElementById("topCrumbs");if(c)mo.observe(c,{childList:true,subtree:true,characterData:true});tick()}
  /* a new page rises in once; redraws inside the same page (filters, tabs, selections) stay still */
  var key="",st;function unsettle(){document.body.classList.remove("settled");clearTimeout(st);st=setTimeout(function(){document.body.classList.add("settled")},700)}
  if(typeof show==="function"){var _s=show;show=function(v){if(v!==S.view)unsettle();return _s.apply(this,arguments)}}
  if(typeof renderCrumbs==="function"){var _rc=renderCrumbs;renderCrumbs=function(){var r=_rc.apply(this,arguments),c=document.getElementById("topCrumbs"),k=c?c.textContent:"";if(k!==key){key=k;unsettle()}return r}}
  if(typeof window.cmJump==="function"){var _j=window.cmJump;window.cmJump=function(){unsettle();return _j.apply(this,arguments)}}
  if(typeof window.cmShowDash==="function"){var _d=window.cmShowDash;window.cmShowDash=function(){unsettle();return _d.apply(this,arguments)}}
  setTimeout(function(){document.body.classList.add("settled")},900);
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();
})();</script>'''

def apply(cm):
    cm = cm.replace('</head>', CSS + '</head>', 1)
    k = cm.rindex('</body>')
    return cm[:k] + JS + cm[k:]

def screens(t):
    """console: Analytics and Promo Template Mapping get a subtitle like the other pages"""
    o = '<h1>Analytics</h1></div>'
    assert t.count(o) == 3, 'analytics h1'
    t = t.replace(o, '<div><h1>Analytics</h1><p>Subscribers, consents and assets across your brands and lines of business.</p></div></div>')
    o = '<h1>Promo Template Mapping</h1><div class="tmb">'
    assert t.count(o) == 1, 'promo h1'
    t = t.replace(o, '<div><h1>Promo Template Mapping</h1><p>Map each promotional template to the line of business it promotes.</p></div><div class="tmb">')
    # Add brand / Add LOB form: no "Adding new Brand/LOB requires you to upload proof" line under the name
    o = 'This name will be visible to users.<br>Adding new Brand/LOB requires you to upload proof</div>'
    assert t.count(o) == 1, 'proof hint'
    t = t.replace(o, 'This name will be visible to users.</div>')
    # Analytics: the State metrics panel is wider, and its total stays on one line (it wrapped "4.74 / L")
    t = t.replace('</head>', '<style>@media (min-width:821px){.mbody{grid-template-columns:minmax(0,1fr) 384px!important}}.sm .tot{white-space:nowrap;flex:none}</style></head>', 1)
    return t
