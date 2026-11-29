# Replacement content: `models/differential-equations-lab/source.md`

**Destination in the repository:** `models/differential-equations-lab/source.md`

Copy the complete contents of the code block below into the existing file at that path. Keep the original filename and extension in GitHub; this `.md` file is only a convenient carrier.

```markdown
# Differential Equations in Action — original educational model specification

This module is a native browser teaching model, not a transcription of a Vensim MDL. This file is its authoritative source specification.

- Stock X: units; initial X = 20 units by default.
- Time: arbitrary time units, 0 to 20; explicit Euler step 0.05.
- Net flow F = dX/dt, units/time. Displayed inflow = max(F,0), outflow = max(-F,0).
- Linear: F = c (default c=5 units/time).
- Exponential growth: F = r X.
- Exponential decay: F = -r X.
- Goal-seeking: F = r (G-X).
- Logistic: F = r X (1-X/K).
- r=0.25/time, G or K=100 units by default. Bounds are educational UI limits, not physical laws.
- Euler update: X(next)=X+DT*F. Signed accumulated change is X-X(initial), equal to the sum of applied Euler flow increments.
- The simulation history is preserved under interventions. A new parameter value changes the instantaneous flow, not the stock. At the intervention timestamp the displayed rate is the right-hand rate. Area bars use the actual applied flow from the preceding interval.
- The moving tangent represents the derivative of the continuous equation at the current state, not a fitted slope.
- No native Vensim file exists for these original equations. Not validated against Vensim. Draft until browser tests and instructional review are complete.

- The time microscope inspects recorded states without altering the simulation. At an intervention time the saved row uses the post-intervention parameters; the vertical rate jump shows the pre- and post-intervention derivative.
- The mechanism panel decomposes the logistic equation into rX (growth) minus rX²/K (capacity pressure); these are algebraic contributions to a net flow, not independently measured physical flows.
```
