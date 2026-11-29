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
const defs=id=>'<defs><marker id="'+id+'-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10Z" fill="var(--accent)"/></marker></defs>';
const layouts={
growth:{
 nodes:[['X',145,220,'System Level',180],['F',615,220,'Net Growth Rate',190],['r',380,65,'Growth Rate Multiplier (r)',220]],
 links:[
 ['X','F','+','M235 201 C300 95 460 95 525 201',380,132],
 ['F','X','+','M525 239 C460 345 300 345 235 239',380,310],
 ['r','F','+','M490 65 C550 70 590 120 595 190',545,110]
 ],loops:[['R',380,220]]
},
goal:{
 nodes:[['X',145,180,'System Level',180],['gap',615,180,'Gap',150],['G',380,60,'Goal (G)',170],['F',380,360,'Corrective Action',190]],
 links:[
 ['X','gap','−','M235 162 C300 72 460 72 525 162',380,105],
 ['G','gap','+','M465 60 C545 60 590 100 595 152',545,85],
 ['gap','F','+','M595 208 C575 285 510 330 475 342',535,290],
 ['F','X','+','M285 342 C225 330 165 285 145 208',220,290]
 ],loops:[['B',380,215]]
},
logistic:{
 nodes:[['X',145,190,'System Level',180],['F',615,190,'Net Growth Rate',190],['A',380,360,'Resource Adequacy',190],['K',380,65,'Carrying Capacity (K)',200],['r',620,65,'Growth Rate (r)',170]],
 links:[
 ['X','F','+','M235 170 C300 75 460 75 525 170',380,110],
 ['F','X','+','M525 210 C470 295 290 295 235 210',380,280],
 ['X','A','−','M190 215 C230 280 280 315 320 335',260,295],
 ['A','F','+','M475 335 C520 310 555 265 570 215',500,295],
 ['K','A','+','M285 65 C40 65 40 355 285 355',40,210],
 ['r','F','+','M620 92 V162',645,125]
 ],loops:[['R',380,185],['B',380,255]]
},
oscillation:{
 nodes:[['X',145,220,'System Level',180],['P',380,65,'Perceived Level',180],['gap',615,220,'Perceived Gap',180],['G',615,65,'Goal (G)',160],['F',380,380,'Corrective Action',190]],
 links:[
 ['X','P','+','M235 200 C250 105 270 70 290 65',255,145,[295,105]],
 ['P','gap','−','M470 65 C550 70 590 130 585 192',535,105],
 ['G','gap','+','M615 97 V192',645,145],
 ['gap','F','+','M585 248 C555 320 485 345 430 355',520,315,[495,335]],
 ['F','X','+','M285 380 C235 365 185 315 165 248',240,315]
 ],loops:[['B',380,220]]
},
growthOsc:{
 nodes:[['X',145,190,'System Level',180],['F',615,190,'Net Growth Rate',190],['A',380,360,'Resource Adequacy',190],['K',380,65,'Carrying Capacity (K)',200],['r',620,65,'Growth Rate (r)',170]],
 links:[
 ['X','F','+','M235 170 C300 75 460 75 525 170',380,110],
 ['F','X','+','M525 210 C470 295 290 295 235 210',380,280],
 ['X','A','−','M190 215 C230 280 290 320 340 338',260,295,[300,315]],
 ['A','F','+','M475 335 C520 310 555 265 570 215',500,295],
 ['K','A','+','M285 65 C40 65 40 355 285 355',45,210],
 ['r','F','+','M620 92 V162',645,125]
 ],loops:[['R',380,185],['B',380,255]]
},
collapse:{
 nodes:[['X',145,150,'System Level',180],['F',615,150,'Net Growth Rate',190],['A',380,270,'Resource Adequacy',190],['D',145,370,'Capacity Erosion',190],['K',615,370,'Carrying Capacity',190]],
 links:[
 ['X','F','+','M235 130 C300 45 460 45 525 130',380,75],
 ['F','X','+','M525 170 C460 235 300 235 235 170',380,215],
 ['X','A','−','M205 175 C245 215 285 245 320 245',270,225],
 ['A','F','+','M475 260 C500 245 535 215 555 175',500,225],
 ['X','D','+','M145 178 V342',170,255],
 ['D','K','−','M240 390 C320 450 440 450 520 390',380,435],
 ['K','A','+','M520 350 C500 320 485 300 475 285',500,325],
 ['K','D','+','M520 380 C450 300 310 300 240 350',380,315]
 ],loops:[['R',380,125],['B₁',380,184],['B₂',260,310],['B₃',380,365]]
}
};
function scaleCldY(y){return y*.68;}
function scaleCldPath(d){
 return d.replace(/([MCV])([^A-Za-z]*)/g,(match,command,coords)=>{
  let i=0;
  return command+coords.replace(/-?\d+(?:\.\d+)?/g,n=>{
   const scaled=(command==='V'||i%2===1)?Number(n)*.68:Number(n);i++;return String(scaled);
  });
 });
}
function cldNode(n){
 const [id,x,rawY,label,w=180]=n,lines=label.split('|'),h=lines.length>1?58:50,y=scaleCldY(rawY);
 const startY=y-((lines.length-1)*8)+5;
 return '<g class="cld-variable" data-node="'+id+'"><rect x="'+(x-w/2)+'" y="'+(y-h/2)+'" width="'+w+'" height="'+h+'" rx="13" class="cld-node-bg"/><text x="'+x+'" y="'+startY+'" text-anchor="middle" class="cld-node-label">'+lines.map((line,i)=>'<tspan x="'+x+'" dy="'+(i===0?0:16)+'">'+esc(line)+'</tspan>').join('')+'</text></g>';
}
function cldLink(link){
 const [from,to,sign,d,sx,rawY,delay]=link,y=scaleCldY(rawY),path=scaleCldPath(d);
 return '<g class="cld-link-group"><path d="'+path+'" class="cld-link" marker-end="url(#cld-arrow)"><title>'+esc(from)+' influences '+esc(to)+' ('+sign+')</title></path><path d="'+path+'" class="pilot-motion causal-motion"/><g class="cld-polarity" transform="translate('+sx+' '+y+')"><circle r="11"/><text y="5" text-anchor="middle">'+sign+'</text></g>'+(delay?'<g class="cld-delay" transform="translate('+delay[0]+' '+scaleCldY(delay[1])+')"><rect x="-12" y="-10" width="24" height="20" rx="7"/><text y="5" text-anchor="middle">Ⅱ</text></g>':'')+'</g>';
}
function cldLoop(loop){
 const [label,x,rawY]=loop,y=scaleCldY(rawY);
 return '<g class="cld-loop" transform="translate('+x+' '+y+')"><circle r="20"/><text y="5" text-anchor="middle">'+label+'</text></g>';
}
function cld(mode){
 const l=layouts[mode];let s=defs('cld');
 for(const link of l.links)s+=cldLink(link);
 for(const node of l.nodes)s+=cldNode(node);
 for(const loop of l.loops)s+=cldLoop(loop);
 return s;
}
let drawn=null;
function renderCld(p){if(drawn!==p.mode){drawn=p.mode;$("systemCld").innerHTML=cld(p.mode);$("systemCld").setAttribute("data-mode",p.mode);}}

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
$("events").replaceChildren(...(events.length?events.map(e=>{const li=document.createElement("li");li.textContent="t="+n(e.t)+": "+e.k+" "+n(e.old)+" → "+n(e.v);return li}):[Object.assign(document.createElement("li"),{textContent:"No interventions yet."})]));renderCld(pView);plot("stockChart","X");plot("rateChart","flow");buttons();}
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
