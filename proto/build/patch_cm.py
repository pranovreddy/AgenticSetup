import re, json
import os; S=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'
def body_span(src,name):
    m=re.search(r'\bfunction\s+'+re.escape(name)+r'\s*\(',src)
    k=m.start(); b=src.index('{',k); d=0
    for p in range(b,len(src)):
        if src[p]=='{': d+=1
        elif src[p]=='}':
            d-=1
            if d==0: return k,p+1
def patch(cm):
    va=open(S+'src/va.html',encoding='utf-8').read()
    # 1. Data Blind loader
    p='window.DATA_BLIND_LOADER_HTML='; i=va.index(p)+len(p); newdbl,_=json.JSONDecoder().raw_decode(va[i:])
    p='const SECURE_LOADER_3D='; i=cm.index(p)+len(p); _,end=json.JSONDecoder().raw_decode(cm[i:])
    enc=json.dumps(newdbl).replace('</','<\\/')
    cm=cm[:i]+enc+cm[i+end:]
    # 2. engine functions
    ei=va.index('window.ConsentGraphEngine=(function(){'); ej=va.index('window.CONSENT_STAGE_HTML='); eng=va[ei:ej]
    for n in ['startProcCore','acUser','setAcSide','drawFlow','acmDraw']:
        a,b=body_span(eng,n); c,d=body_span(cm,n); cm=cm[:c]+eng[a:b]+cm[d:]
    a,b=body_span(eng,'acSpread'); c,_=body_span(cm,'acUser')
    cm=cm[:c]+eng[a:b]+'\n'+cm[c:]
    # 2b. upload card: design A (Quiet seal) only, no design switcher
    sw='<div class="sx-sw" id="sxSw" title="Drag to move. Double-click the label to put it back."><span>⠿ Design</span><button type="button" data-v="a" class="on">A · Quiet seal</button><button type="button" data-v="b">B · Vault</button><button type="button" data-v="c">Current</button></div>'
    assert cm.count(sw)==1; cm=cm.replace(sw,'')
    old="if(!c||!sw)return;let cur='a';try{cur=localStorage.getItem('sxDesign')||'a'}catch(e){}"
    assert cm.count(old)==1; cm=cm.replace(old,"if(!c)return;c.classList.add('sx-a');c.classList.remove('sx-b');return;let cur='a';")
    # 2c. button loading states last 2 seconds
    assert cm.count('const ACTION_LOADER_MS=5000;')==1; cm=cm.replace('const ACTION_LOADER_MS=5000;','const ACTION_LOADER_MS=2000;')
    # 2d. Consent Verification CTA: Send for Approval, with an arrow
    arrow='<svg viewBox="0 0 24 24" fill="none" stroke-width="2"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'
    old="const finCta='Approve for Migration';\n  const finIcon='<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke-width=\"2\"><path d=\"M20 6L9 17l-5-5\"/></svg>';"
    assert cm.count(old)==1, 'fincta'
    cm=cm.replace(old,"const finCta='Send for Approval';\n  const finIcon='"+arrow.replace("'","\\'")+"';")
    m=re.search(r'id="acProceed">Approve for Migration(<svg.*?</svg>)</button>',cm); assert m
    cm=cm[:m.start()]+'id="acProceed">Send for Approval'+arrow+'</button>'+cm[m.end():]
    assert cm.count("'Approve for Migration':'Approving batch…',")==1
    cm=cm.replace("'Approve for Migration':'Approving batch…',","'Approve for Migration':'Approving batch…',\n    'Send for Approval':'Sending for approval…',")
    assert "    acProceed:'Approving batch…'," in cm
    cm=cm.replace("    acProceed:'Approving batch…',","    acProceed:'Sending for approval…',")
    # 3. stage styles from the animations file
    css=open(S+'build/stage_overrides.css',encoding='utf-8').read()
    i=cm.rfind('</body>')
    cm=cm[:i]+'<style id="animUpdate">\n/* stage styles updated to the Migration Animations (Vue) version */\n'+css+'\n</style>\n'+cm[i:]
    import patch_s4
    cm=patch_s4.patch(cm)
    return cm
