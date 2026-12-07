/* writes a 100-row sample of every Migration and Acquisition download: node build/make_samples.js */
const fs=require('fs'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'dlgen.html'),'utf8');
const js=html.slice(html.indexOf('>',html.indexOf('<script'))+1,html.lastIndexOf('</script>'));
global.window=global;new Function(js)();
const DG=global.DG,d=new Date(),st=d.getFullYear()+String(d.getMonth()+1).padStart(2,'0')+String(d.getDate()).padStart(2,'0');
const base={total:100,valid:35,ai:15,manual:45,dupes:5,seed:7};
const ver={...base,aiApplied:true,passed:46};          /* 50 rows reach veracity, 46 pass */
const out=(dir,name,kind,o)=>{const r=DG.build(kind,o);fs.writeFileSync(path.join(__dirname,'..','samples',dir,name),r.text);console.log(dir+'/'+name,r.n)};
const M=(t,k,o)=>out('migration',`SBI_${t}_${st}.csv`,k,o);
out('migration','consent_upload_template.csv','template',{total:0});
out('migration','sbi_consents_dec.csv','uploaded',base);           /* uploaded file keeps its own name */
M('AI_Fix_Suggestions','fixsug',base);
M('AI_Fixed_Records','aifixed',base);
M('Validation_Errors','errors',base);                                /* before AI fix: AI-fixable + others */
out('migration',`SBI_Validation_Errors_After_AI_Fix_${st}.csv`,'errors',{...base,aiApplied:true});
M('Duplicates','dups',base);
M('Valid_Consents','valid',{...base,aiApplied:true});
M('Verification_Passed','passed',ver);
M('Verification_Failed','failed',ver);
M('Opted_Out_Records','failed',{...ver,optOut:true});
M('Sent_For_Approval','combined',{...ver,migrating:46});
M('Full_Report','full',ver);
const acq={total:100,valid:80,ai:8,manual:12,aiApplied:true,passed:82,seed:11};
const A=(t,k,o)=>out('acquisition',`SBI_${t}_${st}.csv`,k,o);
out('acquisition','consent_upload_template.csv','template',{total:0});
A('Acquisition_Report','full',acq);
A('Validation_Errors','errors',{...acq,valid:0,ai:0,total:12,manual:12});
A('Verification_Failed','failed',acq);
A('Opted_Out_Records','failed',{...acq,optOut:true});
