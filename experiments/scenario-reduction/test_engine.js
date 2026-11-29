const assert=require('node:assert/strict'),E=require('./engine.js');
const close=(a,b,e=1e-7)=>assert.ok(Math.abs(a-b)<e,[a,b]);
const k=E.kmeans(E.energy,3,[0,2,4]);assert.deepEqual(k.c.map(v=>v[0]),[101,149,199]);assert.equal(k.frames.at(-1).phase,'Converged');close(E.dist(E.energy[0].v,E.energy[1].v),Math.sqrt(20));
const s=E.screen(E.energy.map((r,i)=>({...r,w:[.3,.25,.2,.15,.07,.03][i]})),.05,0,false);assert.equal(s.kept.length,5);close(s.dropped,.03);close(s.kept.reduce((a,r)=>a+r.w,0),1);
const merged=E.screen(E.energy,0,3,true);close(merged.kept.reduce((a,r)=>a+r.w,0),1);
const q=E.sobol();assert.ok(q.R>.52&&q.R<.54);assert.ok(q.K>.23&&q.K<.25);close(q.R+q.K+q.I,1);
assert.ok(E.morris().every(x=>Number.isFinite(x.star)&&x.star>0));
const p=E.pca(E.factory);close(p.values.reduce((a,v)=>a+v,0),3);for(let i=0;i<3;i++)for(let j=0;j<3;j++)close(p.vectors[i].reduce((a,v,k)=>a+v*p.vectors[j][k],0),i===j?1:0);
for(const n of [50,100,1000]){const r=E.pipeline(n,5,3,2);assert.ok(r.reps.length<=5&&r.rmse>=0);close(r.reps.reduce((a,v)=>a+v.w,0),1);assert.equal(r.reps.reduce((a,v)=>a+v.count,0),n);assert.ok(r.reps.every(v=>r.rows.some(x=>x.id===v.id)));}
console.log('PASS: K-means, screening, discrete Sobol, Morris, PCA and weighted pipeline.');