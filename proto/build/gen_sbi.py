import re,difflib,json
import os; S=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'
U=open('/root/.claude/uploads/d0067f9c-f2ba-5871-92c3-64745d5a5391/0968044b-agentic-onboarding-digiconsent-no-prototype_2_1.html',encoding='utf-8').read()
O=open(S+'src/af.html',encoding='utf-8').read()
a=O.split('\n');b=U.split('\n')
sm=difflib.SequenceMatcher(None,a,b,autojunk=False)
tok=lambda s:re.findall(r'data:[^"\']+|\w+|\s+|.',s)
SKIP=('TPLN','SIDEBAR','<aside')
out=[];log=[]
for op,i1,i2,j1,j2 in sm.get_opcodes():
  if op!='replace':continue
  oa='\n'.join(a[i1:i2]);ub='\n'.join(b[j1:j2])
  P=r'Tata|Karix|Value First|Route Mobile|PARTNERS|ALLOC|SCRUB'
  if not(re.search(r'hdfc',oa,re.I) or re.search('sbi|State Bank',ub,re.I) or re.search(P,oa) or re.search(P,ub)):continue
  ta,tb=tok(oa),tok(ub)
  res=[]
  for o,x1,x2,y1,y2 in difflib.SequenceMatcher(None,ta,tb,autojunk=False).get_opcodes():
    A=''.join(ta[x1:x2]);B=''.join(tb[y1:y2])
    ctx=''.join(ta[max(0,x1-12):x1])
    if o!='equal' and any(k in A or k in B or k in ctx for k in SKIP):
      log.append(('skip',ctx[-30:],A[:60],B[:60]));res.append(A)
    else: res.append(B if o!='equal' else A)
  new=''.join(res)
  if new!=oa: out.append([oa,new])
json.dump(out,open(S+'build/sbi_lines.json','w'))
print(len(out),'line edits');[print(x) for x in log]
