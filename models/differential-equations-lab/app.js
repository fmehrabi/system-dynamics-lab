(function app(){
'use strict';
const E=window.SDExplorerEngine,$=id=>document.getElementById(id), fmt=v=>Math.abs(v)>=10000?v.toExponential(2):v.toFixed(2);
const requested=new URLSearchParams(location.search).get("behavior");
const dedicated=Object.hasOwn(E.MODES,requested)?requested:null;
let p=E.defaults(dedicated||"growth"),rows=[],events=[],timer=null,inspection=null;
const active=()=>Object.keys(E.controls(p.mode));
const savedByMode=new Map(), palette=['#9b78c8','#d18a39','#548a53','#d16b87'], dashes=['7 4','3 4','10 3 2 3','2 3'];
let serial=0;
const saved=()=>{if(!savedByMode.has(p.mode))savedByMode.set(p.mode,[]);return savedByMode.get(p.mode);};
const shown=()=>saved().filter(s=>s.visible);
const symbols={initial:'X₀',rate:'r',target:'K',delay:'τ',erosion:'q'};
function paramLabel(q,k){return k==='rate'&&q.mode==='oscillation'?'α':k==='target'&&['goal','oscillation'].includes(q.mode)?'G':k==='target'&&q.mode==='collapse'?'K₀':symbols[k];}
function scenarioParams(s){return Object.keys(E.controls(s.params.mode)).map(k=>paramLabel(s.params,k)+'='+fmt(s.params[k])).join(' · ');}
function updateLegend(){for(const id of ['stockLegend','rateLegend']){const el=$(id);el.replaceChildren();for(const sc of shown()){const span=document.createElement('span');span.className='run-key';const sw=document.createElement('i');sw.style.borderColor=sc.color;span.append(sw,document.createTextNode(sc.name));el.append(span);}}}
function renderScenarios(){const list=$('savedScenarios');list.replaceChildren();for(const sc of saved()){const item=document.createElement('div');item.className='saved-run';const label=document.createElement('label'),check=document.createElement('input');check.type='checkbox';check.checked=sc.visible;check.setAttribute('aria-label','Show '+sc.name);check.onchange=()=>{sc.visible=check.checked;updateLegend();render();};const sw=document.createElement('i');sw.className='scenario-swatch';sw.style.borderColor=sc.color;label.append(check,sw,document.createTextNode(sc.name));const remove=document.createElement('button');remove.type='button';remove.className='small-btn run-remove';remove.textContent='×';remove.setAttribute('aria-label','Remove '+sc.name);remove.onclick=()=>{const i=saved().indexOf(sc);if(i>=0)saved().splice(i,1);renderScenarios();render();};const head=document.createElement('div');head.className='saved-run-head';head.append(label,remove);const info=document.createElement('small');info.textContent=scenarioParams(sc)+' · t='+fmt(sc.rows.at(-1).t)+(sc.events.length?' · '+sc.events.length+' intervention(s)':'');info.title=sc.events.length?'Final settings; recorded interventions are preserved.':'Settings for entire run';item.append(head,info);list.append(item);}
 $('clearScenarios').disabled=!saved().length;updateLegend();}
function saveScenario(){if(rows.length<2||inspection!==null||saved().length>=4)return;const used=new Set(saved().map(s=>s.slot));const slot=palette.findIndex((_,i)=>!used.has(i));const first=!saved().length;const sc={id:++serial,name:first?'Baseline':'Run '+serial,slot,color:palette[slot],dash:dashes[slot],visible:true,rows:rows.map(r=>({...r})),events:events.map(e=>({...e})),params:{...p}};saved().push(sc);$('scenarioStatus').textContent=sc.name+' saved through t='+fmt(sc.rows.at(-1).t)+'.';renderScenarios();render();}

function stop(){if(timer!==null)clearInterval(timer);timer=null;buttons();}
function buttons(){document.body.classList.toggle("simulation-running",timer!==null&&inspection===null);const past=inspection!==null;$("saveScenario").disabled=past||rows.length<2||saved().length>=4;$("play").disabled=timer!==null||rows.at(-1)?.t>=E.FINAL;$("pause").disabled=timer===null;$("step").disabled=timer!==null||rows.at(-1)?.t>=E.FINAL||past;$("returnLive").disabled=!past;$("inspectTime").disabled=timer!==null;for(const k of active())if($("p-"+k))$("p-"+k).disabled=past;}
function reset(){inspection=null;stop();rows=[E.row(0,p.initial,p,p.initial)];events=[];render();}
function controls(){$("controls").innerHTML=active().map(k=>{const [label,unit,min,max,step]=E.controls(p.mode)[k];return '<div class="control-item"><div class="control-top"><label class="control-label" for="p-'+k+'"><strong>'+label+'</strong><small>'+unit+'</small></label><output id="v-'+k+'">'+fmt(p[k])+'</output></div><input type="range" id="p-'+k+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+p[k]+'"><div class="range-minmax"><span>'+min+'</span><span>'+max+'</span></div></div>'}).join("");for(const k of active())$("p-"+k).oninput=ev=>{const v=Number(ev.target.value);if(v===p[k])return;const old=p[k];p={...p,[k]:v};$("v-"+k).textContent=fmt(v);if(k==="initial"||(p.mode==="collapse"&&k==="target")){reset();return}const current=rows.at(-1);if(current.t>0){const entry={t:current.t,k,old,v,before:current.flow,after:E.rate(p,current.X,current)};const last=events.at(-1);if(last&&last.t===entry.t&&last.k===k){last.v=v;last.after=entry.after}else events.push(entry)}rows[rows.length-1]=E.row(current.t,current.X,p,p.initial,current);render();};}
function tick(n=1){for(let i=0;i<n&&rows.at(-1).t<E.FINAL;i++)rows.push(E.advance(rows.at(-1),p,p.initial));if(rows.at(-1).t>=E.FINAL)stop();render();}
function plot(id,key){const isRate=key==="flow",W=540,H=isRate?170:230,L=58,R=15,T=12,B=29,w=W-L-R,h=H-T-B;const data=rows,cur=inspection===null?data.at(-1):data[inspection],hasTarget=!isRate&&["goal","logistic","oscillation","growthOsc","collapse"].includes(p.mode);
let a=[0,...data.map(r=>r[key]),...shown().flatMap(s=>s.rows.map(r=>r[key]))];if(isRate)a.push(...shown().flatMap(s=>s.events.flatMap(e=>[e.before,e.after])));if(hasTarget)a.push(...data.map(r=>p.mode==="collapse"?r.K:r.target),...events.filter(e=>e.k==='target').flatMap(e=>[e.old,e.v]));if(isRate)a.push(...events.flatMap(e=>[e.before,e.after]),...data.slice(1).map((r,i)=>(r.X-data[i].X)/E.DT));let lo=Math.min(...a),hi=Math.max(...a);if(hi===lo)hi=lo+1;const pad=(hi-lo)*.08;hi+=pad;if(lo<0)lo-=pad;
const x=t=>L+t/E.FINAL*w,y=v=>T+(hi-v)/(hi-lo)*h;
const path=(rs,es=[])=>rs.map((r,i)=>{const at=es.filter(e=>e.t===r.t);if(isRate&&i&&at.length)return 'L'+x(r.t).toFixed(2)+','+y(at[0].before).toFixed(2)+' V'+y(r[key]).toFixed(2);return (i?'L':'M')+x(r.t).toFixed(2)+','+y(r[key]).toFixed(2)}).join(' ');
let s='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+W+' '+H+'">';for(let i=0;i<=4;i++){const val=lo+(hi-lo)*i/4,yy=y(val);s+='<path d="M'+L+' '+yy+'H'+(W-R)+'" stroke="var(--chart-grid)"/><text x="'+(L-6)+'" y="'+(yy+4)+'" text-anchor="end" fill="var(--text-muted)" font-size="10">'+fmt(val)+'</text>'}
for(let t=0;t<=20;t+=5)s+='<text x="'+x(t)+'" y="'+(H-10)+'" text-anchor="middle" fill="var(--text-muted)" font-size="10">'+t+'</text>';
s+='<path d="M'+L+' '+T+'V'+(H-B)+'H'+(W-R)+'" fill="none" stroke="var(--muted-ink)"/>';
if(isRate){for(let i=1;i<data.length;i++){const left=data[i-1],right=data[i],f=(right.X-left.X)/E.DT;const top=Math.min(y(0),y(f)),height=Math.abs(y(f)-y(0));s+='<rect x="'+x(left.t)+'" y="'+top+'" width="'+(x(right.t)-x(left.t)+.05)+'" height="'+height+'" fill="'+(f>=0?'var(--accent)':'var(--risk)')+'" opacity=".16"/>'}}
if(hasTarget){const cap=r=>p.mode==="collapse"?r.K:r.target;let d="M"+x(data[0].t)+","+y(cap(data[0]));for(let i=1;i<data.length;i++)d+=(p.mode==="collapse"?"L"+x(data[i].t)+","+y(cap(data[i])):"H"+x(data[i].t)+"V"+y(cap(data[i])));s+='<path d="'+d+'" fill="none" stroke="var(--risk)" stroke-dasharray="5 4"/>'}
for(const sc of shown()){const d=path(sc.rows,sc.events);s+='<path class="saved-curve" data-run="'+sc.id+'" data-end-time="'+sc.rows.at(-1).t+'" data-end-value="'+sc.rows.at(-1)[key]+'" d="'+d+'" stroke="'+sc.color+'" stroke-width="2.2" stroke-dasharray="'+sc.dash+'" fill="none"><title>'+sc.name+'</title></path>';}
for(const ev of events.filter((e,i)=>i===0||e.t!==events[i-1].t)){s+='<line x1="'+x(ev.t)+'" x2="'+x(ev.t)+'" y1="'+T+'" y2="'+(H-B)+'" stroke="var(--risk)" stroke-opacity=".65" stroke-dasharray="2 5"/><title>Intervention at t='+ev.t+'</title>'}s+='<path d="'+path(data,events)+'" stroke="var(--accent)" stroke-width="2.5" fill="none"/><line x1="'+x(cur.t)+'" x2="'+x(cur.t)+'" y1="'+T+'" y2="'+(H-B)+'" stroke="var(--muted-ink)" stroke-dasharray="3 4"/>';
if(!isRate&&$("tangent").checked){const left=Math.max(0,cur.t-1),right=Math.min(E.FINAL,cur.t+1),cy=t=>y(cur.X+cur.flow*(t-cur.t));s+='<defs><clipPath id="tangentClip"><rect x="'+L+'" y="'+T+'" width="'+w+'" height="'+h+'"/></clipPath></defs><path d="M'+x(left)+' '+cy(left)+'L'+x(right)+' '+cy(right)+'" stroke="var(--risk)" stroke-width="2" stroke-dasharray="5 3" clip-path="url(#tangentClip)"/>'}
s+='<circle cx="'+x(cur.t)+'" cy="'+y(cur[key])+'" r="4" fill="var(--accent)"/></svg>';$ (id).innerHTML=s.slice(s.indexOf(">")+1,-6);$(id).setAttribute("viewBox","0 0 "+W+" "+H);}

/* Native MathML: semantic fractions, subscripts and exponents; no external CDN. */
const mi=s=>'<mi>'+s+'</mi>',mo=s=>'<mo>'+s+'</mo>',mn=v=>'<mn>'+fmt(v)+'</mn>',group=(...s)=>'<mrow>'+s.join('')+'</mrow>',frac=(a,b)=>'<mfrac>'+a+b+'</mfrac>',paren=s=>group(mo('('),s,mo(')')),math=s=>'<math xmlns="http://www.w3.org/1998/Math/MathML" display="block">'+s+'</math>';
const derivative=()=>frac(group(mi('d'),mi('X')),group(mi('d'),mi('t')));


/* Native SVG: structural causal links and actual signed net rates. */
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
/* Each loop is intentionally routed clockwise or counterclockwise, with
   arrowheads at the receiving variable. CLD labels are not stock boxes. */
/* Classic circular CLDs, using final canvas coordinates without squashing. */
const growthLinks=[
 ['F','X','+','M198 57 C238 12 350 12 379 57',366,33],
 ['X','F','±','M379 115 C343 162 235 162 198 115',206,143],
 ['X','A','−','M431 116 C477 152 477 208 431 229',474,220],
 ['A','g','+','M419 292 C355 337 215 337 151 292',185,330],
 ['g','F','+','M99 229 C58 201 58 145 99 116',63,134]
];
const growthNodes=[['F',151,85,'Net Growth|Rate'],['X',419,85,'System|Level'],['A',419,260,'Resource|Adequacy'],['g',151,260,'Relative Net|Growth Rate']];
const capacityLink=['K','A','+','M605 287 C580 329 487 329 452 289',480,326];
const layouts={
 growth:{n:[['F',180,172,'Net Growth|Rate'],['X',500,172,'System|Level']],l:[
 ['F','X','+','M180 139 C198 11 482 11 500 139',513,109],
 ['X','F','+','M500 205 C482 333 198 333 180 205',161,235]
 ],loops:[['R',340,172,'cw']]},
 goal:{n:[['X',230,54,'System Level'],['gap',405,172,'Gap'],['F',230,291,'Corrective Action'],['G',580,67,'Goal']],l:[
 ['X','gap','−','M307 54 C377 66 405 106 405 148',429,134],
 ['gap','F','+','M405 196 C405 255 351 290 329 291',347,271],
 ['F','X','+','M131 291 C44 256 44 91 153 54',115,48],
 ['G','gap','+','M580 91 C580 140 520 172 445 172',478,149]
 ],loops:[['B',230,172,'cw']]},
 logistic:{n:[...growthNodes,['K',605,255,'Carrying|Capacity']],l:[...growthLinks,capacityLink],loops:[['R*',285,86,'cw'],['B',285,224,'cw']]},
 oscillation:{n:[['X',132,64,'System|Level'],['P',379,64,'Perceived|Level'],['gap',453,187,'Gap'],['F',240,290,'Corrective Action'],['G',595,91,'Goal']],l:[
 ['X','P','+','M132 31 C160 0 350 0 379 31',350,15,.52],
 ['P','gap','−','M379 96 C429 106 463 137 453 157',482,141],
 ['gap','F','+','M453 211 C443 265 376 290 340 290',366,268,.48],
 ['F','X','+','M140 290 C29 277 24 144 93 96',65,108],
 ['G','gap','+','M595 115 C595 160 542 187 492 187',521,165]
 ],loops:[['B',253,174,'cw']]},
 growthOsc:{n:[...growthNodes,['K',605,255,'Carrying|Capacity']],l:growthLinks.map(v=>v[0]==='X'&&v[1]==='A'?[...v,.5]:v).concat([[...capacityLink,.5]]),loops:[['R*',285,86,'cw'],['B',285,224,'cw']]},
 collapse:{n:[['F',103,83,'Net Growth|Rate'],['X',330,83,'System|Level'],['D',566,83,'Capacity|Erosion'],['g',103,264,'Relative Net|Growth Rate'],['A',330,264,'Resource|Adequacy'],['K',566,264,'Carrying|Capacity']],l:[
 ['F','X','+','M150 52 C190 9 245 9 283 52',272,27],
 ['X','F','±','M283 114 C243 157 190 157 150 114',163,146],
 ['X','A','−','M363 114 C402 152 402 205 363 233',402,218],
 ['A','g','+','M330 295 C272 338 161 338 103 295',176,330],
 ['g','F','+','M61 233 C15 200 15 147 61 114',32,132],
 ['X','D','+','M377 52 C420 9 476 9 519 52',507,27],
 ['D','K','−','M523 114 C479 154 479 201 523 233',480,220],
 ['K','A','+','M566 295 C508 338 388 338 330 295',394,330],
 ['K','D','+','M609 233 C660 201 660 148 609 114',651,133]
 ],loops:[['R*',216,83,'cw'],['B₁',216,220,'cw'],['B₂',435,174,'cw'],['B₃',566,174,'ccw']]}
};
function cldNode(n){
 const [id,x,y,label]=n,lines=label.split('|'),first=y-(lines.length-1)*11+7;
 return '<g class="cld-variable" data-node="'+id+'"><text x="'+x+'" y="'+first+'" text-anchor="middle" class="cld-node-label">'+lines.map((line,i)=>'<tspan x="'+x+'" dy="'+(i?22:0)+'">'+esc(line)+'</tspan>').join('')+'</text></g>';
}
function cldLink(link,names){
 const [from,to,sign,d,sx,sy,delay]=link;
 return '<g class="cld-link-group" data-from="'+from+'" data-to="'+to+'" data-sign="'+sign+'"><path d="'+d+'" class="cld-link" marker-end="url(#cld-arrow)"><title>'+esc(names[from].replaceAll('|',' '))+' → '+esc(names[to].replaceAll('|',' '))+' ('+sign+')</title></path><path d="'+d+'" class="pilot-motion causal-motion" pathLength="100"/><text class="cld-sign" x="'+sx+'" y="'+sy+'" text-anchor="middle">'+sign+'</text>'+(delay?'<g class="cld-delay" data-fraction="'+delay+'"><path d="M-7 -8 L-3 8 M3 -8 L7 8"/></g>':'')+'</g>';
}
function cldLoop([label,x,y,direction]){
 return '<g class="cld-loop" transform="translate('+x+' '+y+')"><path d="'+(direction==='cw'?'M0 -23 A23 23 0 1 1 -22 -6':'M0 -23 A23 23 0 1 0 22 -6')+'" class="cld-loop-ring" marker-end="url(#cld-loop-arrow)"/><text y="6" text-anchor="middle">'+label+'</text></g>';
}
function cld(mode){
 const l=layouts[mode],names=Object.fromEntries(l.n.map(n=>[n[0],n[3]]));
 let s='<defs><marker id="cld-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10Z" fill="var(--accent)"/></marker><marker id="cld-loop-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10Z" fill="var(--heading)"/></marker></defs>';
 for(const link of l.l)s+=cldLink(link,names);
 for(const node of l.n)s+=cldNode(node);
 for(const loop of l.loops)s+=cldLoop(loop);
 return s;
}
let drawn=null;
function renderCld(p){
 if(drawn===p.mode)return;drawn=p.mode;
 const svg=$("systemCld");svg.innerHTML=cld(p.mode);svg.dataset.mode=p.mode;
 svg.setAttribute('aria-label',E.MODES[p.mode].label+' causal loop diagram');
 for(const mark of svg.querySelectorAll('.cld-delay')){
  const path=mark.parentNode.querySelector('.cld-link'),len=path.getTotalLength(),at=len*Number(mark.dataset.fraction),pos=path.getPointAtLength(at),next=path.getPointAtLength(Math.min(len,at+1));
  mark.setAttribute('transform','translate('+pos.x+' '+pos.y+') rotate('+Math.atan2(next.y-pos.y,next.x-pos.x)*180/Math.PI+')');
 }
 $('cldCondition').hidden=!['logistic','growthOsc','collapse'].includes(p.mode);
}

function renderMath(p,s){
 const X=mi('X'),r=mi('r'),G=mi('G'),K=mi('K'),A=mi('A'),P=mi('P'),F=mi('F'),tau=mi('τ'),alpha=mi('α'),q=mi('q'),K0='<msub>'+K+'<mn>0</mn></msub>',one='<mn>1</mn>',times=mo('×'),minus=mo('−'),eq=mo('='),num=mn;
 const d=v=>frac(group(mi('d'),v),group(mi('d'),mi('t'))),lines=[],values=[];
 function add(v,rhs,value){lines.push(group(d(v),eq,rhs));values.push(group(d(v),eq,'<mstyle class="math-result">'+num(value)+'</mstyle>'));}
 const logistic=group(r,X,paren(group(one,minus,frac(X,K))));
 switch(p.mode){case 'growth':add(X,group(r,X),s.dX);break;case 'goal':add(X,group(r,paren(group(G,minus,X))),s.dX);break;case 'logistic':add(X,logistic,s.dX);break;case 'oscillation':add(X,F,s.dX);add(P,frac(group(X,minus,P),tau),s.dP);add(F,frac(group(frac(group('<mn>2</mn>',alpha,paren(group(G,minus,P))),tau),minus,F),tau),s.dF);break;case 'growthOsc':add(X,group(r,X,A),s.dX);add(A,frac(group(one,minus,frac(X,K),minus,A),tau),s.dA);break;case 'collapse':add(X,logistic,s.dX);add(K,group(minus,frac(group(q,X,K),K0)),s.dK);break;}
 const table=items=>math('<mtable columnalign="left" rowspacing=".3em">'+items.map(v=>'<mtr><mtd>'+v+'</mtd></mtr>').join('')+'</mtable>');
 $('equation').innerHTML=table(lines);$('substitution').innerHTML=table(values);
 if(p.mode==='growth')$('substitution').innerHTML=math(group(d(X),eq,num(p.rate),times,num(s.X),eq,num(s.dX)));
 if(p.mode==='goal')$('substitution').innerHTML=math(group(d(X),eq,num(p.rate),times,paren(group(num(p.target),minus,num(s.X))),eq,num(s.dX)));
 if(p.mode==='logistic')$('substitution').innerHTML=math(group(d(X),eq,num(p.rate),times,num(s.X),times,paren(group(one,minus,frac(num(s.X),num(p.target)))),eq,num(s.dX)));
}

const commonGuide={X:['System Level','Amount currently accumulated in the main stock.','units'],t:['Time','Independent simulation time.','time'],'dX/dt':['Net rate of change','Change in system level per unit of time.','units / time'],r:['Growth Rate Multiplier','Fraction of the current stock added per unit time before capacity effects.','1 / time'],G:['Goal','Desired system level.','units'],K:['Carrying Capacity','Level that the available resources can support.','units'],A:['Resource Adequacy','Delayed dimensionless resource sufficiency; can become negative after overshoot.','dimensionless'],P:['Perceived Level','Lagged observation of the system level.','units'],F:['Corrective Action','Signed rate state that changes the main stock.','units / time'],τ:['Delay','Time constant of a first-order adjustment.','time'],α:['Correction Strength','Dimensionless strength of the corrective response.','dimensionless'],q:['Erosion Rate','Capacity loss coefficient at a system level equal to initial capacity.','1 / time'],'K₀':['Initial Carrying Capacity','Capacity at the beginning of the run.','units']};
const guides={
growth:{meaning:'Net growth equals current system level multiplied by the growth rate multiplier.',terms:['X','r','t','dX/dt'],extra:[['rX','Net Growth Rate','The stock multiplied by the fractional growth rate.','units / time']]},
goal:{meaning:'Corrective action closes the gap between the goal and the system level.',terms:['X','r','G','t','dX/dt'],extra:[['G − X','Gap','Positive below the goal; negative above it.','units'],['r(G − X)','Corrective Action','Adjustment rate times the remaining gap.','units / time']]},
logistic:{meaning:'Reinforcing growth is limited by resource adequacy; net growth becomes zero at carrying capacity.',terms:['X','r','K','t','dX/dt'],extra:[['rX','Unconstrained growth','Growth before resource constraints.','units / time'],['1 − X/K','Resource Adequacy','Dimensionless capacity factor, negative above K.','dimensionless'],['rX(1 − X/K)','Net Growth Rate','Unconstrained growth multiplied by resource adequacy.','units / time']]},
oscillation:{meaning:'The system reacts to a perceived gap, with perception and corrective-action delays. The response can overshoot the goal.',terms:['X','P','F','G','α','τ','t','dX/dt'],extra:[['G − P','Perceived Gap','Goal minus perceived system level.','units'],['(X − P)/τ','Perception Change','Speed at which perceived level catches up with reality.','units / time'],['2α(G − P)/τ','Desired Corrective Action','Desired signed correction; 2 is a fixed model coefficient.','units / time'],['dF/dt','Action Change','Rate at which actual corrective action approaches the desired correction.','units / time²']]},
growthOsc:{meaning:'Growth responds to delayed resource adequacy, so the stock can overshoot and oscillate around capacity.',terms:['X','r','K','A','τ','t','dX/dt'],extra:[['rXA','Net Growth Rate','Growth multiplied by the current delayed adequacy.','units / time'],['1 − X/K','Instantaneous Adequacy','Resource adequacy implied by the current stock and capacity.','dimensionless'],['dA/dt','Adequacy Change','Adjustment from current adequacy toward instantaneous adequacy.','1 / time']]},
collapse:{meaning:'Growth consumes capacity. Falling carrying capacity can make net growth negative and cause collapse.',terms:['X','r','K','K₀','q','t','dX/dt'],extra:[['1 − X/K','Resource Adequacy','Capacity factor with a changing capacity.','dimensionless'],['rX(1 − X/K)','Net Growth Rate','Signed growth under current resource constraints.','units / time'],['qXK/K₀','Capacity Erosion','Positive magnitude of the capacity loss rate.','units / time'],['dK/dt','Capacity Change','Negative of capacity erosion.','units / time']]}
};
function updateGuideLive(){const s=inspection===null?rows.at(-1):rows[inspection];$('guideLive').textContent='At t = '+fmt(s.t)+': X = '+fmt(s.X)+' units; dX/dt = '+fmt(s.flow)+' units/time. '+(s.flow>0?'The system level is increasing.':s.flow<0?'The system level is decreasing.':'The system level is momentarily unchanged.');}
function renderGuide(){updateGuideLive();const g=guides[p.mode];$('guideTitle').textContent=E.MODES[p.mode].label+' · Equation guide';$('guideMeaning').textContent=g.meaning+(['logistic','growthOsc','collapse'].includes(p.mode)?' In the CLD, relative net growth rate g = r × resource adequacy; ± marks the state-dependent effect of X on net growth at fixed g. R* reinforces when g > 0.':'')+(['oscillation','growthOsc'].includes(p.mode)?' Ⅱ marks a modeled delay.':'');const terms=$('guideTerms');terms.replaceChildren();const items=g.terms.map(k=>[k,...(k==='r'&&p.mode==='goal'?['Adjustment Rate','Fraction of the gap corrected per unit time.','1 / time']:commonGuide[k])]).concat(g.extra);for(const [symbol,name,desc,unit] of items){const row=document.createElement('div');row.className='guide-term';const b=document.createElement('strong');b.textContent=symbol;const body=document.createElement('div'),title=document.createElement('b'),d=document.createElement('p'),u=document.createElement('small');title.textContent=name;d.textContent=desc;u.textContent=unit;body.append(title,d,u);row.append(b,body);terms.append(row);}}

function render(){const r=inspection===null?rows.at(-1):rows[inspection],x=r.X,f=r.flow, liveP=p;const pView={...liveP,rate:r.rate,target:r.target,delay:r.delay,erosion:r.erosion};
const n=fmt;renderMath(pView,r);if($("equationGuide").open)updateGuideLive();
$("xValue").textContent=n(x);$("fValue").textContent=(f>0?"+":"")+n(f);$("stockLiveState").dataset.direction=f>0?"inflow":f<0?"outflow":"steady";$("aValue").textContent=(r.accumulated>0?"+":"")+n(r.accumulated);$("time").textContent=r.t.toFixed(2)+" / "+E.FINAL;$("progress").value=rows.at(-1).t;$("inspectTime").max=rows.length-1;$("inspectTime").value=inspection===null?rows.length-1:inspection;$("inspectLabel").textContent=inspection===null?"LIVE · Latest state":"HISTORY · Read-only state";$("areaNote").textContent="Net change: "+n(r.accumulated)+" units";
$("events").replaceChildren(...(events.length?events.map(e=>{const li=document.createElement("li");li.textContent="t="+n(e.t)+": "+e.k+" "+n(e.old)+" → "+n(e.v);return li}):[Object.assign(document.createElement("li"),{textContent:"No interventions yet."})]));renderCld(pView);plot("stockChart","X");plot("rateChart","flow");buttons();}
try{document.documentElement.dataset.theme=localStorage.getItem("sdexplorer-theme")==="dark"?"dark":"light"}catch{}
$("themeToggle").onclick=()=>{const t=document.documentElement.dataset.theme==="dark"?"light":"dark";document.documentElement.dataset.theme=t;try{localStorage.setItem("sdexplorer-theme",t)}catch{}};
$("mode").innerHTML=Object.entries(E.MODES).map(([k,v])=>'<option value="'+k+'">'+v.label+'</option>').join("");$("mode").value=p.mode;
const behaviorInfo={"growth":{"title":"Exponential Growth","description":"Explore how reinforcing feedback generates accelerating growth. Change the initial system level and fractional growth rate, and compare trajectories."},"goal":{"title":"Goal-Seeking","description":"Discover how balancing feedback closes the gap between the current system level and a desired goal. Experiment with the adjustment rate and target."},"logistic":{"title":"S-Shaped Growth","description":"Investigate how reinforcing growth slows as resources become limited. Adjust carrying capacity and growth rate to explore the transition toward saturation."},"oscillation":{"title":"Oscillation","description":"Explore how delays in perception and corrective action can produce oscillations around a goal. Compare the effects of delay and correction strength."},"growthOsc":{"title":"Growth with Oscillation","description":"Investigate how delayed resource feedback allows growth to overshoot carrying capacity and oscillate. Experiment with growth and perception delays."},"collapse":{"title":"Overshoot and Collapse","description":"Discover how growth erodes carrying capacity and can lead to decline after overshoot. Compare the effects of growth and capacity erosion."}};
if(dedicated){const info=behaviorInfo[dedicated];$("workspaceTitle").textContent=info.title;$("workspaceDescription").textContent=info.description;document.title="System Dynamics Lab | "+info.title;$("mode").disabled=true;}
$("mode").onchange=()=>{p=E.defaults($("mode").value);$("scenarioStatus").textContent="";controls();renderScenarios();reset();};
$("play").onclick=()=>{if(timer!==null||rows.at(-1).t>=E.FINAL)return;inspection=null;render();timer=setInterval(()=>tick(Number($("speed").value)*2),100);buttons()}; // 1× advances one simulation unit per wall-clock second
$("pause").onclick=stop;$("step").onclick=()=>tick();$("reset").onclick=reset;$("tangent").onchange=render;
$("csv").onclick=()=>{const keys=["t","X","flow","inflow","outflow","accumulated","P","F","A","K","dP","dF","dA","dK","rate","target","delay","erosion"];const csv=keys.join(",")+"\n"+rows.map(r=>keys.map(k=>r[k]).join(",")).join("\n");const url=URL.createObjectURL(new Blob([csv],{type:"text/csv"})),a=document.createElement("a");a.href=url;a.download=p.mode+"-experiment.csv";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
$("inspectTime").oninput=ev=>{stop();const i=Number(ev.target.value);inspection=i===rows.length-1?null:i;render()};
$("returnLive").onclick=()=>{inspection=null;render()};
$("restoreDefaults").onclick=()=>{p=E.defaults(p.mode);controls();reset()};
$("saveScenario").onclick=saveScenario;
$("newScenario").onclick=()=>{reset();$("scenarioStatus").textContent="New run started. Saved scenarios retained.";};
$("clearScenarios").onclick=()=>{saved().splice(0);$("scenarioStatus").textContent="Saved runs cleared for this behavior.";renderScenarios();render();};
$("openGuide").onclick=()=>{renderGuide();$("equationGuide").showModal();};
$("closeGuide").onclick=()=> $("equationGuide").close();
renderScenarios();controls();reset();
})();
