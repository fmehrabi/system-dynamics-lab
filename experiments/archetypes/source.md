# Fixes That Fail — educational model v0.1.0

## Structural sources
- Kim & Lannon, [Systems Archetypes as Structural Pattern Templates](https://thesystemsthinker.com/systems-archetypes-as-structural-pattern-templates/).
- Kim, [Fixes That Fail: Why Faster Is Slower](https://thesystemsthinker.com/fixes-that-fail-why-faster-is-slower/).

The source explains the balancing symptom-relief loop and the reinforcing delayed adverse-effect loop. The diagram is an independent generic redraw. The equations below are original illustrative assumptions, not transcribed or calibrated from those publications. The maintenance example is hypothetical.

## Equations and units
P'=D−Q−aP+U; U'=(βQ−U)/τ; Q=kP. P(0)=60, U(0)=0, D=2. P has problem units; Q,U,D,aP have problem units/time; k,a have 1/time; β is dimensionless; τ is time; U' is problem units/time². The CLD is deliberately generic and omits D and the extra balancing structural resolution loop P→aP→P. The delay is a first-order adjustment rather than a pure lag.

Simultaneous explicit Euler: dt=0.05, horizon 40, 801 recorded points. No clipping is needed in the allowed parameter box: P(next)=(1−dt(k+a))P+dt(D+U) and U(next)=(1−dt/τ)U+dt βkP/τ preserve nonnegative states. For fixed parameters, the Jacobian has negative trace and determinant (a+k(1−β))/τ. A positive margin implies a stable positive equilibrium P*=D/m, U*=βkP*. At zero margin D>0 precludes equilibrium; a negative margin yields an unstable system with no positive finite equilibrium. Linear model has no physical ceilings.

Presets and Euler results:
- trap: P(40)=226.53479, minimum=34.46378 at t=3.75
- none: P(40)=64.66051, minimum=60.00000 at t=0
- structural: P(40)=16.27684, minimum=16.27684 at t=40
- safer: P(40)=10.12836, minimum=10.12836 at t=40

Reference is the no-quick-fix preset with a=.03; structural policy changes multiple coefficients, so it is not a controlled one-factor comparison. Parameter changes reset the live run rather than creating mid-run interventions. Up to four frozen runs stay in memory until refresh. Curves stop at their recorded time. Animation denotes direction of causal influence, not actual speed. Reduced-motion setting disables animation.

This is an isolated prototype under experiments/archetypes; remove this folder, its home navigation link and CI entries to uninstall.


## Library integration
The Fixes That Fail model is now registered directly in the main Model Library under System Archetypes. The previous catalogue URL remains accessible for existing bookmarks but is no longer linked from the home navigation. The experiment package, engine and model URL are unchanged. The registry entry includes a packagePath for the existing standalone experiment folder and a direct model path.