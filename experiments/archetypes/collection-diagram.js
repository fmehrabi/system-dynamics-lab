(function(root){
'use strict';
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const norm=(x,y)=>Math.hypot(x,y)||1,dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const box=n=>{const [id,x,y,text]=n,lines=text.split('|'),w=Math.max(...lines.map(s=>s.length))*9.8/2+9,h=lines.length*10.4+7;return {id,x,y,text,lines,w,h};};
const inside=(p,n,pad=0)=>Math.abs(p.x-n.x)<n.w+pad&&Math.abs(p.y-n.y)<n.h+pad;
function border(n,c){const dx=c.x-n.x,dy=c.y-n.y,z=Math.min(n.w/Math.max(.00001,Math.abs(dx)),n.h/Math.max(.00001,Math.abs(dy)));return {x:n.x+dx*z,y:n.y+dy*z};}
function geometry(m){
 const nodes=m.nodes.map(box),by=Object.fromEntries(nodes.map(n=>[n.id,n]));
 const links=m.edges.map(([from,to,sign,bend,loops,delay])=>{
 const a=by[from],b=by[to],dx=b.x-a.x,dy=b.y-a.y,len=norm(dx,dy),middle={x:(a.x+b.x)/2,y:(a.y+b.y)/2};
 let best;
 for(const z of [...new Set([bend,bend*1.35,bend*1.75,bend+35,bend-35,bend+75,bend-75,bend+115,bend-115,0,60,-60,110,-110,150,-150])]){
 const c={x:middle.x-dy/len*z,y:middle.y+dx/len*z},start=border(a,c),end=border(b,c);
 const point=t=>({x:(1-t)**2*start.x+2*t*(1-t)*c.x+t*t*end.x,y:(1-t)**2*start.y+2*t*(1-t)*c.y+t*t*end.y});
 const samples=Array.from({length:51},(_,i)=>point(i/50));let bad=samples.filter(q=>q.x<12||q.x>628||q.y<10||q.y>322||nodes.some(n=>n.id!==from&&n.id!==to&&inside(q,n,4))).length;
 const score=bad*100+Math.abs(z-bend)/5+(Math.sign(z)!==Math.sign(bend)&&bend!==0?12:0);
 if(!best||score<best.score)best={from,to,sign,loops,delay,start,end,c,point,samples,score,bad};
 }
 return best;
 });
 const used=[];
 for(const link of links){
 let best;
 for(const t of [.83,.76,.9,.68,.59]){
 const p=link.point(t),a=link.point(t-.02),b=link.point(t+.02),dx=b.x-a.x,dy=b.y-a.y,len=norm(dx,dy);
 for(const side of [1,-1])for(const offset of [13,21]){
 const q={x:p.x-side*dy/len*offset,y:p.y+side*dx/len*offset};
 let score=(1-t)*5+offset/30;
 if(nodes.some(n=>inside(q,n,8))||q.x<10||q.x>630||q.y<12||q.y>318)score+=1000;
 score+=used.filter(s=>dist(q,s)<18).length*100;
 for(const edge of links)if(edge!==link&&edge.samples.some(s=>dist(s,q)<8))score+=20;
 if(!best||score<best.score)best={...q,score};
 }}
 link.signPos=best;used.push(best);
 if(link.delay){const a=link.point(.47),b=link.point(.53);link.delayPos={...link.point(.5),angle:Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI};}
 }
 const loopPositions=m.loops.map(([id,x,y,note])=>{
 let best;
 for(const dx of [0,-15,15,-30,30,-48,48,-65,65])for(const dy of [0,-15,15,-30,30,-48,48,-65,65]){
 const q={x:x+dx,y:y+dy};
 let score=(Math.abs(dx)+Math.abs(dy))/15;
 if(q.x<20||q.x>620||q.y<20||q.y>310||nodes.some(n=>inside(q,n,17)))score+=1000;
 score+=used.filter(s=>dist(q,s)<27).length*100;
 score+=links.filter(l=>l.samples.some(s=>dist(s,q)<18)).length*40;
 if(!best||score<best.score)best={...q,score};
 }used.push(best);return {id,note,...best};
 });
 return {nodes,links,loopPositions};
}
const xy=p=>p.x.toFixed(2)+' '+p.y.toFixed(2);
function render(m,prefix='a',preview=false){
 const g=geometry(m),arrow=prefix+'Arrow',loopArrow=prefix+'Loop',accent=preview?'#278ca8':'var(--accent)',heading=preview?'#333':'var(--heading)';
 let s='<defs><marker id="'+arrow+'" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10Z" fill="'+accent+'"/></marker><marker id="'+loopArrow+'" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10Z" fill="'+heading+'"/></marker></defs>';
 for(const l of g.links){const d='M'+xy(l.start)+' Q'+xy(l.c)+' '+xy(l.end),mark=l.sign>0?'+':l.sign<0?'−':'±';
 s+='<g class="link" data-loops="'+l.loops.join(' ')+'" data-from="'+l.from+'" data-to="'+l.to+'"><path class="causal" style="marker-end:url(#'+arrow+')" d="'+d+'"/>';
 if(!preview)s+='<path class="motion" pathLength="100" d="'+d+'"/>';
 s+='<text class="sign" x="'+l.signPos.x.toFixed(2)+'" y="'+(l.signPos.y+6).toFixed(2)+'" text-anchor="middle">'+mark+'</text>';
 if(l.delay){const p=l.delayPos;s+='<g class="delay" transform="translate('+xy(p)+') rotate('+p.angle.toFixed(2)+')"><path d="M-5 -9V9 M5 -9V9"/></g>';}s+='</g>';
 }
 for(const l of g.loopPositions){const label=l.id==='R1'&&m.edges.some(e=>e[2]===0&&e[4].includes('R1'))?'R1*':l.id;s+='<g class="loop-label" data-loops="'+l.id+'" transform="translate('+xy(l)+')"><path style="marker-end:url(#'+loopArrow+')" d="M0 -16 A16 16 0 1 1 -15 -5"/><text y="5" style="font-size:13px">'+label+'</text></g>';}
 s+='<g class="cld-labels">'+g.nodes.map(n=>'<text data-node="'+n.id+'" x="'+n.x+'" y="'+(n.y-(n.lines.length-1)*10.4+6)+'">'+n.lines.map((l,i)=>'<tspan x="'+n.x+'" dy="'+(i?20.8:0)+'">'+esc(l)+'</tspan>').join('')+'</text>').join('')+'</g>';
 return s;
}
const api={geometry,render};root.ArchetypeDiagram=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);