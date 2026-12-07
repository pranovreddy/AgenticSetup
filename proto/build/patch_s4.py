import re
DL='<svg viewBox="0 0 24 24" fill="none" stroke-width="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>'
ICO={
 't4UpDl':'<i class="s4-ico s4-ico-up" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke-width="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12"/></svg></i>',
 't4FinDl':'<i class="s4-ico s4-ico-fin" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M22 2L11 13" fill="none" stroke-width="2"/><path d="M22 2l-7 20-4-9-9-4 20-7z" class="f"/></svg></i>',
 't4ErrDl':'<i class="s4-ico s4-ico-err" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M10.3 3.9L1.8 18a2 2 0 001.7 3h17a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z" class="f"/><path d="M12 9v4M12 17h.01" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/></svg></i>',
}
CSS='''
/* ---- Step 4: Submitted for Approval (Figma Consent-OS 10501:100087) ---- */
.s4-status-approved{border-color:#fde68a!important;background:linear-gradient(135deg,#fffbeb 0%,#fffdf5 55%,#fff 100%)!important}
.s4-status-approved .s4-status-icon{background:linear-gradient(135deg,#f59e0b,#fbbf24)!important;box-shadow:0 8px 20px -6px rgba(245,158,11,.45)!important}
.s4-status-approved .s4-status-icon svg{stroke-width:2.2}
.s4-status-approved #s4AiNote{display:none!important}
.s4-status-approved #t4CostMetric,.s4-status-approved #t4CostDiv{display:none!important}
#s4Snap{display:none!important}
#phaseQuota,#s1Limit,#dashEstStrip{display:none!important}
.spec-details>summary{pointer-events:none;cursor:default}.spec-details>summary svg{display:none}
/* Consent Verification: no info icons */
#acMetricPassedSub .ac-metric-info,#acMetricFailedSub .ac-metric-info,#acGoCostInfo{display:none!important}
.modal-acts{flex-wrap:nowrap}
.modal-acts .btn.is-loading{justify-content:center}
.s4-status-metrics .sw{display:none!important}
.s4-status-metrics .ac-metric{display:grid!important;grid-template-columns:auto 1fr;column-gap:14px;align-content:start}
.s4-status-metrics .ac-metric>*:not(.s4-ico){grid-column:2}
.s4-ico{grid-row:1/span 3;grid-column:1;width:42px;height:42px;border-radius:10px;display:grid;place-items:center}
.s4-ico svg{width:22px;height:22px}
.s4-ico-up{background:#eef2f7}.s4-ico-up svg{stroke:#475569}
.s4-ico-fin{background:#dcfce7}.s4-ico-fin svg{stroke:#16a34a}.s4-ico-fin .f{fill:#16a34a;stroke:none}
.s4-ico-err{background:#fef3c7}.s4-ico-err .f{fill:#f59e0b}
.s4-status-meta{gap:8px!important}
.s4-pill{display:inline-flex;align-items:center;gap:6px;height:22px;padding:0 10px;border-radius:999px;background:#fff1e6;color:#c2410c;font-size:11px;font-weight:600;white-space:nowrap}
.s4-pill i{width:5px;height:5px;border-radius:50%;background:#ea580c}
.s4-when{font-size:11px;color:var(--ink-4);font-weight:500}
.s4-status-cancelled .s4-pill{display:none}
#dlReport.s4-dd{height:40px;padding:0 14px 0 16px;border:1px solid var(--line);border-radius:10px;background:#fff;color:var(--ink-1);font-weight:600;box-shadow:0 1px 2px rgba(11,26,51,.05);gap:8px}
#dlReport.s4-dd svg{width:14px;height:14px;stroke:currentColor}
#dlReport.s4-dd .chev{width:10px;height:10px;margin-left:4px}

.s4-status-metrics .s4-metric-label{display:flex!important;justify-content:space-between;align-items:center;width:100%}
.s4-status-metrics .ac-metric{flex:1}
#s4BackBtn{min-width:127px;justify-content:center}
'''
def patch(cm):
    def rep(old,new,count=1):
        nonlocal cm
        assert old in cm,old[:60]
        cm=cm.replace(old,new,count)
    rep("4:['Summary','","4:['Upload Summary','")
    rep("'Approved\\nfor Migration',j.migrated","'Submitted\\nfor Approval',j.migrated")
    rep("approved for migration, ${fmt(errs+dups)} dropped","submitted for approval, ${fmt(errs+dups)} dropped")
    rep("completed:['Approved for Migration','tag-green']","completed:['Approval in Review','tag-amber']")
    rep("toast({title:'Batch approved',message:`Batch ${S.batchRef} approved · estimated amount ${fmtAmt(S.batchCost)} for ${fmt(wizardBatchBillable(m))} consents.`});",
        "toast({title:'Sent for approval',message:`Batch ${S.batchRef} · ${fmt(wizardBatchBillable(m))} records sent for approval, review in progress.`});")
    rep("textContent=cancelled?'Process cancelled':'Approved for Migration';","textContent=cancelled?'Process cancelled':'Submitted for Approval';")
    rep(":`All <b class=\"num\">${fmt(m.migrating)}</b> records approved and will be migrating automatically. Users will be notified from <b>${notifDate}</b>.`;",
        ":`<b class=\"num\">${fmt(m.migrating)}</b> records sent for approval, review in progress.`;")
    rep("""<span class="s4-status-meta-row" id="s4SubmittedRow"><span>Submitted</span><b id="s4Submitted">—</b></span>""",
        """<span class="s4-pill"><i></i>Approval in Review</span><span class="s4-when" id="s4Submitted">—</span>""")
    rep("""<span class="s4-status-meta-row notif" id="s4NotifRow">""","""<span class="s4-status-meta-row notif hide" id="s4NotifRow">""")
    rep("$('s4NotifRow')?.classList.toggle('hide',cancelled);","$('s4NotifRow')?.classList.add('hide');")
    rep("""    wrap.classList.add('is-done');
    icon.innerHTML='<path d="M20 6L9 17l-5-5"/>';""","""    wrap.classList.add('is-done');
    icon.innerHTML='<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>';""")
    rep("$('t4FinLbl').textContent='Approved';","$('t4FinLbl').textContent='Sent for Approval';")
    rep("% of submission`;","% of Uploaded`;")
    rep('<span id="t4FinLbl">Approved</span>','<span id="t4FinLbl">Sent for Approval</span>')
    # icon tiles: insert before the <small> that owns each download button
    for dl,ico in ICO.items():
        i=cm.index('id="'+dl+'"'); j=cm.rindex('<small class="s4-metric-label">',0,i)
        cm=cm[:j]+ico+cm[j:]
    i=cm.index('<button type="button" class="ic-dl" ') # untouched; sanity
    # cost metric has no dl button; tile not needed (hidden)
    rep('<button class="btn-ghost btn" id="dlReport">'+DL+'Download full report</button>',
        '<button class="btn s4-dd" id="dlReport">'+DL+'Download<svg class="chev" viewBox="0 0 24 24" fill="none" stroke-width="2.4"><path d="M6 9l6 6 6-6"/></svg></button>')
    rep('<button class="btn btn-sec" type="button" id="s4AnotherBtn">Upload another file</button>',
        '<button class="btn btn-sec" type="button" id="s4AnotherBtn"><svg viewBox="0 0 24 24" fill="none" stroke-width="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12"/></svg>Upload New File</button>')
    rep('id="s4BackBtn">Go to Migration<svg viewBox="0 0 24 24" fill="none" stroke-width="2"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>','id="s4BackBtn">Done</button>')
    # "Submit without contest" pop-up keeps its layout while loading: shorter label, buttons stay on one row
    rep("    mSkipGo:'Submitting without contest…',","    mSkipGo:'Submitting…',")
    rep("    'Submit without contest':'Submitting without contest…',","    'Submit without contest':'Submitting…',")
    # CSV format & template card: always open, never collapses
    rep('<details class="card aside-card spec-details fadeup"','<details open ontoggle="if(!this.open)this.open=true" class="card aside-card spec-details fadeup"')
    # estimated processing time: 30 seconds
    rep("dv:{small:{est:'1–3 minutes',max:180},large:{est:'up to ~8 minutes (large file)',max:480}},","dv:{small:{est:'30 seconds',max:180},large:{est:'30 seconds',max:480}},")
    rep("ac:{small:{est:'2–4 minutes',max:240},large:{est:'up to ~7 minutes (large file)',max:420}}","ac:{small:{est:'30 seconds',max:240},large:{est:'30 seconds',max:420}}")
    rep('id="procEta">Estimated to take <b>1–3 minutes</b>','id="procEta">Estimated to take <b>30 seconds</b>')
    rep('id="acProcEta">Estimated to take <b>2–4 minutes</b>','id="acProcEta">Estimated to take <b>30 seconds</b>')
    rep('id="aqProcEta">Estimated time: ~1 minute','id="aqProcEta">Estimated time: ~30 seconds')
    rep("'We validate your file automatically (~1 min)'","'We validate your file automatically (~30 sec)'")
    # enterprise data: SBI
    rep("{name:'HDFC BANK',abbr:'HB',color:'#004c8f',","{name:'SBI',abbr:'SB',color:'#1166dd',")
    rep("{name:'HDFC LIFE',abbr:'HL',color:'#e4252a',","{name:'SBI LIFE',abbr:'SL',color:'#0b4fb3',")
    rep('<div class="gtm-logo">H</div>','<div class="gtm-logo">S</div>')
    rep('<div class="context-name">HDFC BANK L</div>','<div class="context-name">STATE BANK OF INDIA</div>')
    rep('<dd>HDFC Banking Limited</dd>','<dd>State Bank of India</dd>')
    rep('We, <b>HDFC Bank</b>,','We, <b>State Bank of India</b>,',-1)
    rep('Vi***.***ar@hdfc.com','Vi***.***ar@sbi.co.in',-1)
    rep('ops@hdfc.example, it-integrations@hdfc.example','ops@sbi.example, it-integrations@sbi.example')
    rep('/inbound/hdfc-daily/','/inbound/sbi-daily/')
    rep('HDFC-BANK-L-ENTERPRISE','SBI-ENTERPRISE')
    rep('HDFC BANK','SBI',-1)
    # GTM partners as in the onboarding file: Tata and Karix chosen; Migration split Tata 40 · Karix 60
    i=cm.index('const GTM_PARTNERS=['); j=cm.index('];',i)+2
    cm=cm[:i]+"""const GTM_PARTNERS=[
  {name:'Tata',pct:40,rates:{'Credit Card':2.60,'Home Loan':2.00,'Personal Loan':2.25,'Education Loan':2.10,'Debit Card':2.45,'Term Insurance':3.40}},
  {name:'Karix',pct:60,rates:{'Credit Card':2.35,'Home Loan':1.80,'Personal Loan':2.00,'Education Loan':1.85,'Debit Card':2.20,'Term Insurance':3.10}}
];"""+cm[j:]
    rep("sub:'Karrix 60 · Value First 30 · MobileNetwork 10'","sub:'Tata 40 · Karix 60'")
    cm=cm.replace('Karrix','Karix').replace('Karix','VMIPL')
    left=re.findall(r'.{20}hdfc.{20}',cm,re.I)
    assert not left,left[:5]
    # ---- download file names: SBI_<FileType>_<YYYYMMDD>.csv (CO-2504) ----
    NAMEFN=r"""/* user-facing download names: SBI_<FileType>_<YYYYMMDD>.<ext>; the uploaded file keeps its original name */
const MD_NAMES={'all_uploaded_records.csv':'Uploaded_Records','all_valid_records.csv':'Valid_Consents','all_success_records.csv':'Success_Records','all_failed_records.csv':'Failed_Records','approved_records.csv':'Sent_For_Approval','ai_fixed_records.csv':'AI_Fixed_Records','manual_errors.csv':'Validation_Errors','validation_errors.csv':'Validation_Errors','duplicate_records.csv':'Duplicates','reachable_records.csv':'Verification_Passed','consent_needed_records.csv':'Verification_Failed','unverified_records.csv':'Opted_Out_Records','authenticity_report.csv':'Opted_Out_Records','migration_full_report.csv':'Full_Report'};
function mdStamp(){const d=new Date();return d.getFullYear()+String(d.getMonth()+1).padStart(2,'0')+String(d.getDate()).padStart(2,'0');}
function mdFileName(name){
  if(name==='all_uploaded_records.csv'&&S.file&&S.file.name)return S.file.name;
  const t=MD_NAMES[name];
  return t?`SBI_${t}_${mdStamp()}.csv`:name;
}
function mdCrc(u8){let c,crc=-1;for(let i=0;i<u8.length;i++){c=(crc^u8[i])&255;for(let k=0;k<8;k++)c=c&1?(c>>>1)^0xEDB88320:c>>>1;crc=(crc>>>8)^c;}return (crc^-1)>>>0;}
function mdZip(entries){
  const enc=new TextEncoder(),parts=[],cen=[];let off=0;
  const u16=n=>[n&255,(n>>8)&255],u32=n=>[n&255,(n>>8)&255,(n>>16)&255,(n>>>24)&255];
  entries.forEach(e=>{
    const nm=enc.encode(e.name),data=enc.encode(e.text),crc=mdCrc(data);
    const lh=new Uint8Array([0x50,0x4b,3,4,20,0,0,8,0,0,0,0,0,0,...u32(crc),...u32(data.length),...u32(data.length),...u16(nm.length),0,0]);
    parts.push(lh,nm,data);
    cen.push(new Uint8Array([0x50,0x4b,1,2,20,0,20,0,0,8,0,0,0,0,0,0,...u32(crc),...u32(data.length),...u32(data.length),...u16(nm.length),0,0,0,0,0,0,0,0,0,0,0,0,...u32(off)]),nm);
    off+=lh.length+nm.length+data.length;
  });
  const cl=cen.reduce((a,b)=>a+b.length,0);
  const end=new Uint8Array([0x50,0x4b,5,6,0,0,0,0,...u16(entries.length),...u16(entries.length),...u32(cl),...u32(off),0,0]);
  return new Blob([...parts,...cen,end],{type:'application/zip'});
}
function dlCSV(name,rows){"""
    rep("function dlCSV(name,rows){",NAMEFN)
    for old in ["manual_errors.csv","duplicate_records.csv","ai_fixed_records.csv"]:
        rep("message:'Could not download %s. Try again.'"%old,"message:`Could not download ${mdFileName('%s')}. Try again.`"%old)
    rep("a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download=name;a.click();","a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download=mdFileName(name);a.click();")
    rep("toast({title:'Success',message:`${name} downloaded.`});","toast({title:'Success',message:`${mdFileName(name)} downloaded.`});")
    # ---- generated file contents (headers from the upload template, no spaces: CO-1054) ----
    GEN=r"""/* generated download contents: one deterministic record set per batch, so every file agrees with the numbers on screen */
let MD_CTX=null,MD_N=0;
const MD_BASE=['Customer_Mobile_Number','Consent_Collection_Date','Consent_Validity_Date','Preferable_Language','Channel_Preference'];
const MD_LANG=['EN','HI','TA','TE','MR','GU','KN','BN'],MD_LANGF={EN:'ENGLISH',HI:'HINDI',TA:'TAMIL',TE:'TELUGU',MR:'MARATHI',GU:'GUJARATI',KN:'KANNADA',BN:'BENGALI'};
function mdIso(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
function mdDay(n){return new Date(2025,0,1+n);}
function mdClean(i){
  const coll=mdDay((i*17)%420),val=new Date(coll.getTime());val.setFullYear(val.getFullYear()+1);
  return [String(6000000000+i*13007),mdIso(coll),i%5===0?'':mdIso(val),MD_LANG[i%8],i%3===0?'Voice':'SMS'];
}
function mdModel(){
  if(MD_CTX){
    const u=MD_CTX,total=u.up||0,manual=u.err||0,ai=u.aiFixed||0,valid=Math.max(0,total-manual-ai);
    const aiApplied=ai>0&&(u.uploadPassed||0)>=valid+ai;
    const ready=Math.min(total,u.uploadPassed!=null?u.uploadPassed:valid+(aiApplied?ai:0));
    const failed=Math.min(ready,u.fail||0);
    return {total,valid,ai,manual,dupes:0,aiApplied,ready,failed,passed:ready-failed,migrating:ready,file:u.file};
  }
  const m=M();
  return {total:m.total,valid:m.valid,ai:m.ai,manual:m.manual,dupes:m.dupes,aiApplied:m.aiApplied,ready:m.ready,failed:m.failed,passed:m.passed,migrating:m.migrating,file:S.file&&S.file.name};
}
function mdCsv(name,rows){
  MD_N=0;
  if(name.includes('template'))return MD_BASE.join(',')+'\n'+(rows||'9876543210,2026-05-08,2027-05-08,EN,SMS');
  const kind={'all_uploaded_records.csv':'uploaded','all_valid_records.csv':'valid','all_success_records.csv':'sent','approved_records.csv':'sent','all_failed_records.csv':'failedv','consent_needed_records.csv':'failedv','ai_fixed_records.csv':'ai','manual_errors.csv':'manual','validation_errors.csv':'errors','duplicate_records.csv':'dups','reachable_records.csv':'passed','unverified_records.csv':'optout','authenticity_report.csv':'optout','migration_full_report.csv':'full'}[name];
  if(!kind)return null;
  const m=mdModel(),aiS=m.valid,manS=m.valid+m.ai,dupS=manS+m.manual,end=m.total;
  const cl=i=>mdClean(i),f=a=>a.join(',');
  const raw=i=>{
    if(i>=dupS)return cl((i-dupS)%Math.max(1,m.valid));
    const r=cl(i);
    if(i>=manS){switch((i-manS)%4){case 0:r[0]=r[0].slice(0,9);break;case 1:r[1]='';break;case 2:r[1]='2027-'+r[1].slice(5);break;default:r[0]='5'+r[0].slice(1);}}
    else if(i>=aiS){switch((i-aiS)%3){case 0:r[3]=MD_LANGF[r[3]];break;case 1:r[1]=r[1].slice(8,10)+'/'+r[1].slice(5,7)+'/'+r[1].slice(0,4);break;default:r[4]=r[4].toLowerCase();}}
    return r;
  };
  const err=i=>{
    if(i>=dupS)return 'Duplicate of row '+(((i-dupS)%Math.max(1,m.valid))+2);
    if(i>=manS)return ['Customer Mobile Number must be 10 digits','Consent Collection Date is missing','Consent Collection Date is in the future','Customer Mobile Number is not a valid Indian mobile number'][(i-manS)%4];
    return ['Preferable Language must be a 2-letter code','Consent Collection Date must be YYYY-MM-DD','Channel Preference must be SMS or Voice'][(i-aiS)%3];
  };
  const fixc=i=>['0.99','0.98','0.97'][(i-aiS)%3];
  const vstat=i=>i<m.passed?'Passed':(S.dropOptOut&&!MD_CTX?'Opted out':'Needs opt-in');
  const L=[];let h,a,b;
  const push=(h2,from,to,fn)=>{L.push(h2);for(let i=from;i<to;i++)L.push(fn(i));MD_N=to-from;};
  switch(kind){
    case 'uploaded':{L.push(f(MD_BASE));for(let i=0;i<end;i++)L.push(f(raw(i)));MD_N=end;break;}
    case 'valid':push(f(MD_BASE),0,m.ready,i=>f(cl(i)));break;
    case 'passed':push(f(MD_BASE.concat('Verification_Status')),0,m.passed,i=>f(cl(i).concat('Passed')));break;
    case 'failedv':push(f(MD_BASE.concat('Verification_Status')),m.passed,m.ready,i=>f(cl(i).concat('Needs opt-in')));break;
    case 'optout':push(f(MD_BASE.concat('Verification_Status')),m.passed,m.ready,i=>f(cl(i).concat('Opted out')));break;
    case 'sent':push(f(MD_BASE.concat('Verification_Status')),0,m.migrating,i=>f(cl(i).concat(i<m.passed?'Passed':'Opted out')));break;
    case 'ai':{
      if(m.aiApplied){push(f(MD_BASE),aiS,aiS+m.ai,i=>f(cl(i)));}
      else{push(f(MD_BASE.concat(['Error','Suggested_Fix','Confidence'])),aiS,aiS+m.ai,i=>f(raw(i).concat([err(i),(['Language='+cl(i)[3],'Consent_Collection_Date='+cl(i)[1],'Channel_Preference='+cl(i)[4]])[(i-aiS)%3],fixc(i)])));}
      break;}
    case 'manual':push(f(MD_BASE.concat('Error')),manS,dupS,i=>f(raw(i).concat(err(i))));break;
    case 'dups':push(f(MD_BASE.concat('Duplicate_Of_Row')),dupS,end,i=>f(raw(i).concat(((i-dupS)%Math.max(1,m.valid))+2)));break;
    case 'errors':{L.push(f(MD_BASE.concat('Error')));const s0=m.aiApplied?manS:aiS;let n=0;for(let i=s0;i<end;i++){L.push(f(raw(i).concat(err(i))));n++;}MD_N=n;break;}
    case 'full':{
      L.push(f(MD_BASE.concat(['Stage','Status'])));
      for(let i=0;i<end;i++){
        let st,sa;
        if(i>=dupS){st='Validation';sa='Duplicate';}
        else if(i>=manS){st='Validation';sa='Rejected';}
        else if(i>=aiS&&!m.aiApplied){st='Validation';sa='Needs AI fix';}
        else if(i>=m.passed&&i<m.ready){st='Verification';sa=(S.dropOptOut&&!MD_CTX)?'Dropped (opted out)':'Opted out';}
        else{st='Approval';sa='Sent for approval';}
        L.push(f((i>=aiS&&i<manS&&m.aiApplied?cl(i):raw(i)).concat([st,sa])));
      }
      MD_N=end;break;}
  }
  return L.join('\n')+'\n';
}
"""
    rep("function mdZip(entries){",GEN+"function mdZip(entries){")
    rep("const csv='Row,Field,Issue,Suggested Fix\\n'+(rows||'1,Consent Validity Date,Invalid date format,2027-05-08');","const csv=mdCsv(name,rows)||('Row,Field,Issue,Suggested Fix\\n'+(rows||'1,Consent Validity Date,Invalid date format,2027-05-08'));const mdN=MD_N;")
    rep("toast({title:'Success',message:`${mdFileName(name)} downloaded.`});","toast({title:'Success',message:`${mdFileName(name)} downloaded${mdN?` · ${fmt(mdN)} records`:''}.`});")
    rep("  if(name==='all_uploaded_records.csv'&&S.file&&S.file.name)return S.file.name;","  if(name==='all_uploaded_records.csv'){const f=MD_CTX?MD_CTX.file:(S.file&&S.file.name);if(f)return f;}\n  if(name==='ai_fixed_records.csv')return `SBI_${S.aiState==='done'?'AI_Fixed_Records':'AI_Fix_Suggestions'}_${mdStamp()}.csv`;")
    # supporting evidence -> one zip
    old_pf=cm[cm.index("function dlProofFiles(){"):cm.index("function renderAcExplainer(m){}")]
    new_pf="""function dlProofFiles(){
  const files=S.proofZip?.files;
  if(!files?.length){toast({title:'Error',message:'No proof files to download.',type:'error'});return;}
  const manifest='File,Name,Bytes\\n'+files.map((f,i)=>`${i+1},${f.name},${f.size}`).join('\\n');
  const fn=`SBI_Supporting_Evidence_${mdStamp()}.zip`;
  const a=document.createElement('a');
  a.href=URL.createObjectURL(mdZip([{name:'evidence_manifest.csv',text:manifest}]));
  a.download=fn;a.click();URL.revokeObjectURL(a.href);
  toast({title:'Success',message:`${fn} downloaded.`});
}
"""
    cm=cm.replace(old_pf,new_pf)
    # per-batch downloads on the dashboard
    rep("""    const base=u.file.replace(/\\.[^.]+$/,'');
    const suffix={records:'records',success:'success',failed:'failed',errors:'errors'}[kind]||'export';
    name=`${base}_${suffix}.csv`;""","""    name={records:'all_uploaded_records.csv',success:'all_success_records.csv',failed:'all_failed_records.csv',errors:'validation_errors.csv'}[kind]||'export.csv';""")
    rep("    name={records:'all_uploaded_records.csv'","    MD_CTX=u;\n    name={records:'all_uploaded_records.csv'")
    rep("  dlCSV(name);\n}\nfunction renderDashKpis(){","  try{dlCSV(name);}finally{MD_CTX=null;}\n}\nfunction renderDashKpis(){")
    k=cm.rindex('</style>',0,cm.index('<body'))
    cm=cm[:k]+CSS+cm[k:]
    return cm
