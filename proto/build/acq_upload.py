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
    # CSV card: the Acquisition format from Figma (Consent-OS 19520:41414): title, Download Template on top, 12 mandatory fields
    a=cm.index('id="aqCk3s"'); k=cm.index('<div class="sec-lbl">CSV format &amp; template</div>',a)
    e=cm.index('id="aqTplBtn"',k); e=cm.index('</button>',e)+len('</button>')
    F=[('Number','phone number','Customer mobile number, 10 digits, without country code.'),
       ('Event_time','timestamp','When the consent was collected, as an ISO 8601 date and time.'),
       ('Brand','brand name','The brand the consent is given to, as set up in Brands &amp; LOBs.'),
       ('Line_of_business','business line','The line of business under that brand.'),
       ('Channel','SMS/Voice','The channel the customer agreed to: SMS, Voice or both.'),
       ('Validity_duration','max 1 year','How long the consent stays valid. At most 1 year.'),
       ('Storage_locations','storage path','Where the consent record is stored.'),
       ('Language','language code','The language the consent was taken in, as an ISO code such as EN or HI.'),
       ('Purpose','collection reason','Why the consent was collected.'),
       ('Privacy_notice','URL','Link to the privacy notice shown to the customer.'),
       ('Pii_type','data category','The category of personal data covered.'),
       ('Pii_controllers','data fiduciary','The data fiduciary that controls this data.')]
    rows=''.join('\n              <div class="spec-row"><span class="sw"></span><span>%s</span><i>*</i><code>%s</code><b class="aqfi" tabindex="0" data-tip="%s" aria-label="%s">i</b></div>'%(n,h,t,t) for n,h,t in F)
    card=('<div class="sec-lbl">CSV format</div>\n              <button class="btn btn-sec spec-dl" id="aqTplBtn" type="button"><svg viewBox="0 0 24 24" fill="none" stroke-width="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>Download Template</button>'
          '\n              <div class="spec-cat"><span class="spec-cat-lbl mand">Mandatory</span><span class="spec-cat-rule"></span><span class="spec-cat-n">%d</span></div>'%len(F)+rows)
    cm=cm[:k]+card+cm[e:]
    css=('\n/* acquisition CSV format (Figma 19520:41414) */\n#vAcqWiz .aside-card .spec-dl{width:100%;margin:12px 0 14px;height:40px;font-size:13.5px;border-radius:10px}'
         '\n#vAcqWiz .aside-card .spec-row{padding:9px 0;font-size:12.5px}#vAcqWiz .aside-card .spec-row span{font-weight:600}'
         '\n.aqfi{position:relative;flex:none;width:11px;height:11px;border-radius:50%;background:#9aa3b5;color:#fff;font:700 7.5px/11px Inter,sans-serif;font-style:normal;text-align:center;cursor:help;margin-left:2px}'
         '\n.aqfi:hover::after,.aqfi:focus::after{content:attr(data-tip);position:absolute;right:-6px;top:22px;z-index:20;width:220px;padding:8px 10px;border-radius:8px;background:#0f1b3d;color:#fff;font:500 11.5px/1.45 Inter,sans-serif;text-align:left;box-shadow:0 10px 24px -10px rgba(4,20,100,.5)}')
    i=cm.rindex('</style>',0,cm.index('<body')); cm=cm[:i]+css+'\n'+cm[i:]
    # its template is the acquisition one, not the migration one
    o=";[$('tplBtn'),$('tplBtn2'),$('dashEmptyCsvDl'),$('aqTplBtn')].forEach(b=>b?.addEventListener('click',downloadTemplate));"
    assert cm.count(o)==1
    cm=cm.replace(o,";[$('tplBtn'),$('tplBtn2'),$('dashEmptyCsvDl')].forEach(b=>b?.addEventListener('click',downloadTemplate));"
      "$('aqTplBtn')?.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();const h='"+','.join(n for n,_,_ in F)+"';"
      "const r='9876543210,2026-05-08T10:30:00+05:30,SBI,Credit Card,SMS,365,s3://sbi-consents/2026/05,EN,Marketing offers,https://www.sbi.co.in/privacy,Contact details,State Bank of India';"
      "const u=URL.createObjectURL(new Blob([h+'\\n'+r+'\\n'],{type:'text/csv'}));const x=document.createElement('a');x.href=u;x.download='acquisition_upload_template.csv';document.body.appendChild(x);x.click();x.remove();setTimeout(()=>URL.revokeObjectURL(u),1000);"
      "if(typeof toast==='function')toast({title:'Template downloaded',message:'acquisition_upload_template.csv',type:'success'})});",1)
    # same shield icon in the encrypted bar as Migration
    a=cm.index('id="aqS1Card"'); k=cm.index('<svg class="ss-lock"',a); e=cm.index('</svg>',k)+6
    m=cm.index('<svg class="ss-lock"',cm.index('id="secureStrip"')); me=cm.index('</svg>',m)+6
    cm=cm[:k]+cm[m:me]+cm[e:]
    return cm
