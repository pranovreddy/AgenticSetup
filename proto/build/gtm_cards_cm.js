/* GTM Partners page: the same partner card as the onboarding GTM partners step (logo, name, link, two-line description, Trusted by, services) */
var GQSV=['Migration','Acquisition','Refresh','SMS scrubbing','Voice scrubbing','RCS scrubbing'],GQMORE={};
function gqSvc(p){var s=null;try{var F0=parent&&parent.F;s=F0&&F0.gsv&&F0.gsv[p.name]}catch(e){}return s&&s.length?s:GQSV.slice()}
function gqCard(x,kind,i){var p=x.p,host=(p.url||'').replace(/^https?:\/\//,'').replace(/\/$/,''),act=kind==='act',pz=x.st==='Paused';
  var ck='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 5 5 9-10"/></svg>';
  var band=act?'<div class="gqr'+(pz?' pz':'')+'">'+(pz?I('pause'):ck)+'<b>'+(pz?'Paused':'Active')+'</b><span>'+(x.src==='dlt'?'You\'re registered on '+esc(p.name)+'\'s DLT':'Added from partner requests')+'</span></div>'
    :(x.st==='New'?'<div class="gqr nw"><b>New request</b><span>'+esc(p.name)+' has asked to serve you</span></div>':'');
  var svc=act?gqSvc(p):[];
  var chips='<div class="gsv"><p>'+(act?'Services from <b>'+esc(p.name)+'</b>.':'<b>'+esc(p.name)+'</b> offers these services.')+'</p><div class="gsvc">'+
    GQSV.map(function(k){var on=svc.indexOf(k)>-1;return '<span class="gsvb'+(on?' on':'')+'">'+ck+k+'</span>'}).join('')+'</div></div>';
  var foot=act?'<div class="gq-ft"><small>'+(pz?'Paused':'Active since '+x.since)+'</small><button class="gq-k" data-gqm="act" data-i="'+i+'" aria-label="Manage '+esc(p.name)+'">'+I('dots')+'</button></div>'
    :'<div class="gq-ft"><small>Received '+x.sub+'</small><div class="gq-acts"><button class="lv-btn ghost" data-gqa="dec" data-i="'+i+'">Decline</button><button class="lv-btn" data-gqa="acc" data-i="'+i+'">'+I('ok2')+'Accept</button><button class="gq-k" data-gqm="req" data-i="'+i+'" aria-label="More options for '+esc(p.name)+'">'+I('dots')+'</button></div></div>';
  return '<article class="gq'+(act&&x.src==='dlt'?' reg':'')+(act&&!pz?' on':'')+(pz?' off':'')+(GQMORE[p.name]?' gsx':'')+'">'+band+
    '<div class="gqh"><span class="gql'+(p.logo?'':' mono')+'">'+(p.logo?'<img src="'+p.logo+'" alt="'+esc(p.name)+' logo">':esc(p.name))+'</span><div class="gqn"><b>'+esc(p.name)+'</b>'+
    (p.url?'<a href="'+esc(p.url)+'" target="_blank" rel="noopener">'+esc(host)+'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8"/></svg></a>':'')+'</div></div>'+
    '<p class="gqs">'+esc(p.sum)+'</p><button type="button" class="gqm" data-gqmore="'+esc(p.name)+'">'+(GQMORE[p.name]?'Show less':'Show more')+'</button>'+
    (p.ent?'<div class="gqtr"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 21h18M5 21V7l7-4 7 4v14M9 9h1M14 9h1M9 13h1M14 13h1M10 21v-4h4v4"/></svg><span>Trusted by <b>'+esc(p.ent)+'</b> enterprises</span></div>':'')+
    chips+foot+'</article>'}
document.addEventListener('click',function(e){var m=e.target.closest&&e.target.closest('[data-gqmore]');if(!m)return;e.preventDefault();var n=m.getAttribute('data-gqmore');GQMORE[n]=!GQMORE[n];
  var a=m.closest('article');if(a)a.classList.toggle('gsx',GQMORE[n]);m.textContent=GQMORE[n]?'Show less':'Show more'});
