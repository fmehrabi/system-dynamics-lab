(function app(){
'use strict';
const E=window.SDExplorerEngine,$=id=>document.getElementById(id), fmt=v=>Math.abs(v)>=10000?v.toExponential(2):v.toFixed(2);
let p=E.defaults("growth"),rows=[],events=[],timer=null,inspection=null;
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
const layouts={
 growth:{n:[['X',390,145,'System Level'],['F',130,145,'Net Growth Rate']],l:[
 ['X','F','+','M390 121 C390 10 130 10 130 121',155,72],
 ['F','X','+','M130 169 C130 280 390 280 390 169',365,223]],loops:[['R',260,145]]},
 goal:{n:[['X',120,75,'System Level'],['gap',385,75,'Gap'],['F',260,244,'Corrective Action'],['G',400,170,'Goal']],l:[
 ['X','gap','−','M192 67 C250 13 310 13 385 50',349,35],
 ['gap','F','+','M355 99 C300 125 283 170 280 220',296,195],
 ['F','X','+','M188 239 C70 222 48 130 105 99',64,133],
 ['G','gap','+','M417 146 Q435 111 420 99',442,118]],loops:[['B',248,145]]},
 logistic:{n:[['X',120,91,'System Level'],['F',400,91,'Net Growth Rate'],['A',260,234,'Resource Adequacy'],['K',430,234,'Carrying Capacity']],l:[
 ['X','F','±','M120 67 C120 2 400 2 400 67',365,27],
 ['F','X','+','M400 115 C400 160 120 160 120 115',151,144],
 ['X','A','−','M102 115 C61 182 112 232 181 234',150,219],
 ['A','F','+','M300 210 C331 187 392 170 417 115',398,164],
 ['K','A','+','M430 258 C430 284 260 284 260 258',291,282]],loops:[['R*',260,91],['B',260,175]]},
 oscillation:{n:[['X',105,55,'System Level'],['P',370,55,'Perceived Level'],['gap',405,158,'Gap'],['F',205,242,'Corrective Action'],['G',110,159,'Goal']],l:[
 ['X','P','+','M105 31 C140 0 320 0 370 31',335,17,true],
 ['P','gap','−','M405 79 Q478 110 430 134',470,108],
 ['gap','F','+','M405 182 C390 235 330 242 283 242',318,224,true],
 ['F','X','+','M127 242 C18 233 14 104 70 79',34,113],
 ['G','gap','+','M188 159 H327',307,148]],loops:[['B',260,102]]},
 growthOsc:{n:[['X',120,91,'System Level'],['F',400,91,'Net Growth Rate'],['A',260,234,'Resource Adequacy'],['K',430,234,'Carrying Capacity']],l:[
 ['X','F','±','M120 67 C120 2 400 2 400 67',365,27],
 ['F','X','+','M400 115 C400 160 120 160 120 115',151,144],
 ['X','A','−','M102 115 C61 182 112 232 181 234',150,219,true],
 ['A','F','+','M300 210 C331 187 392 170 417 115',398,164],
 ['K','A','+','M430 258 C430 284 260 284 260 258',291,282,true]],loops:[['R*',260,91],['B',260,175]]},
 collapse:{n:[['X',125,61,'System Level'],['F',390,61,'Net Growth Rate'],['D',86,169,'Capacity Erosion'],['K',170,254,'Carrying Capacity'],['A',415,214,'Resource Adequacy']],l:[
 ['X','F','±','M125 37 C165 1 350 1 390 37',352,19],
 ['F','X','+','M390 85 C350 132 165 132 125 85',160,115],
 ['X','D','+','M76 85 Q21 115 65 145',35,128],
 ['D','K','−','M86 193 Q64 254 92 254',65,232],
 ['K','A','+','M248 254 Q350 275 395 238',365,265],
 ['X','A','−','M155 85 Q228 145 337 203',306,174],
 ['A','F','+','M450 190 Q513 125 421 85',485,132],
 ['K','D','+','M164 230 Q195 202 145 193',190,209]],loops:[['R*',260,60],['B₁',300,145],['B₂',255,211],['B₃',109,219]]}
};
const defs=id=>'<defs><marker id="'+id+'-arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10Z" fill="var(--accent)"/></marker><marker id="'+id+'-dep" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10Z" fill="var(--muted-ink)"/></marker></defs>';
function node(k,x,y,label,type='',w=150,h=42){return '<rect x="'+(x-w/2)+'" y="'+(y-h/2)+'" width="'+w+'" height="'+h+'" rx="7" class="pilot-'+(type||'node')+'"/><text x="'+x+'" y="'+(y-4)+'" text-anchor="middle" class="pilot-label">'+esc(label)+'</text><text x="'+x+'" y="'+(y+13)+'" text-anchor="middle" class="pilot-value" data-value="'+k+'"/>';}
function edge(d,kind,id,sign='',sx=0,sy=0,delay=false,key=''){const cls=kind==='flow'?'pilot-pipe':kind==='causal'?'pilot-causal':'pilot-dependency',motion=kind==='flow'?'flow-motion':kind==='causal'?'causal-motion':'dependency-motion';return '<g'+(key?' data-flow="'+key+'"':'')+'><path d="'+d+'" class="'+cls+'" marker-end="url(#'+id+'-'+(kind==='dependency'?'dep':'arr')+')"/><path d="'+d+'" class="pilot-motion '+motion+'"/>'+(sign?'<text x="'+sx+'" y="'+sy+'" class="pilot-polarity" text-anchor="middle">'+sign+(delay?' Ⅱ':'')+'</text>':'')+'</g>';}
function cld(mode){const l=layouts[mode];let s=defs('cld');for(const [from,to,sign,d,sx,sy,delay] of l.l){s+=edge(d,'causal','cld',sign,sx,sy,delay);}
for(const [k,x,y,label] of l.n){s+='<g class="cld-variable"><rect x="'+(x-78)+'" y="'+(y-24)+'" width="156" height="48" rx="12" class="cld-label-bg"/><text x="'+x+'" y="'+(y-3)+'" text-anchor="middle" class="cld-name">'+esc(label)+'</text><text x="'+x+'" y="'+(y+14)+'" text-anchor="middle" class="cld-number" data-value="'+k+'"/></g>';}
for(const [label,x,y] of l.loops)s+='<g class="cld-loop"><path d="M'+(x+13)+' '+(y-12)+' A18 18 0 1 1 '+(x+17)+' '+(y+5)+'" class="cld-loop-ring"/><path d="M'+(x+17)+' '+(y+5)+' l-6 4 1 -8z" class="cld-loop-tip"/><text x="'+x+'" y="'+(y+5)+'" text-anchor="middle" class="cld-loop-letter">'+label+'</text></g>';return s;}
function cloud(x,y){return '<path class="pilot-cloud" d="M'+(x-14)+' '+(y+6)+' q-8 -7 0 -13 q3 -10 12 -6 q8 -8 15 2 q12 -1 10 11 q0 6 -6 6z"/>';}
function pipe(k,y,label,rateLabel){return cloud(25,y)+'<path d="M45 '+y+' H342" class="pilot-pipe-base"/>'+edge('M45 '+y+' H342','flow','sfd','',0,0,false,k+'In')+edge('M342 '+y+' H45','flow','sfd','',0,0,false,k+'Out')+'<circle cx="210" cy="'+y+'" r="9" class="pilot-valve"/><path d="M205 '+(y-5)+'l10 10m0 -10l-10 10" stroke="var(--accent)" stroke-width="1.4"/><text x="210" y="'+(y+23)+'" class="pilot-label" text-anchor="middle">'+esc(rateLabel)+'</text><text x="210" y="'+(y+37)+'" class="pilot-value" text-anchor="middle" data-value="d'+k+'"/>'+node(k,420,y,label,'stock',150,42);}
function dep(d){return edge(d,'dependency','sfd');}
function sfd(mode){let s=defs('sfd');switch(mode){
case 'growth':return s+pipe('X',145,'System Level','Net Growth Rate')+dep('M210 64V133')+dep('M420 122 Q420 71 220 133')+node('r',210,42,'Growth Rate Multiplier','parameter',190);
case 'goal':return s+pipe('X',145,'System Level','Corrective Action')+dep('M420 122 Q420 40 260 52')+dep('M114 52H183')+dep('M260 74 Q260 113 215 134')+dep('M110 238 Q110 170 200 145')+node('G',75,52,'Goal','parameter',100)+node('gap',260,52,'Gap','',150)+node('r',110,238,'Adjustment Rate','parameter',155);
case 'logistic':return s+pipe('X',145,'System Level','Net Growth Rate')+dep('M420 167 Q420 245 220 156')+dep('M420 122 Q420 52 335 52')+dep('M135 52H185')+dep('M260 74V111 Q260 130 220 139')+dep('M110 238 Q110 175 200 145')+node('K',85,52,'Carrying Capacity','parameter',135)+node('A',260,52,'Resource Adequacy','',150)+node('r',110,238,'Growth Multiplier','parameter',155);
case 'oscillation':return s+pipe('X',46,'System Level','Corrective Action')+pipe('P',137,'Perceived Level','Perception Change')+pipe('F',228,'Corrective Action','Action Change')+dep('M345 137 Q280 113 220 127')+dep('M345 228 Q280 204 220 218')+node('r',78,263,'Correction Strength','parameter',135,34)+dep('M145 263 Q165 228 201 228')+dep('M420 68 Q410 110 220 126')+dep('M420 159 Q410 203 220 217')+dep('M420 207 Q510 94 220 34')+node('G',78,91,'Goal','parameter',125,30)+node('tau',78,182,'Delay','parameter',125,30)+dep('M140 91 Q160 100 204 218')+dep('M140 182 Q150 140 200 137')+dep('M140 182 Q150 210 200 228');
case 'growthOsc':return s+pipe('X',61,'System Level','Net Growth Rate')+pipe('A',196,'Resource Adequacy','Adequacy Change')+dep('M345 61 Q280 35 220 51')+dep('M345 196 Q280 170 220 186')+dep('M420 83 Q400 140 220 185')+dep('M420 175 Q500 105 220 49')+node('K',85,126,'Carrying Capacity','parameter',145)+node('r',268,126,'Growth Multiplier','parameter',145)+node('tau',85,260,'Perception Delay','parameter',145)+dep('M85 148 Q85 185 200 196')+dep('M268 104 Q268 77 220 63')+dep('M85 238 Q85 210 200 196');
case 'collapse':return s+pipe('X',61,'System Level','Net Growth Rate')+pipe('K',196,'Carrying Capacity','Capacity Change')+dep('M345 61 Q280 35 220 51')+node('K0',420,260,'Initial Capacity','parameter',145,34)+dep('M347 260 Q270 258 220 207')+node('A',420,126,'Resource Adequacy','',150)+node('r',82,126,'Growth Multiplier','parameter',145)+node('q',85,260,'Erosion Rate','parameter',145)+dep('M420 83V104')+dep('M420 175V148')+dep('M345 126 Q260 126 220 69')+dep('M82 104 Q100 61 200 61')+dep('M420 83 Q320 149 220 185')+dep('M345 196 Q290 160 220 185')+dep('M85 238 Q85 196 200 196');
}}
let drawn=null;
function renderDiagrams(p,r){if(drawn!==p.mode){drawn=p.mode;const diagram=$("systemSfd");diagram.innerHTML=sfd(p.mode);const first=diagram.querySelector('defs').nextSibling;for(const g of Array.from(diagram.querySelectorAll('g')).filter(g=>g.querySelector('.pilot-dependency')))diagram.insertBefore(g,first);$("systemCld").innerHTML=cld(p.mode);}
const v={...r,F:p.mode==='oscillation'?r.F:r.flow,G:p.target,K0:p.target,K:p.mode==='collapse'?r.K:p.target,A:p.mode==='growthOsc'?r.A:1-r.X/(p.mode==='collapse'?r.K:p.target),D:-r.dK,gap:p.target-(p.mode==='oscillation'?r.P:r.X),r:p.rate,tau:p.delay,q:p.erosion};
for(const el of document.querySelectorAll('[data-value]'))el.textContent=fmt(v[el.dataset.value]);
for(const el of document.querySelectorAll('[data-flow]')){const k=el.dataset.flow, val=r['d'+k[0]];el.classList.toggle('inactive-flow',k.endsWith('In')?val<=1e-9:val>=-1e-9);}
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
function renderGuide(){updateGuideLive();const g=guides[p.mode];$('guideTitle').textContent=E.MODES[p.mode].label+' · Equation guide';$('guideMeaning').textContent=g.meaning+(['logistic','growthOsc','collapse'].includes(p.mode)?' In the CLD, ± marks a state-dependent link; R* is reinforcing in the positive-adequacy regime.':'')+(['oscillation','growthOsc'].includes(p.mode)?' Ⅱ marks a modeled delay.':'');const terms=$('guideTerms');terms.replaceChildren();const items=g.terms.map(k=>[k,...(k==='r'&&p.mode==='goal'?['Adjustment Rate','Fraction of the gap corrected per unit time.','1 / time']:commonGuide[k])]).concat(g.extra);for(const [symbol,name,desc,unit] of items){const row=document.createElement('div');row.className='guide-term';const b=document.createElement('strong');b.textContent=symbol;const body=document.createElement('div'),title=document.createElement('b'),d=document.createElement('p'),u=document.createElement('small');title.textContent=name;d.textContent=desc;u.textContent=unit;body.append(title,d,u);row.append(b,body);terms.append(row);}}

function render(){const r=inspection===null?rows.at(-1):rows[inspection],x=r.X,f=r.flow, liveP=p;const pView={...liveP,rate:r.rate,target:r.target,delay:r.delay,erosion:r.erosion};
const n=fmt;renderMath(pView,r);if($("equationGuide").open)updateGuideLive();
$("xValue").textContent=n(x);$("fValue").textContent=(f>0?"+":"")+n(f);$("stockLiveState").dataset.direction=f>0?"inflow":f<0?"outflow":"steady";$("aValue").textContent=(r.accumulated>0?"+":"")+n(r.accumulated);$("time").textContent=r.t.toFixed(2)+" / "+E.FINAL;$("progress").value=rows.at(-1).t;$("inspectTime").max=rows.length-1;$("inspectTime").value=inspection===null?rows.length-1:inspection;$("inspectLabel").textContent=inspection===null?"LIVE · Latest state":"HISTORY · Read-only state";$("areaNote").textContent="Net change: "+n(r.accumulated)+" units";
$("events").replaceChildren(...(events.length?events.map(e=>{const li=document.createElement("li");li.textContent="t="+n(e.t)+": "+e.k+" "+n(e.old)+" → "+n(e.v);return li}):[Object.assign(document.createElement("li"),{textContent:"No interventions yet."})]));renderDiagrams(pView,r);plot("stockChart","X");plot("rateChart","flow");buttons();}
try{document.documentElement.dataset.theme=localStorage.getItem("sdexplorer-theme")==="dark"?"dark":"light"}catch{}
$("themeToggle").onclick=()=>{const t=document.documentElement.dataset.theme==="dark"?"light":"dark";document.documentElement.dataset.theme=t;try{localStorage.setItem("sdexplorer-theme",t)}catch{}};
$("mode").innerHTML=Object.entries(E.MODES).map(([k,v])=>'<option value="'+k+'">'+v.label+'</option>').join("");$("mode").value=p.mode;$("mode").onchange=()=>{p=E.defaults($("mode").value);$("scenarioStatus").textContent="";controls();renderScenarios();reset();};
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
