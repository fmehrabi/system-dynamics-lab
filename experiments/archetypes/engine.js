(function(root){
'use strict';
const DT=.05,FINAL=40,D=2,P0=60,U0=0;
const defaults={k:.35,beta:1.5,tau:5,a:.03};
const bounds={k:[0,.5],beta:[0,2],tau:[1,12],a:[.03,.25]};
const presets={trap:{...defaults},none:{...defaults,k:0},structural:{...defaults,k:.1,a:.18},safer:{...defaults,beta:.5}};
function validate(p){for(const [k,[lo,hi]] of Object.entries(bounds))if(!Number.isFinite(p[k])||p[k]<lo-1e-10||p[k]>hi+1e-10)throw Error('Invalid '+k);}
function row(t,P,U,p){const Q=p.k*P,resolution=p.a*P,dP=D-Q-resolution+U,dU=(p.beta*Q-U)/p.tau;return {t,P,U,Q,resolution,dP,dU};}
function initial(p){validate(p);return row(0,P0,U0,p);}
function step(last,p){validate(p);if(last.t>=FINAL)return last;return row(Number((last.t+DT).toFixed(8)),last.P+DT*last.dP,last.U+DT*last.dU,p);}
function simulate(p){let rows=[initial(p)];while(rows.at(-1).t<FINAL)rows.push(step(rows.at(-1),p));return rows;}
function stability(p){const margin=p.a+p.k*(1-p.beta);return {margin,equilibrium:margin>1e-10?D/margin:null};}
const api={DT,FINAL,D,P0,U0,defaults,bounds,presets,initial,step,simulate,stability};root.ArchetypeEngine=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);