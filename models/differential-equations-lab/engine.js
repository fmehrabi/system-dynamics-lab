(function(root){
'use strict';
const DT=.05,FINAL=20;
const MODES={growth:{label:'Exponential growth'},goal:{label:'Goal-seeking'},logistic:{label:'S-shaped growth'},oscillation:{label:'Oscillation'},growthOsc:{label:'Growth with oscillation'},collapse:{label:'Overshoot and collapse'}};
const common={initial:20,rate:.25,target:100,delay:2,erosion:.45};
const overrides={growth:{},goal:{},logistic:{initial:10,rate:.5},oscillation:{initial:80,rate:.87,delay:1.1},growthOsc:{initial:10,rate:.65,delay:2},collapse:{initial:10,rate:.65,erosion:.45}};
function defaults(mode='growth'){if(!Object.hasOwn(MODES,mode))throw Error('Unknown behavior');return {...common,...overrides[mode],mode};}
const DEFAULTS=defaults(),clone=v=>JSON.parse(JSON.stringify(v));
function controls(mode){const initial=['Initial System Level (X₀)','units',1,150,1],rate=['Growth Rate Multiplier (r)','1 / time',.02,.4,.01],target=['Carrying Capacity (K)','units',20,150,1];switch(mode){
case 'growth':return {initial,rate};
case 'goal':return {initial,rate:['Adjustment Rate (r)','1 / time',.05,.8,.01],target:['Goal (G)','units',20,150,1]};
case 'logistic':return {initial,rate:['Growth Rate Multiplier (r)','1 / time',.1,.8,.01],target};
case 'oscillation':return {initial:['Initial System Level (X₀)','units',70,120,1],rate:['Correction Strength (α)','dimensionless',.35,.9,.01],target:['Goal (G)','units',90,120,1],delay:['Delay (τ)','time',.8,1.8,.1]};
case 'growthOsc':return {initial:['Initial System Level (X₀)','units',2,40,1],rate:['Growth Rate Multiplier (r)','1 / time',.2,.8,.01],target:['Carrying Capacity (K)','units',60,150,1],delay:['Resource Perception Delay (τ)','time',.8,3,.1]};
case 'collapse':return {initial:['Initial System Level (X₀)','units',2,40,1],rate:['Growth Rate Multiplier (r)','1 / time',.2,.8,.01],target:['Initial Carrying Capacity (K₀)','units',60,150,1],erosion:['Erosion Rate (q)','1 / time',.1,.7,.01]};}}
function validate(p){if(!Object.hasOwn(MODES,p.mode))throw Error('Unknown behavior');for(const [k,v] of Object.entries(controls(p.mode)))if(!Number.isFinite(p[k])||p[k]<v[2]-1e-9||p[k]>v[3]+1e-9)throw Error('Invalid '+k);}
function initialState(p,x=p.initial){return {X:x,P:x,F:0,A:1-x/p.target,K:p.target};}
function deriv(p,s){const {X,P,F,A,K}=s,r=p.rate,G=p.target,tau=p.delay;let dX=0,dP=0,dF=0,dA=0,dK=0;
switch(p.mode){case 'growth':dX=r*X;break;case 'goal':dX=r*(G-X);break;case 'logistic':dX=r*X*(1-X/G);break;case 'oscillation':dX=F;dP=(X-P)/tau;dF=(2*r*(G-P)/tau-F)/tau;break;case 'growthOsc':dX=r*X*A;dA=(1-X/G-A)/tau;break;case 'collapse':dX=r*X*(1-X/K);dK=-p.erosion*X*K/G;break;}return {dX,dP,dF,dA,dK};}
function rate(p,x,s){return deriv(p,s||initialState(p,x)).dX;}
function row(t,x,p,initial=p.initial,state){const s=state?Object.fromEntries(['X','P','F','A','K'].map(k=>[k,k==='X'?x:state[k]])):initialState(p,x),d=deriv(p,s),flow=d.dX;return {t,...s,...d,flow,inflow:Math.max(0,flow),outflow:Math.max(0,-flow),accumulated:x-initial,target:p.target,rate:p.rate,delay:p.delay,erosion:p.erosion};}
function advance(last,p,initial=p.initial){validate(p);const t=Number((last.t+DT).toFixed(9));if(t>FINAL+1e-8)throw Error('Horizon reached');const d=deriv(p,last),s={};for(const k of ['X','P','F','A','K'])s[k]=last[k]+DT*d['d'+k];return row(t,s.X,p,initial,s);}
function simulate(input={}){const p={...defaults(input.mode||'growth'),...input};validate(p);const rows=[row(0,p.initial,p)];while(rows.at(-1).t<FINAL)rows.push(advance(rows.at(-1),p));return {rows,params:p,warnings:{}};}
function at(run,t){return run.rows[Math.max(0,Math.min(run.rows.length-1,Math.round(t/DT)))];}
const api={DT,FINAL,DEFAULTS,MODES,clone,defaults,controls,validate,deriv,rate,row,advance,simulate,at};root.SDExplorerEngine=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
