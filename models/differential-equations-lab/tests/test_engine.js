const assert=require('node:assert/strict'),E=require('../engine.js');
const near=(a,b,t=1e-8)=>assert.ok(Math.abs(a-b)<t*Math.max(1,Math.abs(b)),a+' != '+b);
assert.equal(Object.keys(E.MODES).length,6);
for(const mode of Object.keys(E.MODES)){const run=E.simulate({mode}),r=run.rows,p=run.params;assert.equal(r.length,401);assert.ok(r.every(v=>Object.values(v).every(Number.isFinite)&&v.X>=0));near(r[1].X,r[0].X+E.DT*r[0].flow);near(r.at(-1).accumulated,r.at(-1).X-p.initial);for(let i=1;i<r.length;i++)near(r[i].X-r[i-1].X,E.DT*r[i-1].flow);}
const get=m=>E.simulate({mode:m}).rows,turns=r=>r.map(v=>Math.sign(v.flow)).filter(Boolean).reduce((s,v,i,a)=>s+(i>0&&v!==a[i-1]?1:0),0);
near(get('growth').at(-1).X,20*Math.pow(1+.25*.05,400));
near(get('goal').at(-1).X,100-80*Math.pow(1-.25*.05,400));
assert.ok(get('logistic').at(-1).X>99&&get('logistic').at(-1).X<100);
assert.ok(turns(get('oscillation'))>=4);
assert.ok(turns(get('growthOsc'))>=2&&Math.max(...get('growthOsc').map(r=>r.X))>100);
const c=get('collapse');assert.ok(Math.max(...c.map(r=>r.X))>4*c[0].X&&c.at(-1).X<Math.max(...c.map(r=>r.X))/3);assert.ok(c.every((r,i)=>!i||r.K<=c[i-1].K));
const p=E.defaults('oscillation'),last=E.advance(E.row(0,p.initial,p),p),next=E.row(last.t,last.X,{...p,target:110},p.initial,last);near(next.X,last.X);near(next.P,last.P);near(next.F,last.F);
for(const mode of Object.keys(E.MODES)){const k=Object.entries(E.controls(mode));for(let mask=0;mask<2**k.length;mask++){const p=Object.fromEntries(k.map(([name,v],i)=>[name,v[(mask>>i)&1?3:2]]));const r=E.simulate({mode,...p}).rows;assert.ok(r.every(s=>Number.isFinite(s.X)&&s.X>=0&&s.K>0),mode+' corner '+mask);}}
assert.throws(()=>E.simulate({rate:9}));
console.log('PASS: six dynamic behaviors, state continuity, Euler accounting, bounds.');
