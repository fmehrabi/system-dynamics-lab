const assert=require('node:assert/strict'),E=require('./engine.js');
const near=(a,b,t=1e-8)=>assert.ok(Math.abs(a-b)<t*Math.max(1,Math.abs(b)),a+' != '+b);
for(const [name,p] of Object.entries(E.presets)){const r=E.simulate(p);assert.equal(r.length,801);assert.equal(r.at(-1).t,40);assert.ok(r.every(s=>Object.values(s).every(Number.isFinite)&&s.P>=0&&s.U>=0));for(let i=1;i<r.length;i++){near(r[i].P-r[i-1].P,E.DT*r[i-1].dP);near(r[i].U-r[i-1].U,E.DT*r[i-1].dU);}}
const trap=E.simulate(E.presets.trap);assert.ok(Math.min(...trap.map(r=>r.P))<40&&trap.at(-1).P>60);assert.equal(E.stability(E.presets.trap).equilibrium,null);
const none=E.simulate(E.presets.none);near(none.at(-1).P,2/.03+(60-2/.03)*Math.pow(1-.05*.03,800));
assert.ok(E.simulate(E.presets.structural).at(-1).P<20);assert.ok(E.simulate(E.presets.safer).at(-1).P<15);
for(let mask=0;mask<16;mask++){const p=Object.fromEntries(Object.entries(E.bounds).map(([k,b],i)=>[k,b[(mask>>i)&1]]));assert.ok(E.simulate(p).every(r=>Number.isFinite(r.P)&&Number.isFinite(r.U)&&r.P>=0&&r.U>=0));}
console.log('PASS: all four policies, Euler accounting, stability and 16 parameter corners.');