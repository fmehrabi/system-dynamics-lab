# Six classic dynamic behaviors — educational model specification

The six qualitative patterns and variable names follow the teaching handout. These equations are original illustrative choices, not equations transcribed from the handout or calibrated models.

Time: 0–20 arbitrary units, simultaneous explicit Euler, DT=0.05. X = System Level; F = signed net rate, units/time; r = fractional rate except oscillation (dimensionless correction strength α). Net accumulated change = X−X₀.

| Behavior | Equations | Feedback |
|---|---|---|
| Exponential growth | X′=rX | R |
| Goal-seeking | X′=r(G−X) | B |
| S-shaped growth | X′=rX(1−X/K) | R+B |
| Oscillation | X′=F; P′=(X−P)/τ; F′=(2α(G−P)/τ−F)/τ | B with delays |
| Growth with oscillation | X′=rXA; A′=(1−X/K−A)/τ | R + delayed B |
| Overshoot and collapse | X′=rX(1−X/K); K′=−qXK/K₀ | R + two B loops |

P: perceived level; F: corrective action rate state in oscillation; A: delayed resource adequacy; K: carrying capacity; G: goal; τ: lumped first-order delay; q: erosion coefficient; K₀: initial capacity. Oscillation uses two lumped lags rather than identifying every administrative/measurement/execution delay separately; growth with oscillation uses one aggregate adequacy lag. Delay marks represent modeled lags, not exact transport delays. Initial P=X₀, F=0, A=1−X₀/K, K=K₀. Other settings can produce different trajectories. Capacity does not regenerate in the collapse model. Interventions preserve states; changing initial level or initial capacity starts a new run. Historical inspection is read-only.

CLD arrows express causal direction and polarity; animated dashed traces indicate link direction, not material flow or signal speed. Stock-and-flow diagrams are intentionally omitted from this teaching view so students can focus on feedback structure, equations and behavior graphs. No Vensim file exists for these educational equations. Instructional review remains pending.

Structural CLDs follow the handout's reinforcing-growth interpretation in the growth regime; the direct effect of X on net rate at fixed negative adequacy can reverse when the system overshoots. The equations and live signed rates govern the actual trajectory. Parameter-corner tests check finite, nonnegative system levels and positive capacity for static combinations, not every possible intervention sequence.

## Scenario comparison and equation guide

Save current run captures immutable copies of recorded states and interventions through the current elapsed time; no extrapolation is performed. Up to four runs per behavior remain in browser memory until the page is refreshed; reset, parameter changes and behavior switches do not delete them. The first saved run is Baseline. Current-run curves and visible saved curves share the same axes; rate area and tangent refer to the current run only. Saved parameter labels describe the final settings, with intervention count when applicable. The guide explains symbols, composite terms and dimensions for each model. In CLDs, ± denotes the conditional direct effect of X on growth at fixed adequacy; R* refers to the positive-adequacy growth regime. The collapse diagram additionally shows the capacity-to-erosion link and its local balancing loop, as required by the implemented erosion law.


## CLD-only presentation

The six behavior pages use a two-by-two learning layout: CLD and differential equations on the upper row, stock-over-time and rate-of-change charts below. The synchronized state summary sits under the CLD. Stock-and-flow diagrams are intentionally not rendered in this view. Causal links are drawn as curved arrows with polarity signs; delay markers (Ⅱ) appear only on links represented by first-order lag states; loop labels R and B identify reinforcing and balancing feedback. Parameters are shown only when useful for reading the loop; the equation guide defines all model parameters.

## Classic circular CLDs (0.10.0)

The layout follows the handout's circular visual grammar, with labels instead of boxes. In logistic, oscillatory growth and collapse, relative net growth rate g = rA (A = 1−X/K in instantaneous cases) distinguishes reinforcing and limiting paths. The direct X-to-net-growth link at fixed g has polarity ±; R* reinforces when g is positive. Oscillation has two modeled first-order lags; in growth with oscillation both X and K feed the same adequacy lag. Collapse includes the local balancing loop K → capacity erosion → K implied by the implemented erosion law. These are structural summaries, not exact copies of the handout or material-flow diagrams. Animated highlights indicate causal direction only and are disabled on pause or with reduced motion. The numerical engine and scenario behavior are unchanged.

## Independent library entries

Each of the six behavior cards opens this workspace with a validated `?behavior=` query parameter. The behavior selector is locked on dedicated entry points; the original unqualified workspace remains available for switching between all modes. Each session has its own in-memory scenarios. Card previews use the default engine trajectories and the current CLD geometry. The six entries remain draft educational models pending instructional review.
