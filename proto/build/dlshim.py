"""Downloads that work in a published claude.ai artifact.

Frame code there cannot download directly: files go through claude.use("downloads").save().
The outer page (AF) owns the capability; the Consent Migration app runs in a same-origin srcdoc
frame and hands its files to the outer page. Opened locally (no window.claude), downloads work as before.
"""
COMMON = r'''
  var OK=/\.(gif|png|jpe?g|webp|mp4|webm|txt|json|md|docx|pptx|csv|html|svg|pdf|xlsx|zip|ics)$/i;
  function fixName(n){n=String(n||'download').trim()||'download';return OK.test(n)?n:n+'.txt'} /* e.g. a .pem key file is offered as .pem.txt */
  /* keep each blob behind its object URL, and revoke late, so a download read after the click still finds it */
  var BL={},cu=URL.createObjectURL,ru=URL.revokeObjectURL;
  URL.createObjectURL=function(b){var u=cu.call(URL,b);try{if(b instanceof Blob)BL[u]=b}catch(e){}return u};
  URL.revokeObjectURL=function(u){setTimeout(function(){delete BL[u];ru.call(URL,u)},60000)};
  function blobOf(href){if(BL[href])return Promise.resolve(BL[href]);return fetch(href).then(function(r){return r.blob()})}
  function take(a){var n=a.getAttribute('download');if(n==null)return false;var h=a.href||'';if(!/^(blob:|data:)/.test(h))return false;if(!SAVE())return false;
    var name=fixName(n||(a.download)||'download');blobOf(h).then(function(b){SAVE()(name,b)});return true}
  var oc=HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click=function(){if(take(this))return;return oc.call(this)};
  document.addEventListener('click',function(e){var a=e.target&&e.target.closest&&e.target.closest('a[download]');if(a&&!e.defaultPrevented&&take(a))e.preventDefault()},true);
'''
AF = r'''<script id="afdl">(function(){
  var P=null;function cap(){if(!P)P=(window.claude&&window.claude.use)?window.claude.use("downloads").catch(function(){return null}):Promise.resolve(null);return P}
  function note(t){try{if(typeof toast==="function")toast(t)}catch(e){}}
  function save(name,blob){cap().then(function(d){if(!d){note("Downloads aren't available here. Open the page in a browser to save files.");return}
    Promise.resolve(blob&&blob.arrayBuffer?blob.arrayBuffer():blob).then(function(buf){return d.save({filename:name,data:new Blob([buf])})}).catch(function(e){var c=e&&e.code;if(c==="declined")return;note(c==="rejected_extension"?"This file type can't be saved here.":c==="rate_limited"?"A save is already waiting. Try again in a moment.":"Couldn't save "+name+".")})})}
  window.__afSave=(window.claude&&window.claude.use)?save:null;
  function SAVE(){return window.__afSave}
''' + COMMON + r'''})();</script>'''
CM = r'''<script id="afdl">(function(){
  function SAVE(){try{return window.parent!==window&&window.parent.__afSave||null}catch(e){return null}}
''' + COMMON + r'''})();</script>'''

def into_head(html, snippet):
    assert 'id="afdl"' not in html
    i = html.index('<head>') + len('<head>') if '<head>' in html else html.index('<head ') 
    if not html[i-1] == '>': i = html.index('>', i) + 1
    return html[:i] + snippet + html[i:]
