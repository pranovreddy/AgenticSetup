"""Acquisition upload card: same design as the Migration upload card (#s1Card), plus the auto-fix switch."""
import re
def clone_css(css, src, dst):
    """copy every rule whose selector mentions src, with src replaced by dst (keeps @media wrappers)"""
    out=[]; i=0; n=len(css)
    def parse(block, wrap):
        j=0; m=len(block)
        while j<m:
            k=block.find('{',j)
            if k<0: break
            pre=block[j:k]
            # find matching brace
            d=1; e=k+1
            while e<m and d:
                if block[e]=='{': d+=1
                elif block[e]=='}': d-=1
                e+=1
            body=block[k+1:e-1]
            p=pre.strip()
            if p.startswith('@media') or p.startswith('@supports'):
                parse(body, p)
            elif not p.startswith('@') and src in p:
                p=re.sub(r'/\*.*?\*/','',p,flags=re.S).strip()
                sels=[x.strip() for x in p.split(',') if src in x]
                sel=','.join(re.sub(re.escape(src)+r'(?![\w-])',dst,x) for x in sels)
                rule=sel+'{'+body+'}'
                out.append(wrap+'{'+rule+'}' if wrap else rule)
            j=e
    parse(css,'')
    return '\n'.join(out)
def patch(cm):
    css=''.join(re.findall(r'<style[^>]*>(.*?)</style>',cm,re.S))
    add=clone_css(css,'#s1Card','#aqS1Card')
    add+='\n#vAcqWiz .s1-grid{max-width:none;margin-left:0;margin-right:0}\n#vAcqWiz{max-width:none!important}\n#vAcqWiz>.wz-top{display:none}\n#aqS1Card .fld:has(#aqLobPop){z-index:30}\n'
    i=cm.rindex('</style>',0,cm.index('<body')); cm=cm[:i]+'\n/* acquisition upload card = migration upload card */\n'+add+cm[i:]
    o='<div class="card s1-card fadeup vaulted-v2" id="aqS1Card">'
    assert cm.count(o)==1; cm=cm.replace(o,'<div class="card s1-card fadeup vaulted-v2 sx-a" id="aqS1Card">')
    # checklist: id so it can turn green when ready, like Migration
    a=cm.index('id="aqCk3s"'); k=cm.rindex('<div class="checklist-card fadeup"',0,a)
    cm=cm[:k]+'<div class="checklist-card fadeup" id="aqChecklistCard"'+cm[k+len('<div class="checklist-card fadeup"'):]
    # CSV card: same title and Download template button as Migration
    a=cm.index('id="aqCk3s"')
    t='<div class="sec-lbl">CSV Format</div>'; k=cm.index(t,a); cm=cm[:k]+'<div class="sec-lbl">CSV format &amp; template</div>'+cm[k+len(t):]
    t='<span>Channel Preference</span><code>SMS / Voice</code></div>'; k=cm.index(t,a)+len(t)
    cm=cm[:k]+'\n              <button class="btn btn-sec spec-dl" id="aqTplBtn" type="button"><svg viewBox="0 0 24 24" fill="none" stroke-width="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>Download template</button>'+cm[k:]
    o=";[$('tplBtn'),$('tplBtn2'),$('dashEmptyCsvDl')].forEach(b=>b?.addEventListener('click',downloadTemplate));"
    assert cm.count(o)==1; cm=cm.replace(o,";[$('tplBtn'),$('tplBtn2'),$('dashEmptyCsvDl'),$('aqTplBtn')].forEach(b=>b?.addEventListener('click',downloadTemplate));")
    o="function renderAqUpload(){"
    assert cm.count(o)==1; cm=cm.replace(o,"function renderAqUpload(){setTimeout(()=>$('aqChecklistCard')?.classList.toggle('complete',!!(S.aqLob&&S.aqFile&&S.aqUndertaking)),0);",1)
    # same shield icon in the encrypted bar as Migration
    a=cm.index('id="aqS1Card"'); k=cm.index('<svg class="ss-lock"',a); e=cm.index('</svg>',k)+6
    m=cm.index('<svg class="ss-lock"',cm.index('id="secureStrip"')); me=cm.index('</svg>',m)+6
    cm=cm[:k]+cm[m:me]+cm[e:]
    return cm
