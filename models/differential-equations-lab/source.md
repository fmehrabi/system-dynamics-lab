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

CLD arrows express structural polarity, not material flow; moving dashed traces indicate information influences, solid-flow traces show signed stock changes. Animation is illustrative, not a measure of signal propagation. No Vensim file exists for these educational equations. Instructional review remains pending.

Structural CLDs follow the handout's reinforcing-growth interpretation in the growth regime; the direct effect of X on net rate at fixed negative adequacy can reverse when the system overshoots. The equations and live signed rates govern the actual trajectory. Parameter-corner tests check finite, nonnegative system levels and positive capacity for static combinations, not every possible intervention sequence.
