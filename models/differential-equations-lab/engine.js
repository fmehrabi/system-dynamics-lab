(function engine(root){
'use strict';
const DT=.05,FINAL=20,DEFAULTS={mode:"goal",initial:20,rate:.25,target:100,constant:5};
const LIMITS={initial:[1,150],rate:[.02,.4],target:[20,150],constant:[0,10]};
const MODES={linear:{label:"Linear growth",equation:"dX/dt = c",description:"A constant inflow adds the same amount each time unit.",feedback:"No feedback"},growth:{label:"Exponential growth",equation:"dX/dt = r × X",description:"A larger stock creates a larger inflow.",feedback:"Reinforcing feedback"},decay:{label:"Exponential decay",equation:"dX/dt = −r × X",description:"A larger stock creates a larger outflow.",feedback:"Balancing feedback"},goal:{label:"Goal-seeking",equation:"dX/dt = r × (G − X)",description:"The gap determines direction and speed of adjustment.",feedback:"Balancing feedback"},logistic:{label:"Logistic growth",equation:"dX/dt = r × X × (1 − X/K)",description:"Growth is reinforced by the stock and limited by capacity.",feedback:"Reinforcing and balancing feedback"}};
const clone=v=>JSON.parse(JSON.stringify(v));
function validate(p){if(!Object.hasOwn(MODES,p.mode))throw Error("Unknown behavior");for(const [k,[lo,hi]] of Object.entries(LIMITS))if(!Number.isFinite(p[k])||p[k]<lo||p[k]>hi)throw Error("Invalid "+k);}
function rate(p,x){switch(p.mode){case"linear":return p.constant;case"growth":return p.rate*x;case"decay":return -p.rate*x;case"goal":return p.rate*(p.target-x);case"logistic":return p.rate*x*(1-x/p.target);default:throw Error("Unknown behavior");}}
function row(t,x,p,initial){const f=rate(p,x);return{t,X:x,flow:f,inflow:Math.max(0,f),outflow:Math.max(0,-f),accumulated:x-initial,target:p.target,rate:p.rate,constant:p.constant};}
function advance(last,p,initial){validate(p);const t=Number((last.t+DT).toFixed(9));if(t>FINAL+1e-8)throw Error("Horizon reached");return row(t,last.X+DT*rate(p,last.X),p,initial);}
function simulate(overrides={}){const p={...DEFAULTS,...overrides};validate(p);const rows=[row(0,p.initial,p,p.initial)];while(rows.at(-1).t<FINAL)rows.push(advance(rows.at(-1),p,p.initial));return{rows,params:p,warnings:{}};}
function at(run,t){return run.rows[Math.max(0,Math.min(run.rows.length-1,Math.round(t/DT)))];}
const api={DT,FINAL,DEFAULTS,LIMITS,MODES,clone,validate,rate,row,advance,simulate,at};root.SDExplorerEngine=api;if(typeof module!=="undefined"&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
