# Public API overview

All classes below are under `com.liquidglass.java.miba`.

| Area | Public Java/Lua surface |
|---|---|
| Backdrop | `Backdrop`, `EmptyBackdrop`, `RootBackdrop`, `LayerBackdrop`, `CanvasBackdrop`, `CallbackBackdrop`, `CombinedBackdrop`, `TransformedBackdrop` |
| Renderer | `LiquidGlassView`, `LiquidGlassBackdropLayout`, `BackdropEffectScope`, `SimpleGlassEffects` |
| Effects | `effect`, `runtimeShaderEffect`, `blur`, `colorFilter`, `opacity`, `colorControls`, `vibrancy`, `lens` |
| Shape | `GlassShape` with capsule, per-corner radii, copy/components/table parsing |
| Edge light | `Highlight`, `HighlightStyle.Plain`, `.Default`, `.Ambient` |
| Shadow | `Shadow`, `InnerShadow`, `InnerShadow.lerp(...)` |
| Press light | `InteractiveHighlight` with KT constants, pointer/progress/spring state and intensity controls |
| Components | `LiquidButton`, `LiquidToggle`, `LiquidSlider`, `LiquidBottomTabs`, `LiquidBottomTab` |
| Drag state | `DampedDragAnimation` |
| Shader | `RuntimeShader`, `RuntimeShaderCache`, `SdfShader`, `Shaders` |
| Utility | `UISensor`, `ProgressConverter`, `LiquidGlassApi`, `LuaTableBridge` |

## KT component parameter mapping

| KT parameter | Java mapping |
|---|---|
| `LiquidButton(onClick)` | `setOnClickAction(...)` / normal `setOnClickListener(...)` |
| `LiquidButton(backdrop)` | inherited `setBackdrop(...)` |
| `LiquidButton(isInteractive)` | `setInteractive(...)` |
| `LiquidButton(tint)` | `setTint(...)`, `clearTint()` |
| `LiquidButton(surfaceColor)` | `setButtonSurfaceColor(...)`, `clearButtonSurfaceColor()` |
| button `content` slot | `addContentView(...)`, `getContentLayout()`, convenience text API |
| `LiquidToggle(selected)` | `setSelected(...)`, `isSelected()`, `toggle()` |
| `LiquidToggle(onSelect)` | `setOnSelectListener(...)` |
| toggle `backdrop` | `setBackdrop(...)` |
| `LiquidSlider(value)` | `setValue(...)`, `getValue()` |
| `LiquidSlider(onValueChange)` | `setOnValueChangeListener(...)` |
| `LiquidSlider(valueRange)` | `setValueRange(...)` |
| `visibilityThreshold` | getter + range overload |
| slider `backdrop` | `setBackdrop(...)` |
| `LiquidBottomTabs(selectedTabIndex)` | `get/setSelectedIndex(...)`, Lua one-based aliases |
| `onTabSelected` | `setOnTabSelectedListener(...)` |
| `tabsCount/content` | `addTab`, `setTabs(table)`, `clearTabs`, arbitrary `LiquidBottomTab` content |
| bottom tab `content` | arbitrary child Views + PNG/Bitmap/Drawable/resource/bytes/asset/URI helpers |

The Java classes intentionally expose additional getters/setters for Lua reflection, debugging, and dynamic runtime reconfiguration. These are additive and do not replace the KT-derived default behavior.


## Fix7 press-highlight brightness controls

The moving radial spot keeps the KT default visual alpha `0.15`, but Java now applies it through Paint alpha so the raw Canvas/AGSL path is premultiplied correctly. The whole-control `0.08` lift is unchanged.

Java:
```java
button.setPressHighlightSpotAlpha(0.15f);
button.setPressHighlightBaseAlpha(0.08f);
tabs.setPressHighlightSpotAlpha(0.15f);
tabs.setPressHighlightBaseAlpha(0.08f);
```

Lua/table:
```lua
{
  pressHighlightSpotAlpha = 0.15,
  pressHighlightBaseAlpha = 0.08
}
```


## Automatic Backdrop (Fix9)

`LiquidGlassView`, `LiquidButton`, `LiquidSlider`, `LiquidToggle`, and `LiquidBottomTabs` automatically sample the current root View when no explicit backdrop is set. Public controls include `setAutoBackdropEnabled`, `isAutoBackdropEnabled`, `useAutoBackdrop`, and `clearExplicitBackdrop`. `ActivityBackdropManager` exposes the shared root recorder, and `LiquidGlassApi` provides Lua-friendly static aliases.

## Fix13: adaptive LiquidButton foreground

`LiquidButton` now exposes the same Java/Lua-friendly actual-backdrop luminance controls as BottomTabs:

```java
button.setAdaptiveContentColorEnabled(true);
button.setLuminanceThreshold(0.5f);
button.setAdaptiveContentColorAnimationDurationMs(1000L);
button.setAdaptiveContentColorSampleIntervalMs(120L);
float luma = button.getLastBackdropLuminance();
```

Manual `setContentColor(...)` / `setTextColor(...)` disables adaptive foreground for that button.

## Fix21 automatic backdrop architecture

No Lua/Java call is required. `LiquidButton`, `LiquidSlider`, `LiquidToggle`, `LiquidBottomTabs`, and top-level `LiquidGlassView` automatically use the Activity backdrop when no explicit backdrop is set.

The actual glass view is automatically portaled to an internal top-level host while a transparent placeholder preserves its original layout slot. Use `setBackdrop(...)` for explicit/manual behavior or `setAutoBackdropEnabled(false)` to disable automatic backdrop.
