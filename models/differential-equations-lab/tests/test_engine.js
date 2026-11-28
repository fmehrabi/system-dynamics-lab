const assert=require('node:assert/strict');
const E=require('../engine.js');
const near=(a,b,tol=1e-8)=>assert.ok(Math.abs(a-b)<tol,`${a} != ${b}`);
for(const mode of Object.keys(E.MODES)){
 const run=E.simulate({mode});assert.equal(run.rows.length,401);
 near(run.rows[1].X,20+E.DT*E.rate(run.params,20));
 near(run.rows.at(-1).accumulated,run.rows.at(-1).X-20);
 assert.ok(run.rows.every(r=>Number.isFinite(r.X)&&r.X>=0));
}
near(E.simulate({mode:'linear'}).rows.at(-1).X,120);
near(E.simulate({mode:'growth'}).rows.at(-1).X,20*Math.pow(1+.25*.05,400));
near(E.simulate({mode:'decay'}).rows.at(-1).X,20*Math.pow(1-.25*.05,400));
near(E.simulate({mode:'goal'}).rows.at(-1).X,100-80*Math.pow(1-.25*.05,400));
near(E.rate({...E.DEFAULTS,mode:'logistic'},50),6.25);
near(E.rate({...E.DEFAULTS,target:20},20),0);
const last=E.row(0,100,E.DEFAULTS,100),p={...E.DEFAULTS,target:50};
near(E.advance(last,p,100).X,99.375);
assert.throws(()=>E.simulate({rate:9}));
console.log('PASS: five behaviors, equilibrium, Euler step, parameter intervention and bounds.');