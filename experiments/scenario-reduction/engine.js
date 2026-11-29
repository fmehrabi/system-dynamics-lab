(function(root){
'use strict';
const energy=[100,102,150,148,200,198].map((x,i)=>({id:'S'+(i+1),v:Array.from({length:5},(_,j)=>x+5*j),w:1/6}));
const factory=[[100,2,80],[120,1.5,85],[130,1,88],[90,2.5,78],[110,2,82]];
const sum=a=>a.reduce((s,x)=>s+x,0),mean=a=>sum(a)/a.length,dist=(a,b)=>Math.sqrt(sum(a.map((x,i)=>(x-b[i])**2)));
const clone=x=>JSON.parse(JSON.stringify(x));
function logistic(r,K,t){return K/(1+(K/10-1)*Math.exp(-r*t));}
function generate(n=100){const a=[];let seed=73;const rand=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};for(let i=0;i<n;i++){const r=.1+.4*rand(),K=100+400*rand();a.push({id:'S'+(i+1),r,K,w:1/n,v:Array.from({length:21},(_,t)=>logistic(r,K,t/2))});}return a;}
function center(rows){const w=sum(rows.map(x=>x.w));return rows[0].v.map((_,j)=>sum(rows.map(x=>x.v[j]*x.w))/w);}
function kmeans(rows,k,initial){
 k=Math.max(1,Math.min(rows.length,k));let c=initial?initial.slice(0,k).map(i=>rows[i].v.slice()):[rows[0].v.slice()];
 while(c.length<k){let best=-1,idx=0;rows.forEach((r,i)=>{const d=Math.min(...c.map(x=>dist(x,r.v)));if(d>best){best=d;idx=i;}});c.push(rows[idx].v.slice());}
 const frames=[{phase:'Initialize centroids',c:clone(c),a:null,iteration:0}];let prev=null,a=[];
 for(let it=1;it<=100;it++){a=rows.map(r=>{const d=c.map(x=>dist(x,r.v));return d.indexOf(Math.min(...d));});frames.push({phase:'Assign nearest centroid',c:clone(c),a:a.slice(),iteration:it});
 if(prev&&a.every((x,i)=>x===prev[i])){frames.push({phase:'Converged',c:clone(c),a:a.slice(),iteration:it});break;}
 prev=a.slice();c=c.map((v,j)=>{const members=rows.filter((_,i)=>a[i]===j);return members.length?center(members):v;});frames.push({phase:'Update weighted centroids',c:clone(c),a:a.slice(),iteration:it});
 }
 return {c,a,frames};
}
function extremes(rows){const end=r=>r.v.at(-1),vals=rows.map(end);return new Set([rows[vals.indexOf(Math.min(...vals))].id,rows[vals.indexOf(Math.max(...vals))].id]);}
function screen(rows,threshold=0,tolerance=0,protect=true){
 const ex=protect?extremes(rows):new Set(),kept=[],removed=[];let dropped=0;
 // Reserve extremes first; then deterministic high-probability representatives.
 for(const r of [...rows].sort((a,b)=>Number(ex.has(b.id))-Number(ex.has(a.id))||b.w-a.w)){
 if(r.w<threshold&&!ex.has(r.id)){removed.push({id:r.id,reason:'Below probability threshold',w:r.w});dropped+=r.w;continue;}
 const match=tolerance>0&&!ex.has(r.id)?kept.find(x=>dist(x.v,r.v)/Math.sqrt(r.v.length)<=tolerance):null;
 if(match){match.w+=r.w;match.members.push(r.id);removed.push({id:r.id,reason:'Merged into '+match.id,w:r.w});}
 else kept.push({...r,v:r.v.slice(),members:[r.id]});
 }
 const total=sum(kept.map(r=>r.w));return {kept:kept.map(r=>({...r,w:r.w/total})),removed,dropped};
}
function sobol(rlo=.1,rhi=.5,klo=100,khi=500,t=10,n=2){
 const grid=Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>logistic(rlo+(rhi-rlo)*i/(n-1),klo+(khi-klo)*j/(n-1),t)));
 const y=grid.flat(),m=mean(y),V=mean(y.map(x=>(x-m)**2)),vr=mean(grid.map(row=>(mean(row)-m)**2)),vk=mean(grid[0].map((_,j)=>(mean(grid.map(row=>row[j]))-m)**2));
 const R=V?vr/V:0,K=V?vk/V:0,I=V?Math.max(0,1-R-K):0;return {grid,m,V,R,K,I,TR:R+I,TK:K+I};
}
function morris(rlo=.1,rhi=.5,klo=100,khi=500,t=10){
 const effects=[[],[]],delta=2/3,fn=(u,v)=>logistic(rlo+(rhi-rlo)*u,klo+(khi-klo)*v,t);
 for(const u of [0,1/3])for(const v of [0,1/3]){effects[0].push((fn(u+delta,v)-fn(u,v))/delta,(fn(u+delta,v+delta)-fn(u,v+delta))/delta);effects[1].push((fn(u,v+delta)-fn(u,v))/delta,(fn(u+delta,v+delta)-fn(u+delta,v))/delta);}
 return effects.map(a=>({mu:mean(a),star:mean(a.map(Math.abs)),sigma:Math.sqrt(sum(a.map(x=>(x-mean(a))**2))/(a.length-1)),effects:a}));
}
function pca(data,standard=true){
 const n=data.length,d=data[0].length,m=data[0].map((_,j)=>mean(data.map(x=>x[j]))),sd=m.map((x,j)=>Math.sqrt(sum(data.map(a=>(a[j]-x)**2))/(n-1))||1),scale=standard?sd:m.map(()=>1);
 const z=data.map(a=>a.map((v,j)=>(v-m[j])/scale[j]));
 const cov=m.map((_,i)=>m.map((_,j)=>sum(z.map(a=>a[i]*a[j]))/(n-1))),A=clone(cov),V=m.map((_,i)=>m.map((_,j)=>i===j?1:0));
 for(let iter=0;iter<100*d*d;iter++){let p=0,q=1,best=0;for(let i=0;i<d;i++)for(let j=i+1;j<d;j++)if(Math.abs(A[i][j])>best){best=Math.abs(A[i][j]);p=i;q=j;}if(best<1e-10)break;
 const phi=.5*Math.atan2(2*A[p][q],A[q][q]-A[p][p]),c=Math.cos(phi),s=Math.sin(phi),ap=A[p][p],aq=A[q][q],apq=A[p][q];
 for(let i=0;i<d;i++)if(i!==p&&i!==q){const x=A[i][p],y=A[i][q];A[i][p]=A[p][i]=c*x-s*y;A[i][q]=A[q][i]=s*x+c*y;}
 A[p][p]=c*c*ap-2*s*c*apq+s*s*aq;A[q][q]=s*s*ap+2*s*c*apq+c*c*aq;A[p][q]=A[q][p]=0;
 for(let i=0;i<d;i++){const x=V[i][p],y=V[i][q];V[i][p]=c*x-s*y;V[i][q]=s*x+c*y;}
 }
 const order=m.map((_,i)=>i).sort((a,b)=>A[b][b]-A[a][a]),values=order.map(i=>Math.max(0,A[i][i])),vectors=order.map(i=>V.map(r=>r[i])),scores=z.map(a=>vectors.map(v=>sum(a.map((x,i)=>x*v[i]))));return {m,sd,z,cov,values,vectors,scores};
}
function pipeline(n,k,tol,components){
 const rows=generate(n),s=screen(rows,0,tol,true),kept=s.kept,pc=pca(kept.map(r=>r.v),false);
 const d=Math.min(components,pc.values.length),projected=kept.map((r,i)=>({...r,v:pc.scores[i].slice(0,d)})),km=kmeans(projected,k);
 const reps=km.c.map((c,j)=>{const members=projected.map((r,i)=>({r,i})).filter(x=>km.a[x.i]===j);if(!members.length)return null;const best=members.reduce((a,b)=>dist(a.r.v,c)<=dist(b.r.v,c)?a:b);return {...kept[best.i],w:sum(members.map(x=>x.r.w)),count:sum(members.map(x=>x.r.members.length))};}).filter(Boolean);
 const map=new Map();kept.forEach((r,i)=>{const rep=km.c[km.a[i]],j=km.a[i],members=projected.map((x,i)=>({x,i})).filter(x=>km.a[x.i]===j);const b=members.reduce((a,b)=>dist(a.x.v,rep)<=dist(b.x.v,rep)?a:b);r.members.forEach(id=>map.set(id,kept[b.i]));});
 const rmse=Math.sqrt(sum(rows.map(r=>r.w*dist(r.v,map.get(r.id).v)**2/r.v.length))),avg=(a,j)=>sum(a.map(r=>r.w*r.v[j]));
 return {rows,kept,reps,rmse,variance:sum(pc.values.slice(0,d))/sum(pc.values),meanOriginal:avg(rows,20),meanReduced:avg(reps,20),minOriginal:Math.min(...rows.map(r=>r.v.at(-1))),maxOriginal:Math.max(...rows.map(r=>r.v.at(-1))),minReduced:Math.min(...reps.map(r=>r.v.at(-1))),maxReduced:Math.max(...reps.map(r=>r.v.at(-1))),sensitivity:sobol(.1,.5,100,500,10,9)};
}
const api={energy,factory,dist,mean,center,logistic,generate,kmeans,screen,sobol,morris,pca,pipeline};root.ScenarioLab=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);