(function(root){
'use strict';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const models={
'limits-to-success':{
 title:'Limits to Success',description:'Growth meets a capacity constraint. Compare pushing for growth with removing the bottleneck.',case:'A service business expands its customer base, but limited service capacity creates increasing losses.',leverage:'Increase capacity K rather than only increasing growth intensity r. Faster growth changes the time to saturation, not the limit itself.',note:'The growth and congestion-loss flows are modeled separately; K is fixed within a run. This is a reduced-form illustrative model, not an estimated demand forecast.',
 params:{r:['Growth intensity r',.05,.5,.01,.25,'1/time'],K:['Service capacity K',50,250,10,100,'customers']},
 initial:{X:10},units:{X:['Active customers','customers'],G:['Growth','customers/time'],L:['Congestion losses','customers/time']},
 equations:['dX/dt = G − L','G = rX','L = rX²/K'],
 calc:(s,p)=>({G:p.r*s.X,L:p.r*s.X*s.X/p.K}),deriv:(s,p,v)=>({X:v.G-v.L}),
 presets:[['Baseline',{}],['Push growth',{r:.5}],['Remove bottleneck',{K:200}],['Combined policy',{r:.5,K:200}]],
 charts:[['Customer base over time','customers',['X']],['Growth and limiting losses','customers / time',['G','L']]],metrics:['X','G','L'],
 insight:(r,p)=>'Customer base is '+(100*r.X/p.K).toFixed(1)+'% of capacity. With fixed positive parameters, the positive equilibrium is K = '+p.K+'.',
 nodes:[['G',108,130,'Growth|flow'],['X',320,130,'Customer|base'],['L',532,130,'Congestion|losses'],['K',532,275,'Service|capacity']],
 edges:[['X','G',1,-65,['R1']],['G','X',1,-65,['R1']],['X','L',1,-65,['B2']],['L','X',-1,-65,['B2']],['K','L',-1,0,['B2']]],
 loops:[['R1',214,128,'More customers generate more growth.'],['B2',426,128,'More customers increase congestion losses, which reduce the customer base.']]
},
'shifting-the-burden':{
 title:'Shifting the Burden',description:'Symptomatic relief can undermine the capability needed for a lasting solution. Compare quick fixes with capability building.',case:'A department relies on outside consultants to resolve recurring problems while internal problem-solving capability gradually erodes.',leverage:'Protect capability-building time and reduce dependency on symptomatic fixes. Compare long-term capability as well as current problem severity.',note:'P is problem severity; C is a normalized capability stock between zero and one. The CLD highlights the archetype core; saturation of training and proportional erosion also provide self-limiting feedbacks. No pure transport delay is assumed.',
 params:{k:['Quick-fix intensity k',0,.5,.01,.35,'1/time'],a:['Fundamental effectiveness a',.1,.6,.05,.4,'1/time'],h:['Capability building h',.02,.5,.01,.08,'1/time'],e:['Dependency erosion e',0,.8,.02,.6,'1/time']},
 initial:{P:60,C:.4},units:{P:['Problem severity','problem units'],C:['Internal capability','fraction'],Q:['Quick fix','problem units/time'],F:['Fundamental resolution','problem units/time'],T:['Capability building','1/time'],E:['Capability erosion','1/time']},
 equations:['dP/dt = 2 − Q − F','dC/dt = T − E','Q = kP; F = aCP','T = h P/(P + 20) (1 − C)','E = e Q/(Q + 10) C'],
 calc:(s,p)=>{const Q=p.k*s.P;return {Q,F:p.a*s.C*s.P,T:p.h*s.P/(s.P+20)*(1-s.C),E:p.e*Q/(Q+10)*s.C};},deriv:(s,p,v)=>({P:2-v.Q-v.F,C:v.T-v.E}),
 presets:[['Symptomatic dependence',{}],['Stronger quick fix',{k:.5}],['Build internal capability',{k:.04,h:.4}],['Protect capability',{e:0,h:.3}]],
 charts:[['Problem severity over time','problem units',['P']],['Internal capability over time','fraction',['C']]],metrics:['P','C','F'],
 insight:(r,p)=>'Internal capability is '+(r.C*100).toFixed(1)+'%. Quick fix Q = '+r.Q.toFixed(2)+'; fundamental resolution F = '+r.F.toFixed(2)+'. Compare problem severity and capability together.',
 nodes:[['P',110,126,'Problem|severity'],['Q',315,48,'Quick|fix'],['E',532,48,'Capability|erosion'],['C',532,242,'Internal|capability'],['F',315,242,'Fundamental|resolution'],['T',110,242,'Capability|building']],
 edges:[['P','Q',1,-35,['B1','R3']],['Q','P',-1,-35,['B1']],['Q','E',1,-15,['R3']],['E','C',-1,15,['R3']],['C','F',1,-25,['B2','R3']],['F','P',-1,45,['B2','R3','B4']],['P','T',1,20,['B2']],['T','C',1,65,['B2']],['P','F',1,30,['B4']]],
 loops:[['B1',200,48,'Quick fixes reduce the problem in the short term.'],['B2',210,295,'Problem-driven capability building supports lasting resolution.'],['R3',430,135,'Quick fixes erode capability, reducing lasting resolution and sustaining the original problem.'],['B4',215,174,'Greater problem severity increases fundamental resolution at a given capability.']]
},
'drifting-goals':{
 title:'Drifting Goals',description:'Closing a performance gap by lowering the goal is easier than improving performance. Compare goal erosion with genuine improvement.',case:'A factory responds to missed quality targets by gradually accepting lower standards.',leverage:'Anchor the goal and invest in corrective action. A smaller gap does not necessarily mean better performance.',note:'Initial actual performance is 50 and goal is 100. The gap stays nonnegative for the permitted rates; the first-order improvement represents gradual correction, not an independent pure delay.',
 params:{a:['Improvement rate a',.01,.35,.01,.04,'1/time'],b:['Goal erosion rate b',0,.35,.01,.22,'1/time']},
 initial:{X:50,G:100},units:{X:['Actual performance','score'],G:['Desired goal','score'],gap:['Performance gap','score'],I:['Corrective improvement','score/time'],L:['Goal reduction','score/time']},
 equations:['gap = G − X','I = a × gap; L = b × gap','dX/dt = I','dG/dt = −L'],
 calc:(s,p)=>({gap:s.G-s.X,I:p.a*(s.G-s.X),L:p.b*(s.G-s.X)}),deriv:(s,p,v)=>({X:v.I,G:-v.L}),
 presets:[['Drifting goal',{}],['Hold the target',{b:0}],['Improve faster',{a:.25}],['Hold and improve',{a:.25,b:0}]],
 charts:[['Actual performance and goal','score',['X','G']],['Two ways to close the gap','score / time',['I','L']]],metrics:['X','G','gap'],
 insight:(r,p)=>'Gap = '+r.gap.toFixed(2)+'. Goal erosion since start = '+(100-r.G).toFixed(2)+'. The common long-run level is '+((100*p.a+50*p.b)/(p.a+p.b)).toFixed(2)+' under constant policy.',
 nodes:[['X',100,224,'Actual|performance'],['I',100,62,'Corrective|improvement'],['gap',320,145,'Performance|gap'],['L',540,62,'Goal|reduction'],['G',540,224,'Desired|goal']],
 edges:[['X','gap',-1,15,['B1']],['gap','I',1,20,['B1']],['I','X',1,25,['B1']],['G','gap',1,-15,['B2']],['gap','L',1,-20,['B2']],['L','G',-1,-25,['B2']]],
 loops:[['B1',190,145,'Corrective action raises actual performance and closes the gap.'],['B2',450,145,'Lowering the goal also closes the gap, without achieving the original goal.']]
},
'escalation':{
 title:'Escalation',description:'Each competitor responds to the perceived threat of the other. Explore escalation and unilateral or coordinated restraint.',case:'Two firms increase competitive spending in response to each other’s spending.',leverage:'Reduce competitive response gain, especially through coordinated restraint. Compare total spending rather than declaring a winner.',note:'A and B are competitive spending levels in illustrative units. Each actor seeks a base level of 2 plus a multiple of the other actor’s level. Net adjustments can be negative. No spending ceiling is included.',
 params:{gA:['Response gain A',0,1.3,.05,1.1,'dimensionless'],gB:['Response gain B',0,1.3,.05,1.1,'dimensionless'],tauA:['Adjustment time A',1,8,.5,3,'time'],tauB:['Adjustment time B',1,8,.5,3,'time']},
 initial:{A:12,B:10},units:{A:['Spending A','spending units'],B:['Spending B','spending units'],TA:['Desired spending A','spending units'],TB:['Desired spending B','spending units'],GA:['Adjustment gap A','spending units'],GB:['Adjustment gap B','spending units'],IA:['Net adjustment A','spending units/time'],IB:['Net adjustment B','spending units/time']},
 equations:['TA = 2 + gA × B; TB = 2 + gB × A','GA = TA − A; GB = TB − B','IA = GA/τA; IB = GB/τB','dA/dt = IA; dB/dt = IB'],
 calc:(s,p)=>{const TA=2+p.gA*s.B,TB=2+p.gB*s.A,GA=TA-s.A,GB=TB-s.B;return {TA,TB,GA,GB,IA:GA/p.tauA,IB:GB/p.tauB};},deriv:(s,p,v)=>({A:v.IA,B:v.IB}),
 presets:[['Mutual escalation',{}],['Faster response',{tauA:1,tauB:1}],['Unilateral restraint',{gA:.6}],['Coordinated restraint',{gA:.5,gB:.5}]],
 charts:[['Competitive spending levels','spending units',['A','B']],['Net spending adjustments','spending units / time',['IA','IB']]],metrics:['A','B','GA'],
 insight:(r,p)=>'Combined spending = '+(r.A+r.B).toFixed(2)+'. Response-gain product = '+(p.gA*p.gB).toFixed(2)+'. '+(p.gA*p.gB<1?'The constant-policy linear system has a stable equilibrium.':'No finite positive stable equilibrium exists for this policy.'),
 nodes:[['A',100,175,'Spending A'],['GA',100,55,'Adjustment|gap A'],['TA',320,55,'Desired|spending A'],['B',540,175,'Spending B'],['GB',540,275,'Adjustment|gap B'],['TB',320,275,'Desired|spending B']],
 edges:[['B','TA',1,-35,['R3']],['TA','GA',1,0,['R3']],['GA','A',1,-35,['B1','R3']],['A','GA',-1,-35,['B1']],['A','TB',1,-35,['R3']],['TB','GB',1,0,['R3']],['GB','B',1,-35,['B2','R3']],['B','GB',-1,-35,['B2']]],
 loops:[['B1',100,116,'A adjusts toward its desired spending.'],['B2',540,225,'B adjusts toward its desired spending.'],['R3',320,163,'Higher spending by each competitor raises the other competitor’s desired spending.']]
},
'success-to-the-successful':{
 title:'Success to the Successful',description:'Performance-based resource allocation can amplify a small initial advantage. Experiment with allocation fairness.',case:'Two organizational units compete for a fixed investment budget. Past performance influences the distribution of new resources.',leverage:'Reserve a fair baseline allocation or reduce reliance on past success. Track both units and the total budget.',note:'The fixed total budget is 10 resource units/time. Allocation is a blend of equal shares and squared performance shares. Both capabilities depreciate at 0.1/time. The nonlinear allocation assumption is illustrative.',
 params:{f:['Performance-based allocation f',0,1,.05,1,'fraction'],etaA:['Conversion efficiency A',.4,1.2,.05,1,'capability/resource'],etaB:['Conversion efficiency B',.4,1.2,.05,1,'capability/resource']},
 initial:{A:12,B:10},units:{A:['Capability A','capability units'],B:['Capability B','capability units'],share:['Budget share A','fraction'],IA:['Allocation A','resources/time'],IB:['Allocation B','resources/time']},
 equations:['share = (1 − f)/2 + f A²/(A² + B²)','IA = 10 × share; IB = 10 − IA','dA/dt = ηA × IA − 0.1A','dB/dt = ηB × IB − 0.1B'],
 calc:(s,p)=>{const share=(1-p.f)/2+p.f*s.A*s.A/(s.A*s.A+s.B*s.B);return {share,IA:10*share,IB:10*(1-share)};},deriv:(s,p,v)=>({A:p.etaA*v.IA-.1*s.A,B:p.etaB*v.IB-.1*s.B}),
 presets:[['Winner-takes-more',{}],['Equal allocation',{f:0}],['Mixed allocation',{f:.5}],['Support disadvantaged B',{f:.5,etaB:1.2}]],
 charts:[['Capability of both units','capability units',['A','B']],['Allocation of fixed budget','resources / time',['IA','IB']]],metrics:['A','B','share'],
 insight:(r,p)=>'Budget share A = '+(100*r.share).toFixed(1)+'%; B = '+(100*(1-r.share)).toFixed(1)+'%. Total allocation remains 10. Compare the advantage with an equal-allocation policy.',
 nodes:[['A',100,70,'Capability A'],['IA',100,240,'Allocation A'],['share',320,155,'Budget share|to A'],['B',540,70,'Capability B'],['IB',540,240,'Allocation B']],
 edges:[['A','share',1,-20,['R1']],['share','IA',1,-20,['R1']],['IA','A',1,25,['R1']],['B','share',-1,20,['R2']],['share','IB',-1,20,['R2']],['IB','B',1,-25,['R2']]],
 loops:[['R1',190,145,'Greater A capability attracts more allocation, further raising A capability.'],['R2',450,145,'Greater B capability reduces A’s share and increases B’s allocation.']]
},
'tragedy-of-the-commons':{
 title:'Tragedy of the Commons',description:'Private incentives can drive collective overuse of a renewable resource. Explore shared regulation and individual restraint.',case:'Two fishing groups increase effort when catch revenue exceeds effort cost; both depend on the same renewable fish stock.',leverage:'Coordinate effort limits or make users bear the cost of depletion. Unilateral restraint alone may shift the burden to the more responsible user.',note:'Resource stock S has carrying capacity 100 and logistic regeneration r. Harvest is catchability q times stock times effort. Net returns drive proportional effort adjustment; regulation adds effort retirement. Constant cost per effort is 0.1. No empirical fishery calibration.',
 params:{r:['Regeneration rate r',.1,.5,.05,.25,'1/time'],q:['Catchability q',.002,.006,.0005,.004,'1/(effort × time)'],a:['Effort response a',.2,1.5,.1,1,'effort/catch'],uA:['Regulation A',0,.3,.025,0,'1/time'],uB:['Regulation B',0,.3,.025,0,'1/time']},
 initial:{S:90,A:6,B:5},units:{S:['Shared resource','resource units'],A:['Effort A','effort units'],B:['Effort B','effort units'],HA:['Harvest A','resource units/time'],HB:['Harvest B','resource units/time'],H:['Total harvest','resource units/time'],G:['Regeneration','resource units/time']},
 equations:['HA = qSA; HB = qSB; H = HA + HB','G = rS(1 − S/100)','dS/dt = G − H','dA/dt = a(HA − 0.1A) − uA × A','dB/dt = a(HB − 0.1B) − uB × B'],
 calc:(s,p)=>{const HA=p.q*s.S*s.A,HB=p.q*s.S*s.B;return {HA,HB,H:HA+HB,G:p.r*s.S*(1-s.S/100)};},deriv:(s,p,v)=>({S:v.G-v.H,A:p.a*(v.HA-.1*s.A)-p.uA*s.A,B:p.a*(v.HB-.1*s.B)-p.uB*s.B}),
 presets:[['Open access',{}],['Unilateral restraint',{uA:.2}],['Shared regulation',{uA:.2,uB:.2}],['Lower catchability',{q:.002}]],
 charts:[['Shared renewable resource','resource units',['S']],['Competing harvesting efforts','effort units',['A','B']]],metrics:['S','H','G'],
 insight:(r,p)=>'Total effort = '+(r.A+r.B).toFixed(2)+'. Total harvest = '+r.H.toFixed(2)+'; regeneration = '+r.G.toFixed(2)+'. '+(r.H>r.G?'Current extraction exceeds regeneration.':'Current regeneration meets or exceeds extraction.'),
 nodes:[['A',100,60,'Effort A'],['HA',100,230,'Harvest A'],['S',320,145,'Shared|resource'],['B',540,60,'Effort B'],['HB',540,230,'Harvest B']],
 edges:[['A','HA',1,-55,['R1']],['HA','A',1,-55,['R1']],['B','HB',1,-55,['R2']],['HB','B',1,-55,['R2']],['HA','S',-1,-20,['B3']],['S','HA',1,-20,['B3']],['HB','S',-1,20,['B4']],['S','HB',1,20,['B4']]],
 loops:[['R1',100,145,'Effort generates harvest revenue and encourages more effort, before costs.'],['R2',540,145,'The same reinforcing incentive operates for B.'],['B3',220,220,'A harvest depletes the common resource and reduces future catch.'],['B4',420,220,'B harvest depletes the same resource and reduces future catch.']]
},
'growth-and-underinvestment':{
 title:'Growth and Underinvestment',description:'Growth strains capacity while delayed or insufficient investment weakens service. Compare proactive capacity policies.',case:'A growing service business delays capacity expansion until deteriorating service becomes apparent.',leverage:'Raise investment responsiveness, shorten recognition delay and maintain an explicit service standard. Compare demand and capacity jointly.',note:'Service is min(1,C/X); the investment trigger uses perceived service L, a first-order adjustment. Standard σ is fixed within a run. Growth and loss flows are aggregated as net customer acquisition N. The generic CLD omits depreciation and the direct demand-to-investment scale effect; link polarities are weak where service or investment is capped.',
 params:{g:['Acquisition intensity g',.05,.3,.01,.18,'1/time'],l:['Loss intensity l',.05,.3,.01,.15,'1/time'],i:['Investment response i',.01,.3,.01,.04,'1/time'],tau:['Recognition delay τ',1,10,.5,5,'time'],sigma:['Service standard σ',.5,1,.05,.8,'fraction']},
 initial:{X:20,C:40,L:1},units:{X:['Customer demand','customer units'],C:['Service capacity','customer units'],L:['Perceived service','fraction'],S:['Actual service','fraction'],N:['Net acquisition','customer units/time'],gap:['Service shortfall','fraction'],I:['Capacity investment','customer units/time']},
 equations:['S = min(1, C/X)','N = X[gS − l(1 − S)]','dX/dt = N; dL/dt = (S − L)/τ','gap = max(0, σ − L); I = iX × gap','dC/dt = I − 0.025C'],
 calc:(s,p)=>{const S=Math.min(1,s.C/s.X),N=s.X*(p.g*S-p.l*(1-S)),gap=Math.max(0,p.sigma-s.L);return {S,N,gap,I:p.i*s.X*gap};},deriv:(s,p,v)=>({X:v.N,C:v.I-.025*s.C,L:(v.S-s.L)/p.tau}),
 presets:[['Delayed underinvestment',{}],['Push customer growth',{g:.3}],['Proactive investment',{i:.25,tau:2,sigma:.95}],['Higher standard',{sigma:1,i:.15}]],
 charts:[['Customer demand and capacity','customer units',['X','C']],['Actual and perceived service','fraction',['S','L']]],metrics:['X','C','I'],
 insight:(r,p)=>'Actual service = '+(100*r.S).toFixed(1)+'%; perceived service = '+(100*r.L).toFixed(1)+'%; standard = '+(100*p.sigma).toFixed(1)+'%. Current net acquisition = '+r.N.toFixed(2)+'.',
 nodes:[['N',100,100,'Acquisition|net rate'],['X',315,100,'Customer|demand'],['S',540,100,'Actual|service'],['L',540,240,'Perceived|service'],['gap',315,240,'Service|shortfall'],['I',100,240,'Capacity|investment'],['C',315,155,'Service|capacity']],
 edges:[['X','N',0,-65,['R1']],['N','X',1,-65,['R1','B2']],['X','S',-1,-25,['B2']],['S','N',1,145,['B2']],['S','L',1,22,['B3'],true],['L','gap',-1,-10,['B3']],['gap','I',1,0,['B3']],['I','C',1,-30,['B3']],['C','S',1,18,['B3']]],
 loops:[['R1',205,100,'The customer base drives net acquisition: reinforcing when the net per-customer acquisition rate is positive; otherwise the link is negative.'],['B2',421,48,'More demand strains service and weakens net acquisition.'],['B3',445,168,'Lower service increases the investment shortfall after recognition delay; investment restores capacity and service.']]
}
};
const DT=.05,FINAL=40;
function validate(m,p){for(const [k,[,lo,hi]] of Object.entries(m.params))if(!Number.isFinite(p[k])||p[k]<lo-1e-10||p[k]>hi+1e-10)throw Error('Invalid '+k);}
function defaults(m){return Object.fromEntries(Object.entries(m.params).map(([k,v])=>[k,v[4]]));}
function policy(m,index){return {...defaults(m),...m.presets[index][1]};}
function row(m,t,s,p){const v=m.calc(s,p),d=m.deriv(s,p,v);return {t,...s,...v,...Object.fromEntries(Object.entries(d).map(([k,v])=>['d_'+k,v]))};}
function initial(m,p){validate(m,p);return row(m,0,m.initial,p);}
function step(m,last,p){validate(m,p);if(last.t>=FINAL)return last;return row(m,Number((last.t+DT).toFixed(8)),Object.fromEntries(Object.keys(m.initial).map(k=>[k,last[k]+DT*last['d_'+k]])),p);}
function simulate(m,p){const rows=[initial(m,p)];while(rows.at(-1).t<FINAL)rows.push(step(m,rows.at(-1),p));return rows;}
const api={models,DT,FINAL,defaults,policy,initial,step,simulate};root.ArchetypeCollection=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);