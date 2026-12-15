# Kotlin -> Java 7 port map

This tree was rebuilt from the uploaded `AndroidLiquidGlass-kmp` sources, using the uploaded `Application3` project only as the Android/Gradle shell.

Package: `com.liquidglass.java.miba`

## Core backdrop library

| Original Kotlin | Java 7 port |
|---|---|
| `Backdrop.kt` | `Backdrop.java` |
| `BackdropEffectScope.kt` | `BackdropEffectScope.java` |
| `DrawBackdropModifier.kt` | `LiquidGlassView.java` |
| `Platform.kt` | `Platform.java` |
| `RuntimeShader.kt` | `RuntimeShader.java` |
| `RuntimeShaderCache.kt` | `RuntimeShaderCache.java` |
| `backdrops/CanvasBackdrop.kt` | `CanvasBackdrop.java` |
| `backdrops/CombinedBackdrop.kt` | `CombinedBackdrop.java` |
| `backdrops/EmptyBackdrop.kt` | `EmptyBackdrop.java` |
| `backdrops/LayerBackdrop.kt` + `LayerBackdropModifier.kt` | `LayerBackdrop.java`, `LiquidGlassBackdropLayout.java`, `RootBackdrop.java` |
| transformed `rememberBackdrop(...)` use in catalog | `TransformedBackdrop.java` |
| `effects/Blur.kt` | `BackdropEffectScope.blur(...)` |
| `effects/ColorFilter.kt` | `colorFilter`, `opacity`, `colorControls`, `vibrancy` |
| `effects/Lens.kt` | `BackdropEffectScope.lens(...)` |
| `effects/RenderEffect.kt` | `effect(...)`, `runtimeShaderEffect(...)` |
| `highlight/Highlight.kt` | `Highlight.java` |
| `highlight/HighlightStyle.kt` | `HighlightStyle.java` |
| `highlight/HighlightModifier.kt` | highlight pass inside `LiquidGlassView.java` |
| `shadow/Shadow.kt` | `Shadow.java` |
| `shadow/ShadowModifier.kt` | outer-shadow pass inside `LiquidGlassView.java` |
| `shadow/InnerShadow.kt` | `InnerShadow.java` |
| `shadow/InnerShadowModifier.kt` | inner-shadow pass inside `LiquidGlassView.java` |
| `internal/Shaders.kt` | `Shaders.java` |
| `internal/InverseLayerScope.kt` | inverse scale/rotation path in `LiquidGlassView.java` |
| `internal/Paint.kt` | framework `BlurMaskFilter` / `RuntimeShader` paths |
| `internal/RenderEffect.kt` | framework `RenderEffect` paths in `BackdropEffectScope.java` |

## Catalog example components

| Original Kotlin | Java 7 port |
|---|---|
| `components/LiquidButton.kt` | `LiquidButton.java` |
| `components/LiquidToggle.kt` | `LiquidToggle.java` |
| `components/LiquidSlider.kt` | `LiquidSlider.java` |
| `components/LiquidBottomTabs.kt` | `LiquidBottomTabs.java` |
| `components/LiquidBottomTab.kt` | `LiquidBottomTab.java` |
| `utils/InteractiveHighlight.kt` | `InteractiveHighlight.java` |
| `utils/DampedDragAnimation.kt` | `DampedDragAnimation.java` + `SpringFloat.java` |
| `utils/DragGestureInspector.kt` | component touch handling that feeds the same drag callbacks |

## Values copied from KT, not visually guessed

- `Highlight.Default`: width `0.5dp`, blur `0.25dp`, alpha `1`, default directional style.
- default directional highlight: white alpha `0.5`, Plus blend, angle `45deg`, falloff `1`.
- ambient highlight: intensity `0.38`, SrcOver.
- plain highlight: white alpha `0.38`, Plus.
- `Shadow.Default`: radius `24dp`, offset `(0, 4dp)`, black alpha `0.1`.
- `InnerShadow.Default`: radius `24dp`, offset `(0, 24dp)`, black alpha `0.15`.
- ordinary `drawBackdrop`: default highlight + default shadow; inner shadow is `null` by default.
- vibrancy saturation: `1.5`.
- color controls luminance constants: `0.213 / 0.715 / 0.072`.
- lens passes `-refractionAmount` into the shader and uses `(-padding, -padding)` as the offset uniform.
- effect chaining is `outer(other, current)` exactly as in the Android actual KT implementation.

## Drawing order

The modifier ordering was re-derived from the KT modifier chain. Final visual order is:

1. outer Shadow
2. clipped glass body:
   - onDrawBehind
   - sampled backdrop + effect chain
   - onDrawSurface
   - interactive/content-background pass
   - child content
   - onDrawFront
3. Highlight
4. InnerShadow, when supplied

## Shader verification

The following Java AGSL strings are generated from / checked against the uploaded KT text after expanding `RoundedRectSDF`:

- `ROUNDED_RECT_REFRACTION`
- `ROUNDED_RECT_REFRACTION_WITH_DISPERSION`
- `DEFAULT_HIGHLIGHT`
- `AMBIENT_HIGHLIGHT`
- `INTERACTIVE_HIGHLIGHT`

Validation reports byte-for-byte equality for all five strings.

## Framework replacement

Compose `GraphicsLayer` cannot exist in a Java-only View project. Its Android-side role is replaced by public framework primitives:

- `RenderNode` recording for backdrop/display-list capture.
- `RenderEffect` chaining for blur/color/lens.
- `RuntimeShader` for the original AGSL.
- explicit View/window-coordinate alignment and inverse owner scale/rotation for `LayerBackdrop` semantics.

This is a source/behavior port, not a claim that Compose's private layout/render implementation and the View toolkit are internally identical.

## Lua/public API revision

The Java public surface now also includes:

| Original KT public utility | Java 7 / Lua surface |
|---|---|
| `ProgressConverter` / `ProgressConverter.Default` | `ProgressConverter.java` / `ProgressConverter.DEFAULT` |
| `UISensor`, `rememberUISensor()` | `UISensor.java`, `LiquidGlassApi.uiSensor(context)` |
| `SdfShader(ImageBitmap)`, `rememberSdfShader(...)` | `SdfShader.java`, Bitmap/PNG/assets factories in `LiquidGlassApi` |
| `RuntimeShader` uniform setters | same public setter overloads plus Android input shader/buffer access |
| Compose default-argument data classes | Java constructor overloads + getters + `with...` helpers |
| Compose component parameters | public setters/getters/listeners on each component |
| `LiquidBottomTab` composable content | arbitrary child Views plus PNG/Bitmap/Drawable/resource/text helpers |
| tabs content lambda | `addTab`, `addTabPng`, `setTabs(Object)`, `applyConfig(Object)` |

`LuaTableBridge` is intentionally reflection-based and has no dependency on a specific Lua runtime. It accepts Java collection types directly and common Lua table objects exposing a length and indexed/keyed `get` methods.

### Interactive highlight release correction

The KT `InteractiveHighlight` constants remain unchanged (`spring(0.5,300)`, 0.08 base alpha, 0.15 radial alpha). The Java visible spring progress is bounded at 0 and 1. This prevents an under-damped release from crossing below zero and later becoming positive for a second frame, which was the source of the visible release flash in the previous Java build.
