# 组件库

原样收录的第三方组件源码（逐字节复制，未改动）。

## LiquidGlass（液态玻璃）

来源：用户提供的 `液态玻璃.zip`（139226 bytes）→ 解压至 `components/LiquidGlass/`。
包名 `com.liquidglass.java.miba`，Android Java 7 View 体系。

### 组件（5 个 + 主视图）

| 组件 | 文件 | 说明 |
|---|---|---|
| LiquidButton | LiquidButton.java (854 行) | 液态玻璃按钮（胶囊形 48dp 高，48dp 高，16dp 横向 padding，16sp 文字） |
| LiquidToggle | LiquidToggle.java (599 行) | 液态玻璃开关（64×28dp，滑块 40×24dp） |
| LiquidSlider | LiquidSlider.java (694 行) | 液态玻璃滑块（轨道 6dp 高，滑块 40×24dp） |
| LiquidBottomTabs | LiquidBottomTabs.java (1180 行) | 底部导航栏（64dp 高，含滑动指示器） |
| LiquidBottomTab | LiquidBottomTab.java (457 行) | 底部导航的单个 tab |
| LiquidGlassView | LiquidGlassView.java (811 行) | 玻璃基础视图（背景采样+模糊+高光+阴影） |

### 支撑类（34 个）

Backdrop 体系: Backdrop / EmptyBackdrop / RootBackdrop / LayerBackdrop / CanvasBackdrop /
CallbackBackdrop / CombinedBackdrop / TransformedBackdrop / LiquidGlassOverlay / LiquidGlassBackdropLayout
效果: BackdropEffectScope / SimpleGlassEffects / RuntimeShader / RuntimeShaderCache / Shaders / SdfShader
高光/阴影: Highlight / HighlightStyle / Shadow / InnerShadow
交互: InteractiveHighlight / DampedDragAnimation / SpringFloat
其他: GlassShape / GlassBlendMode / ColorUtils / ImageSourceLoader / LuaTableBridge /
      LiquidGlassApi / ActivityBackdropManager / AncestorClipManager / Platform /
      ProgressConverter / UISensor / MainActivity

### 资源

- drawable: arrow_left.png / bank_plus.png / gauge.png / playlist_edit.png / ic_launcher.png
- layout: activity_main.xml

### 文档

LUA_API.md / PUBLIC_API.md / KT_PORT_MAP.md / KT_API_PARITY.md / VALIDATION.txt / SHADER_VALIDATION.txt / LICENSE-ORIGINAL
