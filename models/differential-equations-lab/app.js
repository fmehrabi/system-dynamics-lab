(function app(){
'use strict';
const E=window.SDExplorerEngine,$=id=>document.getElementById(id), fmt=v=>Math.abs(v)>=10000?v.toExponential(2):v.toFixed(2);
let p={...E.DEFAULTS,mode:"growth"},rows=[],events=[],timer=null,inspection=null;
const definitions={initial:["Initial stock","units",1,150,1],rate:["Fractional rate r","1 / time",.02,.4,.01],target:["Target G / capacity K","units",20,150,1],constant:["Constant inflow c","units / time",0,10,.5]};
const active=()=>p.mode==="linear"?["initial","constant"]:["initial","rate",...(["goal","logistic"].includes(p.mode)?["target"]:[])];
function stop(){if(timer!==null)clearInterval(timer);timer=null;buttons();}
function buttons(){document.body.classList.toggle("simulation-running",timer!==null&&inspection===null);const past=inspection!==null;$("play").disabled=timer!==null||rows.at(-1)?.t>=E.FINAL;$("pause").disabled=timer===null;$("step").disabled=timer!==null||rows.at(-1)?.t>=E.FINAL||past;$("returnLive").disabled=!past;$("inspectTime").disabled=timer!==null;for(const k of active())if($("p-"+k))$("p-"+k).disabled=past;}
function reset(){inspection=null;stop();rows=[E.row(0,p.initial,p,p.initial)];events=[];render();}
function controls(){$("controls").innerHTML=active().map(k=>{const [defaultLabel,unit,min,max,step]=definitions[k];const label=p.mode==="growth"?(k==="initial"?"Initial System Level (X₀)":k==="rate"?"Growth Rate Multiplier (r)":defaultLabel):defaultLabel;return '<div class="control-item"><div class="control-top"><label class="control-label" for="p-'+k+'"><strong>'+label+'</strong><small>'+unit+'</small></label><output id="v-'+k+'">'+fmt(p[k])+'</output></div><input type="range" id="p-'+k+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+p[k]+'"><div class="range-minmax"><span>'+min+'</span><span>'+max+'</span></div></div>'}).join("");for(const k of active())$("p-"+k).oninput=ev=>{const v=Number(ev.target.value);if(v===p[k])return;const old=p[k];p={...p,[k]:v};$("v-"+k).textContent=fmt(v);if(k==="initial"){reset();return}const current=rows.at(-1);if(current.t>0){const entry={t:current.t,k,old,v,before:current.flow,after:E.rate(p,current.X)};const last=events.at(-1);if(last&&last.t===entry.t&&last.k===k){last.v=v;last.after=entry.after}else events.push(entry)}rows[rows.length-1]=E.row(current.t,current.X,p,p.initial);render();};}
function tick(n=1){for(let i=0;i<n&&rows.at(-1).t<E.FINAL;i++)rows.push(E.advance(rows.at(-1),p,p.initial));if(rows.at(-1).t>=E.FINAL)stop();render();}
function plot(id,key){const isRate=key==="flow",W=540,H=isRate?170:230,L=58,R=15,T=12,B=29,w=W-L-R,h=H-T-B;const data=rows,cur=inspection===null?data.at(-1):data[inspection],hasTarget=!isRate&&["goal","logistic"].includes(p.mode);
let a=[0,...data.map(r=>r[key])];if(hasTarget)a.push(...data.map(r=>r.target),...events.filter(e=>e.k==='target').flatMap(e=>[e.old,e.v]));if(isRate)a.push(...events.flatMap(e=>[e.before,e.after]),...data.slice(1).map((r,i)=>(r.X-data[i].X)/E.DT));let lo=Math.min(...a),hi=Math.max(...a);if(hi===lo)hi=lo+1;const pad=(hi-lo)*.08;hi+=pad;if(lo<0)lo-=pad;
const x=t=>L+t/E.FINAL*w,y=v=>T+(hi-v)/(hi-lo)*h;
const path=(rs,es=[])=>rs.map((r,i)=>{const at=es.filter(e=>e.t===r.t);if(isRate&&i&&at.length)return 'L'+x(r.t).toFixed(2)+','+y(at[0].before).toFixed(2)+' V'+y(r[key]).toFixed(2);return (i?'L':'M')+x(r.t).toFixed(2)+','+y(r[key]).toFixed(2)}).join(' ');
let s='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+W+' '+H+'">';for(let i=0;i<=4;i++){const val=lo+(hi-lo)*i/4,yy=y(val);s+='<path d="M'+L+' '+yy+'H'+(W-R)+'" stroke="var(--chart-grid)"/><text x="'+(L-6)+'" y="'+(yy+4)+'" text-anchor="end" fill="var(--text-muted)" font-size="10">'+fmt(val)+'</text>'}
for(let t=0;t<=20;t+=5)s+='<text x="'+x(t)+'" y="'+(H-10)+'" text-anchor="middle" fill="var(--text-muted)" font-size="10">'+t+'</text>';
s+='<path d="M'+L+' '+T+'V'+(H-B)+'H'+(W-R)+'" fill="none" stroke="var(--muted-ink)"/>';
if(isRate){for(let i=1;i<data.length;i++){const left=data[i-1],right=data[i],f=(right.X-left.X)/E.DT;const top=Math.min(y(0),y(f)),height=Math.abs(y(f)-y(0));s+='<rect x="'+x(left.t)+'" y="'+top+'" width="'+(x(right.t)-x(left.t)+.05)+'" height="'+height+'" fill="'+(f>=0?'var(--accent)':'var(--risk)')+'" opacity=".16"/>'}}
if(hasTarget){let d="M"+x(data[0].t)+","+y(data[0].target);for(let i=1;i<data.length;i++)d+="H"+x(data[i].t)+"V"+y(data[i].target);s+='<path d="'+d+'" fill="none" stroke="var(--risk)" stroke-dasharray="5 4"/>'}
for(const ev of events.filter((e,i)=>i===0||e.t!==events[i-1].t)){s+='<line x1="'+x(ev.t)+'" x2="'+x(ev.t)+'" y1="'+T+'" y2="'+(H-B)+'" stroke="var(--risk)" stroke-opacity=".65" stroke-dasharray="2 5"/><title>Intervention at t='+ev.t+'</title>'}s+='<path d="'+path(data,events)+'" stroke="var(--accent)" stroke-width="2.5" fill="none"/><line x1="'+x(cur.t)+'" x2="'+x(cur.t)+'" y1="'+T+'" y2="'+(H-B)+'" stroke="var(--muted-ink)" stroke-dasharray="3 4"/>';
if(!isRate&&$("tangent").checked){const left=Math.max(0,cur.t-1),right=Math.min(E.FINAL,cur.t+1),cy=t=>y(cur.X+cur.flow*(t-cur.t));s+='<defs><clipPath id="tangentClip"><rect x="'+L+'" y="'+T+'" width="'+w+'" height="'+h+'"/></clipPath></defs><path d="M'+x(left)+' '+cy(left)+'L'+x(right)+' '+cy(right)+'" stroke="var(--risk)" stroke-width="2" stroke-dasharray="5 3" clip-path="url(#tangentClip)"/>'}
s+='<circle cx="'+x(cur.t)+'" cy="'+y(cur[key])+'" r="4" fill="var(--accent)"/></svg>';$ (id).innerHTML=s.slice(s.indexOf(">")+1,-6);$(id).setAttribute("viewBox","0 0 "+W+" "+H);}

/* Native MathML: semantic fractions, subscripts and exponents; no external CDN. */
const mi=s=>'<mi>'+s+'</mi>',mo=s=>'<mo>'+s+'</mo>',mn=v=>'<mn>'+fmt(v)+'</mn>',group=(...s)=>'<mrow>'+s.join('')+'</mrow>',frac=(a,b)=>'<mfrac>'+a+b+'</mfrac>',paren=s=>group(mo('('),s,mo(')')),math=s=>'<math xmlns="http://www.w3.org/1998/Math/MathML" display="block">'+s+'</math>';
const derivative=()=>frac(group(mi('d'),mi('X')),group(mi('d'),mi('t')));

function renderMath(p,x,f){
 const X=mi('X'),r=mi('r'),G=mi('G'),K=mi('K'),one='<mn>1</mn>',times=mo('×'),minus=mo('−'),equal=mo('=');
 let symbolic,numeric;
 switch(p.mode){
 case 'linear': symbolic=mi('c');numeric=mn(p.constant);break;
 case 'growth':symbolic=group(r,X);numeric=group(mn(p.rate),times,mn(x));break;
 case 'decay':symbolic=group(minus,r,X);numeric=group(minus,mn(p.rate),times,mn(x));break;
 case 'goal':symbolic=group(r,paren(group(G,minus,X)));numeric=group(mn(p.rate),times,paren(group(mn(p.target),minus,mn(x))));break;
 case 'logistic':symbolic=group(r,X,paren(group(one,minus,frac(X,K))));numeric=group(mn(p.rate),times,mn(x),times,paren(group(one,minus,frac(mn(x),mn(p.target)))));break;
 }
 $('equation').innerHTML=math(group(derivative(),equal,symbolic));
 $('substitution').innerHTML=math(group(derivative(),equal,numeric,equal,'<mstyle class="math-result">'+mn(f)+'</mstyle>'))+'<span class="math-units">units / time</span>';

}

function renderPilot(p,r){const on=p.mode==="growth";$("growthSfd").toggleAttribute("hidden",!on);$("tank").toggleAttribute("hidden",on);$("growthCld").toggleAttribute("hidden",!on);$("cldUnavailable").toggleAttribute("hidden",on);$("cldTag").textContent=on?"R · REINFORCING":"PILOT";if(on){$("sfdRate").textContent=fmt(p.rate);$("sfdFlow").textContent=fmt(r.flow);$("sfdStock").textContent=fmt(r.X);$("cldFlow").textContent=fmt(r.flow);$("cldStock").textContent=fmt(r.X);}}
function render(){const r=inspection===null?rows.at(-1):rows[inspection],x=r.X,f=r.flow, liveP=p;const pView={...liveP,rate:r.rate,target:r.target,constant:r.constant};const m=E.MODES[liveP.mode];$("description").textContent=m.description;
const meaning=pView.mode==="linear"?["Constant inflow",pView.constant,"The rate is independent of X."]:pView.mode==="growth"?["Reinforcing contribution",pView.rate*x,"A larger X makes the positive rate larger."]:pView.mode==="decay"?["Balancing contribution",-pView.rate*x,"The outflow magnitude falls as X falls."]:pView.mode==="goal"?["Gap G − X",pView.target-x,"The sign of the gap sets the direction of adjustment."]:["Unconstrained growth rX",pView.rate*x,"Capacity pressure rX²/K = "+fmt(pView.rate*x*x/pView.target)+" units/time. Net flow is growth minus pressure."];
$("mechanism").textContent=meaning[0]+": "+fmt(meaning[1])+(pView.mode==="goal"?" units":" units/time")+" · "+meaning[2];
$("feedbackPath").style.display=pView.mode==="linear"?"none":"";
$("feedbackCaption").textContent=pView.mode==="linear"?"No causal feedback":pView.mode==="growth"?"R · X increases net inflow":pView.mode==="decay"?"B · X increases outflow":pView.mode==="goal"?"B · X reduces the gap":"R + B · growth and capacity pressure";$("feedback").textContent=m.feedback;const n=fmt;renderMath(pView,x,f);$("explanation").textContent=Math.abs(f)<1e-8?"The net flow is zero: the stock is momentarily unchanged.":f>0?"Positive derivative: the stock increases. "+m.description:"Negative derivative: the stock decreases. "+m.description;
$("xValue").textContent=n(x);$("fValue").textContent=(f>0?"+":"")+n(f);$("stockLiveState").dataset.direction=f>0?"inflow":f<0?"outflow":"steady";$("aValue").textContent=(r.accumulated>0?"+":"")+n(r.accumulated);$("time").textContent=r.t.toFixed(2)+" / "+E.FINAL;$("progress").value=rows.at(-1).t;$("inspectTime").max=rows.length-1;$("inspectTime").value=inspection===null?rows.length-1:inspection;$("inspectLabel").textContent=inspection===null?"LIVE · Latest state":"HISTORY · Read-only state";$("areaNote").textContent="Signed accumulated area = "+n(r.accumulated)+" units. Initial stock + net change = "+n(x)+" units.";
const target=["goal","logistic"].includes(pView.mode),scale=Math.max(150,x*1.1,target?pView.target*1.1:0),height=Math.max(0,Math.min(148,x/scale*148));$("fill").setAttribute("y",184-height);$("fill").setAttribute("height",height);$("stockLabel").textContent=n(x);$("scaleLabel").textContent="Tank scale: 0 – "+n(scale)+" units";const ty=184-pView.target/scale*148;$("targetLine").style.display=target?"":"none";$("targetLabel").style.display=target?"":"none";$("targetLine").setAttribute("y1",ty);$("targetLine").setAttribute("y2",ty);$("targetLabel").setAttribute("y",ty-5);$("targetLabel").textContent=(pView.mode==="goal"?"G":"K")+" = "+pView.target;
for(const [id,v] of [["inflow",r.inflow],["outflow",r.outflow]]){$(id).style.opacity=v>0?1:.12;$(id).setAttribute("stroke-width",v>0?2+Math.min(9,Math.log1p(v)):1)}
$("inLabel").textContent="In: "+n(r.inflow);$("outLabel").textContent="Out: "+n(r.outflow);$("events").replaceChildren(...(events.length?events.map(e=>{const li=document.createElement("li");li.textContent="t="+n(e.t)+": "+e.k+" "+n(e.old)+" → "+n(e.v);return li}):[Object.assign(document.createElement("li"),{textContent:"No interventions yet."})]));renderPilot(pView,r);plot("stockChart","X");plot("rateChart","flow");buttons();}
try{document.documentElement.dataset.theme=localStorage.getItem("sdexplorer-theme")==="dark"?"dark":"light"}catch{}
$("themeToggle").onclick=()=>{const t=document.documentElement.dataset.theme==="dark"?"light":"dark";document.documentElement.dataset.theme=t;try{localStorage.setItem("sdexplorer-theme",t)}catch{}};
$("mode").innerHTML=Object.entries(E.MODES).map(([k,v])=>'<option value="'+k+'">'+v.label+'</option>').join("");$("mode").value=p.mode;$("mode").onchange=()=>{p={...E.DEFAULTS,mode:$("mode").value};$("prediction").value="";controls();reset()};
$("play").onclick=()=>{if(timer!==null||rows.at(-1).t>=E.FINAL)return;inspection=null;render();timer=setInterval(()=>tick(Number($("speed").value)*2),100);buttons()}; // 1× advances one simulation unit per wall-clock second
$("pause").onclick=stop;$("step").onclick=()=>tick();$("reset").onclick=reset;$("tangent").onchange=render;
$("csv").onclick=()=>{const keys=["t","X","flow","inflow","outflow","accumulated","rate","target","constant"];const csv=keys.join(",")+"\n"+rows.map(r=>keys.map(k=>r[k]).join(",")).join("\n");const url=URL.createObjectURL(new Blob([csv],{type:"text/csv"})),a=document.createElement("a");a.href=url;a.download=p.mode+"-experiment.csv";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
$("inspectTime").oninput=ev=>{stop();const i=Number(ev.target.value);inspection=i===rows.length-1?null:i;render()};
$("returnLive").onclick=()=>{inspection=null;render()};
$("restoreDefaults").onclick=()=>{p={...E.DEFAULTS,mode:p.mode};controls();reset()};
$("feedbackPath").setAttribute("aria-hidden","true");
controls();reset();
})();
