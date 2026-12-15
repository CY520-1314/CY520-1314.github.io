# LiquidGlass Java 7 / Lua API

Package: `com.liquidglass.java.miba`

This revision keeps the KT-derived renderer/component behavior and exposes the meaningful KT public surface as ordinary public Java methods so Lua bridges can call it without Compose lambdas.

## 1. One static entry point

`LiquidGlassApi` contains public factories for backdrops, shapes, highlight/shadow data, effects, widgets, shaders, sensors, and utilities. Most widgets also have a `(Context, Object config)` factory overload.

```java
LiquidButton button = LiquidGlassApi.button(context, configTable);
LiquidToggle toggle = LiquidGlassApi.toggle(context, configTable);
LiquidSlider slider = LiquidGlassApi.slider(context, configTable);
LiquidBottomTabs tabs = LiquidGlassApi.bottomTabs(context, configTable);
LiquidBottomTab tab = LiquidGlassApi.bottomTab(context, configTable);
LiquidGlassView glass = LiquidGlassApi.glass(context, configTable);
SimpleGlassEffects fx = LiquidGlassApi.effects(effectTable);
```

`LiquidGlassApi.configure(target, table)` can also apply a Lua/Map table after construction.

## 2. Bottom navigation: PNG / Bitmap / Drawable / resource / URI / bytes / assets

Each `LiquidBottomTab` accepts:

- `setIconPng(String)` — normal file path or file/content URI
- `setIconPngFile(File)`
- `setIconUri(String)`
- `setIconBytes(byte[])`
- `setIconAsset(String)`
- `setIconBitmap(Bitmap)`
- `setIconDrawable(Drawable)`
- `setIconResource(int)`
- `setIconObject(Object)` — generic Lua bridge entry
- `setIconSizeDp(float)`
- `setText(...)`, `setTextColor(...)`, `setTextSizeSp(...)`
- `addContentView(View)` — arbitrary content, corresponding to KT's composable content slot

`LiquidBottomTabs` exposes matching create/update helpers. Java indices are zero-based; the `Lua`-named methods are one-based.

```lua
tabs:setTabs({
  {
    text = "首页",
    png = "/sdcard/icons/home.png",
    iconSize = 24,
    textSize = 10
  },
  {
    text = "设置",
    png = "/sdcard/icons/settings.png"
  },
  {
    text = "关于",
    asset = "icons/about.png"
  }
})

tabs:setSelectedLuaIndex(1, false)
tabs:setLuaTabPng(2, "/sdcard/icons/settings2.png")
tabs:setLuaTabText(3, "About")
```

Accepted tab-table keys include:

- text: `text`, `title`, `label`, `name`
- file/PNG: `png`, `iconPath`, `path`, `file`
- URI: `uri`, `contentUri`
- asset: `asset`, `assetPath`
- resource: `iconRes`, `iconResource`, `resId`
- bytes: `iconBytes`, `bytes`
- objects: `bitmap`, `iconBitmap`, `drawable`, `iconDrawable`, generic `icon`
- dimensions: `iconSize`, `iconSizeDp`, `textSize`, `textSizeSp`
- styling: `textColor`, `enabled`, `alpha`, `contentDescription`

Whole navigation tables can include `tabs`, `selectedIndex`, `selectedLuaIndex`, `accentColor`, `containerColor`, `pressHighlightIntensity`, `releaseFlashProtection`, `panel`, and `indicator`.

## 3. Press highlight: exact KT default path

The default Java behavior is now a direct port of `InteractiveHighlight.kt`:

- press progress spring: damping ratio `0.5`, stiffness `300`, threshold `0.001`
- position spring: damping ratio `0.5`, stiffness `300`
- full-surface additive alpha `0.08 * pressProgress`
- radial additive alpha `0.15 * pressProgress`
- fallback alpha `0.25 * pressProgress`
- radius `minDimension * 1.5`
- release animates the same spring back to `0`; there is no linear fade envelope
- release also animates the pointer position back to the original down position, matching the KT source

`setPressHighlightIntensity(...)` remains as an optional Java/Lua extension. `1.0` is the KT default.

The old `setReleaseFlashProtection(...)` and `setPressHighlightFade*Ms(...)` methods are retained only so older Lua scripts do not fail method lookup. They do not alter the exact-KT animation path.

## 4. Generic glass table

`LiquidGlassView.applyConfig(Object)` supports public `drawBackdrop`-style parameters plus Lua conveniences:

```lua
glass:applyConfig({
  cornerRadiusDp = 28,
  surfaceColor = 0x18ffffff,
  effects = {
    vibrancy = true,
    blur = 8,
    refractionHeight = 24,
    refractionAmount = 24,
    depthEffect = true,
    chromaticAberration = true
  },
  highlight = {
    width = 0.5,
    blurRadius = 0.25,
    alpha = 1,
    style = { type="default", angle=45, falloff=1 }
  },
  shadow = { radius=24, offsetY=4, color=0xff000000, alpha=0.1 },
  innerShadow = false
})
```

The view also exposes direct setters/getters for shape, backdrop, effects, vibrancy, blur, lens, color controls, opacity, highlight, outer shadow, inner shadow, surface color, draw callbacks, exported backdrop, and DP/PX helpers.

## 5. Component tables

### LiquidButton

Keys include `text`, `backdrop`, `interactive`, `tint`, `surfaceColor`, `pressHighlightIntensity`, `releaseFlashProtection`, `textColor`, `textSize`, `onClick`, and every inherited generic glass key (`shape`, `effects`, `highlight`, `shadow`, `innerShadow`, etc.).

### LiquidToggle

Keys include `backdrop`, `selected/checked/value`, `animated`, `accentColor`, `trackColor`, `pressHighlightIntensity`, `onSelect`, `thumb`, `enabled`, `alpha`.

