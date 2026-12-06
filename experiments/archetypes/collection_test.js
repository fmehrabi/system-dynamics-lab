const assert=require('node:assert/strict'),E=require('./collection-engine.js'),D=require('./collection-diagram.js');
const near=(a,b,t=1e-8)=>assert.ok(Math.abs(a-b)<t*Math.max(1,Math.abs(b)),a+' != '+b);
const final=(m,i)=>E.simulate(m,E.policy(m,i)).at(-1);
let corners=0,policies=0;
for(const [id,m] of Object.entries(E.models)){
  const g=D.geometry(m);
  assert.ok(g.links.every(l=>l.bad===0),id+' CLD crosses node labels or viewport');
  for(const [loop] of m.loops){
    const edges=m.edges.filter(e=>e[4].includes(loop));
    // External fixed capacity is highlighted with the core balancing loop but is not part of its cycle.
    const cycle=edges.filter(e=>edges.some(x=>x[1]===e[0])&&edges.some(x=>x[0]===e[1]));
    assert.ok(cycle.length>=2,id+' '+loop);
    for(const node of new Set(cycle.flatMap(e=>e.slice(0,2)))){assert.equal(cycle.filter(e=>e[0]===node).length,1,id+' outgoing '+loop);assert.equal(cycle.filter(e=>e[1]===node).length,1,id+' incoming '+loop);}
    const sign=cycle.reduce((s,e)=>s*e[2],1);assert.ok(sign===0||sign===(loop[0]==='R'?1:-1),id+' '+loop+' polarity');
  }
  for(let i=0;i<m.presets.length;i++){
    const p=E.policy(m,i),rows=E.simulate(m,p);assert.equal(rows.length,801);assert.equal(rows.at(-1).t,40);
    for(let j=1;j<rows.length;j++)for(const k of Object.keys(m.initial))near(rows[j][k]-rows[j-1][k],E.DT*rows[j-1]['d_'+k]);
    policies++;
  }
  const keys=Object.keys(m.params);
  for(let mask=0;mask<2**keys.length;mask++){
    const p=Object.fromEntries(keys.map((k,i)=>[k,m.params[k][1+((mask>>i)&1)]]));
    for(const r of E.simulate(m,p)){
      assert.ok(Object.values(r).every(Number.isFinite),id);
      assert.ok(Object.keys(m.initial).every(k=>r[k]>=-1e-9),id+' nonnegative stocks');
      if(id==='shifting-the-burden')assert.ok(r.C<=1+1e-9);
      if(id==='success-to-the-successful')near(r.IA+r.IB,10);
      if(id==='tragedy-of-the-commons')assert.ok(r.S<=100+1e-9);
      if(id==='growth-and-underinvestment')assert.ok(r.L<=1+1e-9&&r.S<=1+1e-9);
    }corners++;
  }
}
let m=E.models['limits-to-success'];assert.ok(final(m,2).X>1.9*final(m,0).X);assert.ok(Math.abs(final(m,1).X-final(m,0).X)<.1);
m=E.models['shifting-the-burden'];assert.ok(final(m,2).C>final(m,0).C*3);
m=E.models['drifting-goals'];assert.ok(final(m,0).G<60);assert.equal(final(m,3).G,100);assert.ok(final(m,3).X>99);
m=E.models.escalation;assert.ok(final(m,3).A+final(m,3).B<final(m,0).A+final(m,0).B);
m=E.models['success-to-the-successful'];assert.ok(final(m,0).A/final(m,0).B>10);assert.ok(Math.abs(final(m,1).A-final(m,1).B)<.1);
m=E.models['tragedy-of-the-commons'];assert.ok(final(m,2).S>final(m,0).S*2);
m=E.models['growth-and-underinvestment'];assert.ok(final(m,2).S>final(m,0).S);
console.log('PASS: '+policies+' policies, '+corners+' parameter corners, Euler accounting, state bounds, loop polarity and expected policy contrasts.');