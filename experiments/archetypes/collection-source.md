# System Archetypes — seven additional educational models

The eight-pattern structure follows Kim & Lannon, [Systems Archetypes as Structural Pattern Templates](https://thesystemsthinker.com/systems-archetypes-as-structural-pattern-templates/), and [Guidelines for Designing Systemic Interventions](https://thesystemsthinker.com/guidelines-for-designing-systemic-interventions/). The seven numerical models below are original illustrative constructions, not published equations or calibrated case studies. Fixes That Fail remains in source.md. CLDs show the core mechanisms; fixed background terms and selected auxiliary/self-limiting links are omitted where documented. A delay marker indicates a modeled lag, not the ordinary integration of a stock. All models use explicit simultaneous Euler, dt=0.05, 0–40 illustrative time units; policy changes reset the live run. Default policy is the dashed comparison reference. Four saved runs can be compared on both charts. The first-order lag is not a pure transport delay.

## Limits to Success

A service business expands its customer base, but limited service capacity creates increasing losses.

The growth and congestion-loss flows are modeled separately; K is fixed within a run. This is a reduced-form illustrative model, not an estimated demand forecast.

### Equations

- dX/dt = G − L
- G = rX
- L = rX²/K

Initial stocks: X=10.

| Symbol | Description | Unit |
|---|---|---|
| X | Active customers | customers |
| G | Growth | customers/time |
| L | Congestion losses | customers/time |
| r | Growth intensity r (default 0.25) | 1/time |
| K | Service capacity K (default 100) | customers |

### Policies and numerical reference results

| Policy | Final stocks at t=40 |
|---|---|
| Baseline | X=99.9605 |
| Push growth | X=100.0000 |
| Remove bottleneck | X=199.8319 |
| Combined policy | X=200.0000 |

- R1: More customers generate more growth.
- B2: More customers increase congestion losses, which reduce the customer base.

Increase capacity K rather than only increasing growth intensity r. Faster growth changes the time to saturation, not the limit itself.

## Shifting the Burden

A department relies on outside consultants to resolve recurring problems while internal problem-solving capability gradually erodes.

P is problem severity; C is a normalized capability stock between zero and one. The CLD highlights the archetype core; saturation of training and proportional erosion also provide self-limiting feedbacks. No pure transport delay is assumed.

### Equations

- dP/dt = 2 − Q − F
- dC/dt = T − E
- Q = kP; F = aCP
- T = h P/(P + 20) (1 − C)
- E = e Q/(Q + 10) C

Initial stocks: P=60, C=0.4.

| Symbol | Description | Unit |
|---|---|---|
| P | Problem severity | problem units |
| C | Internal capability | fraction |
| Q | Quick fix | problem units/time |
| F | Fundamental resolution | problem units/time |
| T | Capability building | 1/time |
| E | Capability erosion | 1/time |
| k | Quick-fix intensity k (default 0.35) | 1/time |
| a | Fundamental effectiveness a (default 0.4) | 1/time |
| h | Capability building h (default 0.08) | 1/time |
| e | Dependency erosion e (default 0.6) | 1/time |

### Policies and numerical reference results

| Policy | Final stocks at t=40 |
|---|---|
| Symptomatic dependence | P=4.8628, C=0.1529 |
| Stronger quick fix | P=3.6514, C=0.1190 |
| Build internal capability | P=5.1807, C=0.8666 |
| Protect capability | P=2.7810, C=0.9269 |

- B1: Quick fixes reduce the problem in the short term.
- B2: Problem-driven capability building supports lasting resolution.
- R3: Quick fixes erode capability, reducing lasting resolution and sustaining the original problem.
- B4: Greater problem severity increases fundamental resolution at a given capability.

Protect capability-building time and reduce dependency on symptomatic fixes. Compare long-term capability as well as current problem severity.

## Drifting Goals

A factory responds to missed quality targets by gradually accepting lower standards.

Initial actual performance is 50 and goal is 100. The gap stays nonnegative for the permitted rates; the first-order improvement represents gradual correction, not an independent pure delay.

### Equations

- gap = G − X
- I = a × gap; L = b × gap
- dX/dt = I
- dG/dt = −L

Initial stocks: X=50, G=100.

| Symbol | Description | Unit |
|---|---|---|
| X | Actual performance | score |
| G | Desired goal | score |
| gap | Performance gap | score |
| I | Corrective improvement | score/time |
| L | Goal reduction | score/time |
| a | Improvement rate a (default 0.04) | 1/time |
| b | Goal erosion rate b (default 0.22) | 1/time |

### Policies and numerical reference results

| Policy | Final stocks at t=40 |
|---|---|
| Drifting goal | X=57.6921, G=57.6935 |
| Hold the target | X=89.9213, G=100.0000 |
| Improve faster | X=76.5957, G=76.5957 |
| Hold and improve | X=99.9979, G=100.0000 |

- B1: Corrective action raises actual performance and closes the gap.
- B2: Lowering the goal also closes the gap, without achieving the original goal.

Anchor the goal and invest in corrective action. A smaller gap does not necessarily mean better performance.

## Escalation

Two firms increase competitive spending in response to each other’s spending.

A and B are competitive spending levels in illustrative units. Each actor seeks a base level of 2 plus a multiple of the other actor’s level. Net adjustments can be negative. No spending ceiling is included.

### Equations

- TA = 2 + gA × B; TB = 2 + gB × A
- GA = TA − A; GB = TB − B
- IA = GA/τA; IB = GB/τB
- dA/dt = IA; dB/dt = IB

Initial stocks: A=12, B=10.

| Symbol | Description | Unit |
|---|---|---|
| A | Spending A | spending units |
| B | Spending B | spending units |
| TA | Desired spending A | spending units |
| TB | Desired spending B | spending units |
| GA | Adjustment gap A | spending units |
| GB | Adjustment gap B | spending units |
| IA | Net adjustment A | spending units/time |
| IB | Net adjustment B | spending units/time |
| gA | Response gain A (default 1.1) | dimensionless |
| gB | Response gain B (default 1.1) | dimensionless |
| tauA | Adjustment time A (default 3) | time |
| tauB | Adjustment time B (default 3) | time |

### Policies and numerical reference results

| Policy | Final stocks at t=40 |
|---|---|
| Mutual escalation | A=97.4733, B=97.4733 |
| Faster response | A=1655.7572, B=1655.7572 |
| Unilateral restraint | A=9.4465, B=12.4000 |
| Coordinated restraint | A=4.0087, B=4.0087 |

- B1: A adjusts toward its desired spending.
- B2: B adjusts toward its desired spending.
- R3: Higher spending by each competitor raises the other competitor’s desired spending.

Reduce competitive response gain, especially through coordinated restraint. Compare total spending rather than declaring a winner.

## Success to the Successful

Two organizational units compete for a fixed investment budget. Past performance influences the distribution of new resources.

The fixed total budget is 10 resource units/time. Allocation is a blend of equal shares and squared performance shares. Both capabilities depreciate at 0.1/time. The nonlinear allocation assumption is illustrative.

### Equations

- share = (1 − f)/2 + f A²/(A² + B²)
- IA = 10 × share; IB = 10 − IA
- dA/dt = ηA × IA − 0.1A
- dB/dt = ηB × IB − 0.1B

Initial stocks: A=12, B=10.

| Symbol | Description | Unit |
|---|---|---|
| A | Capability A | capability units |
| B | Capability B | capability units |
| share | Budget share A | fraction |
| IA | Allocation A | resources/time |
| IB | Allocation B | resources/time |
| f | Performance-based allocation f (default 1) | fraction |
| etaA | Conversion efficiency A (default 1) | capability/resource |
| etaB | Conversion efficiency B (default 1) | capability/resource |

### Policies and numerical reference results

| Policy | Final stocks at t=40 |
|---|---|
| Winner-takes-more | A=97.4837, B=1.1020 |
| Equal allocation | A=49.3110, B=49.2747 |
| Mixed allocation | A=53.5850, B=45.0006 |
| Support disadvantaged B | A=36.4742, B=74.4974 |

- R1: Greater A capability attracts more allocation, further raising A capability.
- R2: Greater B capability reduces A’s share and increases B’s allocation.

Reserve a fair baseline allocation or reduce reliance on past success. Track both units and the total budget.

## Tragedy of the Commons

Two fishing groups increase effort when catch revenue exceeds effort cost; both depend on the same renewable fish stock.

Resource stock S has carrying capacity 100 and logistic regeneration r. Harvest is catchability q times stock times effort. Net returns drive proportional effort adjustment; regulation adds effort retirement. Constant cost per effort is 0.1. No empirical fishery calibration.

### Equations

- HA = qSA; HB = qSB; H = HA + HB
- G = rS(1 − S/100)
- dS/dt = G − H
- dA/dt = a(HA − 0.1A) − uA × A
- dB/dt = a(HB − 0.1B) − uB × B

Initial stocks: S=90, A=6, B=5.

| Symbol | Description | Unit |
|---|---|---|
| S | Shared resource | resource units |
| A | Effort A | effort units |
| B | Effort B | effort units |
| HA | Harvest A | resource units/time |
| HB | Harvest B | resource units/time |
| H | Total harvest | resource units/time |
| G | Regeneration | resource units/time |
| r | Regeneration rate r (default 0.25) | 1/time |
| q | Catchability q (default 0.004) | 1/(effort × time) |
| a | Effort response a (default 1) | effort/catch |
| uA | Regulation A (default 0) | 1/time |
| uB | Regulation B (default 0) | 1/time |

### Policies and numerical reference results

| Policy | Final stocks at t=40 |
|---|---|
| Open access | S=25.4123, A=18.4569, B=15.3808 |
| Unilateral restraint | S=22.0034, A=0.0153, B=38.6655 |
| Shared regulation | S=74.7696, A=8.5325, B=7.1104 |
| Lower catchability | S=51.3291, A=36.1022, B=30.0852 |

- R1: Effort generates harvest revenue and encourages more effort, before costs.
- R2: The same reinforcing incentive operates for B.
- B3: A harvest depletes the common resource and reduces future catch.
- B4: B harvest depletes the same resource and reduces future catch.

Coordinate effort limits or make users bear the cost of depletion. Unilateral restraint alone may shift the burden to the more responsible user.

## Growth and Underinvestment

A growing service business delays capacity expansion until deteriorating service becomes apparent.

Service is min(1,C/X); the investment trigger uses perceived service L, a first-order adjustment. Standard σ is fixed within a run. Growth and loss flows are aggregated as net customer acquisition N. The generic CLD omits depreciation and the direct demand-to-investment scale effect; link polarities are weak where service or investment is capped.

### Equations

- S = min(1, C/X)
- N = X[gS − l(1 − S)]
- dX/dt = N; dL/dt = (S − L)/τ
- gap = max(0, σ − L); I = iX × gap
- dC/dt = I − 0.025C

Initial stocks: X=20, C=40, L=1.

| Symbol | Description | Unit |
|---|---|---|
| X | Customer demand | customer units |
| C | Service capacity | customer units |
| L | Perceived service | fraction |
| S | Actual service | fraction |
| N | Net acquisition | customer units/time |
| gap | Service shortfall | fraction |
| I | Capacity investment | customer units/time |
| g | Acquisition intensity g (default 0.18) | 1/time |
| l | Loss intensity l (default 0.15) | 1/time |
| i | Investment response i (default 0.04) | 1/time |
| tau | Recognition delay τ (default 5) | time |
| sigma | Service standard σ (default 0.8) | fraction |

### Policies and numerical reference results

| Policy | Final stocks at t=40 |
|---|---|
| Delayed underinvestment | X=67.1406, C=31.2509, L=0.4651 |
| Push customer growth | X=141.7832, C=53.4853, L=0.3770 |
| Proactive investment | X=604.8458, C=411.1982, L=0.6798 |
| Higher standard | X=346.4119, C=220.8120, L=0.6374 |

- R1: The customer base drives net acquisition: reinforcing when the net per-customer acquisition rate is positive; otherwise the link is negative.
- B2: More demand strains service and weakens net acquisition.
- B3: Lower service increases the investment shortfall after recognition delay; investment restores capacity and service.

Raise investment responsiveness, shorten recognition delay and maintain an explicit service standard. Compare demand and capacity jointly.