### LiquidSlider

Keys include `backdrop`, `value`, `rangeStart/min`, `rangeEnd/max`, `visibilityThreshold`, `animated`, `accentColor`, `trackColor`, `pressHighlightIntensity`, `onValueChange`, `thumb`, `enabled`, `alpha`.

### LiquidBottomTabs

Keys include `tabs/items/data`, `selectedIndex`, `selectedLuaIndex`, `accentColor`, `containerColor`, `pressHighlightIntensity`, `releaseFlashProtection`, `onTabSelected`, `panel`, `indicator`, `enabled`, `alpha`.

## 6. Effect API

`SimpleGlassEffects` is the easiest Lua-facing effect chain and exposes getters/setters/clear methods for:

- `vibrancy`
- `colorControls(brightness, contrast, saturation)`
- `opacity`
- `blur`
- `lens(refractionHeight, refractionAmount, depthEffect, chromaticAberration)`

`BackdropEffectScope` keeps the lower-level KT-style API public: `effect`, `runtimeShaderEffect`, `colorFilter`, `opacity`, `colorControls`, `vibrancy`, `blur`, `lens`, shader obtain/cache/reset, size/density/padding/shape/renderEffect getters.

## 7. Highlight / Shadow data objects

`Highlight`, `HighlightStyle`, `Shadow`, `InnerShadow`, and `GlassShape` expose constructors, getters, data-class-like `copy`/`componentN` methods where meaningful, `with...` methods, equality/toString, and `fromConfig(Object)` table factories.

## 8. RuntimeShader / utilities

Public utilities include:

- `RuntimeShader`: all KT float/int/color uniform overloads plus Android shader/buffer input interop
- `RuntimeShaderCache`: obtain/get/contains/remove/size/clear
- `SdfShader`: Bitmap, PNG, bytes, asset, URI factories and apply methods
- `UISensor`: gravity values/start/stop/availability
- `ProgressConverter.DEFAULT`
- `DampedDragAnimation`: value/progress/target/press/scale/velocity and press/release/update/snap/animate methods
- all `Backdrop` implementations and their meaningful getters/draw methods

Compose-only types such as `Modifier`, `DrawScope`, `RowScope`, `ColumnScope`, `@Composable`, and `remember` cannot exist as Java View objects. Their public behavior is mapped to ordinary Views, setters, listeners, callbacks, and factories instead of creating fake APIs.


## Legacy highlight timing methods

Older builds exposed `highlightFadeInMs`, `highlightFadeOutMs`, `setPressHighlightFade*Ms(...)`, and `releaseFlashProtection`. Exact-KT mode keeps these names only for source/Lua compatibility; the values are ignored by the default `InteractiveHighlight` spring path.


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


## Automatic backdrop (Fix9)

All glass controls now default to automatic Activity/View-tree sampling. A normal Lua layout does **not** need `LiquidGlassBackdropLayout` or `setBackdrop()`.

```lua
{
  LinearLayoutCompat;
  layout_width="fill";
  layout_height="fill";
  background="/sdcard/background.png";
  {
    LiquidButton;
    layout_width="120dp";
    layout_height="50dp";
  };
}
```

Optional methods: `setAutoBackdropEnabled(boolean)`, `useAutoBackdrop()`, `clearExplicitBackdrop()`. An explicit `setBackdrop(...)` overrides auto mode. For a static scene, `LiquidGlassApi.setAutoBackdropContinuous(view, false)` can reduce capture work; call `LiquidGlassApi.invalidateAutoBackdrop(view)` when the normal background changes.

## Fix12: BottomTabs adaptive black/white icon + text

The Java/Lua BottomTabs can sample the actual automatic backdrop behind the bar and adapt generated PNG/icon + label color:

```lua
玻璃控件3:applyConfig({
  adaptiveContentColor = true,
  luminanceThreshold = 0.5,
  contentColorAnimationMs = 1000
})
```

Direct methods:

```lua
玻璃控件3:setAdaptiveContentColorEnabled(true)
print(玻璃控件3:getLastBackdropLuminance())
玻璃控件3:refreshAdaptiveContentColor()
```

Manual override disables adaptive mode:

```lua
玻璃控件3:setContentColor(0xffffffff)
```


## Fix13 adaptive button content

`LiquidButton` and `LiquidBottomTabs` now both support real-backdrop adaptive black/white content color. It is enabled by default.

```lua
button:setAdaptiveContentColorEnabled(true)
button:setLuminanceThreshold(0.5)
button:setAdaptiveContentColorAnimationDurationMs(1000)
print(button:getLastBackdropLuminance())
```

Table keys: `adaptiveContentColor`, `contentColor`, `luminanceThreshold`, `contentColorAnimationMs`. Calling `setTextColor()` or `setContentColor()` disables adaptive color for that button.

## Fix22: KT geometry rebuild

Fix22 rebuilds Button / Toggle / Slider / BottomTabs around the original KT dimensions and alignment rules.

Recommended intrinsic visual sizes when you do not need a larger touch/layout slot:

```lua
-- LiquidButton.kt
layout_height="48dp"

-- LiquidToggle.kt
layout_width="64dp"
layout_height="28dp"

-- LiquidSlider.kt thumb determines the natural height
layout_height="24dp"

-- LiquidBottomTabs.kt
layout_height="64dp"
```

You may still give Toggle/Slider a taller layout slot. Their actual track/thumb layers are now vertically centered exactly like Compose `Alignment.CenterStart`; the visual glass layer is not pinned to the top anymore.

The KT AGSL lens strings are unchanged in Fix22. AutoPortal is only the Java/Lua automatic-backdrop bridge.
