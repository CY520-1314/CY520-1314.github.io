# KT API parity notes

This port treats the uploaded Kotlin source as the behavioral source of truth.

## Directly represented

- Backdrop abstractions and composition.
- Backdrop effect scope and all public effect extension behavior.
- Runtime shader uniform API and shader cache.
- Highlight styles and parameters.
- Outer/inner shadow data and draw passes.
- LiquidButton / LiquidToggle / LiquidSlider / LiquidBottomTabs / LiquidBottomTab behavior and public parameters.
- InteractiveHighlight constants/shader and DampedDragAnimation constants/state.
- SDF shader utility, progress converter, UI sensor.

## Java View substitutions

The following KT/Compose concepts are toolkit-specific rather than reusable public data types:

- `Modifier`
- `DrawScope`, `ContentDrawScope`
- `RowScope`, `ColumnScope`
- `@Composable`
- `remember...`
- Compose `GraphicsLayer`

They map to Android `View` classes, `Canvas` callbacks, child Views, factories, `RenderNode`, `RenderEffect`, and `RuntimeShader`.

## Press highlight difference intentionally introduced

The original KT interaction uses spring-driven press state. This Java build intentionally uses a monotonic linear visual press/release ramp for the press highlight and press-progress-driven indicator effects, because the direct spring version produced a visible release flash on the target Android/AIDE environment. The AGSL shader, geometric calculations, alpha coefficients, lens math, highlight/shadow data, and backdrop sampling remain KT-derived.

## Literal API parity boundary

This is not a byte-for-byte or signature-for-signature copy of every Kotlin function in the repository. Compose-only APIs such as `Modifier.drawBackdrop`, `Modifier.layerBackdrop`, `DrawScope` extension functions, `remember...`, `@Composable` functions, `RowScope`/`ColumnScope`, and platform/demo helpers cannot exist with the same signatures in a Java 7 Android View project. Their behavior is mapped to public Java View classes, setters, callbacks, factories, and renderer methods.

The reusable backdrop/effect/shader/highlight/shadow behavior and the five Liquid component entry points are represented. Demo/catalog screens and unrelated Compose/platform utilities are not claimed as 1:1 public API ports.

## API 33 boundary

Full AGSL lens/highlight RuntimeShader behavior still requires Android 13 / API 33, as in the Android implementation used by the original project. Lower versions retain the available fallback paths but cannot provide an API-33 RuntimeShader result that the platform itself does not support.
