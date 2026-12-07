import re,difflib,json
import os; S=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'
U=open('/root/.claude/uploads/d0067f9c-f2ba-5871-92c3-64745d5a5391/0968044b-agentic-onboarding-digiconsent-no-prototype_2_1.html',encoding='utf-8').read()
O=open(S+'src/af.html',encoding='utf-8').read()
a=O.split('\n');b=U.split('\n')
P=r'upnext|UP_PAUSE|UP_PLAY|upstay|UPN|unsec'
out=[]
for op,i1,i2,j1,j2 in difflib.SequenceMatcher(None,a,b,autojunk=False).get_opcodes():
  if op=='equal':continue
  oa='\n'.join(a[i1:i2]);ub='\n'.join(b[j1:j2])
  if len(oa)>5000 or len(ub)>5000: continue
  if not(re.search(P,oa) or re.search(P,ub)):continue
  if op=='insert': oa=a[i1-1]; ub=a[i1-1]+'\n'+ub   # anchor on the line before
  out.append([oa,ub])
json.dump(out,open(S+'build/upnext_lines.json','w'))
print(len(out))
