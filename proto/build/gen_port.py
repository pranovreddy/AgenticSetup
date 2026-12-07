import re,difflib,json
import os; S=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'
U=open('/root/.claude/uploads/d0067f9c-f2ba-5871-92c3-64745d5a5391/0968044b-agentic-onboarding-digiconsent-no-prototype_2_1.html',encoding='utf-8').read()
af=open(S+'src/af.html',encoding='utf-8').read()
for f in ['sbi_lines.json','upnext_lines.json']:
  for o,n in json.load(open(S+'build/'+f,encoding='utf-8')): af=af.replace(o,n)
a=af.split('\n');b=U.split('\n')
KEYS=['TPLN','Anjali','b.dataset.a==="accdoc"','clientHeight>60','rcbox','65 unchanged',"steps ready to accept</span></div>'",'106 of 107']
out=[];seen=[]
for op,i1,i2,j1,j2 in difflib.SequenceMatcher(None,a,b,autojunk=False).get_opcodes():
  if op=='equal':continue
  oa='\n'.join(a[i1:i2]);ub='\n'.join(b[j1:j2])
  if len(oa)>5000 or len(ub)>5000: continue
  if i1==0: continue   # head style line: handled separately
  if not any(k in oa or k in ub for k in KEYS): continue
  if op=='insert': oa=a[i1-1]; ub=a[i1-1]+'\n'+ub
  elif op=='delete': oa=oa+'\n'+a[i2] if i2<len(a) else oa; ub=a[i2] if i2<len(a) else ''
  out.append([oa,ub]); seen.append((op,i1,oa[:90].replace('\n',' / ')))
json.dump(out,open(S+'build/port_lines.json','w'))
for x in seen: print(x)
