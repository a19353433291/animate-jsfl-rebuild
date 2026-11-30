# Reconstruction Strategies

## Decision matrix

| Reference feature | Scriptable? | Preferred approach |
|---|---|---|
| Stage size/fps/bg, layers, folders, instances | Yes | Direct JSFL |
| Classic motion/shape tweens, alpha, advanced color, blend modes | Yes | Keyframes + `tweenType` + element props |
| Frame `stop()` / simple AS3 | Yes | `frames[n].actionScript` |
| Sound on timeline (stream) | Yes | `frame.soundName` + `soundSync="stream"` |
| Bitmap art, linear/radial gradients | Mostly | PNG imports; gradients pre-baked with Pillow |
| Element filters (blur/glow) | No (JSFL filter API unreliable) | Pre-bake blurred PNGs offline |
| Eraser-isolated strokes / hand-drawn shape tween masks | No | Bake per-frame visibility sequences offline |
| SVG import | No (always modal dialog) | Rasterize 4× with resvg, import PNG |
| Animated GIF import | No (frames import transparent) | Sprite sheet + per-frame AS3 offsets |
| Stacked layer masks | Fragile | One isolated mask+child pair per symbol; or bake |

General rule: anything that requires interactive editing (eraser, pen, filter panel, SVG/GIF dialogs) must be converted into **static PNG assets** or **pre-computed frame sequences** before the JSFL stage.

## XFL shape data (FFDec export)

- `DOMDocument.xml` = main scene; `LIBRARY/Symbol *.xml` = symbols. `DOMLayer layerType` gives `mask|guide|folder`; `parentLayerIndex` links mask children/folders.
- `DOMFrame index duration tweenType`, `keyMode`; `<Actionscript><script>` holds AS3; `soundName` on `DOMFrame`.
- `DOMSymbolInstance`: `libraryItemName`, `<matrix>` `a,b,c,d,tx,ty`, `<color>` multipliers/offsets, `<filters>` (`BlurFilter blurX blurY quality`), `blendMode` attribute.
- `DOMShape` uses compact edge strings on `<Edge fillStyle0 fillStyle1 edges="...">`:
  - Commands: `!` moveTo, `|` lineTo, `[` quadratic (control x/y, anchor x/y), `(` cubic.
  - Coordinates are absolute **twips** (÷20 for px). Negative values are valid (shapes centred at origin).
  - Hex tokens `#ABC.DE` = `int(ABC,16) + int(DE,16)/256` twips.
  - Group contours by the non-zero fill style (`fillStyle1` preferred, else `fillStyle0`) and render with `fill-rule="evenodd"` to preserve holes.
  - Fill styles: `SolidColor color`, `BitmapFill bitmapPath` + matrix, `RadialGradient`/`LinearGradient` with `GradientEntry color ratio alpha`.
- Bitmaps are usually wrapped in symbols whose `DOMShape` has a `BitmapFill`; map `bitmapPath` → original file (dimensions identify which asset).

## Mask workaround (when a classic mask must be scripted)

```js
// inside a dedicated symbol, only this pair:
tl.layers[0].name = "child";
// child content at frame 0 .. len-1
tl.setSelectedLayers(0, true);
var ml = tl.addNewLayer("mask", "normal", true);
tl.setSelectedLayers(ml, true);
tl.layers[ml].layerType = "mask";          // BEFORE adding content
// mask keys now
tl.setSelectedLayers(0, true);
tl.layers[0].parentLayer = tl.layers[ml];  // persists as parentLayerIndex
```
- Set mask type immediately after creating the layer; setting it later silently fails to persist.
- Keep one pair per symbol. A mask layer clips every layer beneath it in the same timeline; stacked pairs over-hide each other.

## Eraser / stroke-by-stroke writing

1. Exported per-stroke vectors: each masked child in the reference normally contains the *single stroke* shape; the mask layer contains a moving/scaling rectangle.
2. Window math for offline baking: mask rect in symbol coordinates = `[a*minx+tx, a*maxx+tx] × [d*miny+ty, d*maxy+ty]` where `(minx,miny,maxx,maxy)` are the bar symbol's bounds (px) and `{a,d,tx,ty}` its instance matrix.
3. For each frame, composite `stroke_alpha ∩ window_rect` for all strokes; frames whose window math misaligns can be validated by comparing the full union of strokes to a rendered reference frame (the union must equal the finished glyph).
4. Bake PNG sequences at display resolution or 4×; feed the sprite-sheet pipeline below.

## Sprite sheet + per-frame AS3 offsets (most robust for reveals/writing)

- Grid math: choose cell size and columns so `cols*cw ≤ 2880` and `rows*ch ≤ 2880` (Flash bitmap limit). Example: 85 frames of 184×268 → cell 184×268, 11×8 grid (2024×2144).
- Build one sheet PNG: frames placed at `(i%cols*cw, floor(i/cols)*ch)`, transparent background.
- In Animate:
  ```js
  artSym("seq-sheet", "sheet.png", sheetW, sheetH);      // wrapper MC
  newSym("seqAnim", function (tl) {
    tl.layers[0].name = "seq";
    var el = placeItem(tl, 0, 0, "seq-sheet");
    el.matrix = {a:1,b:0,c:0,d:1,tx:0,ty:0};
    el.name = "s";                                        // AS3-accessible
    for (var f=1; f<n; f++) { /* insertKeyframe copies */ }
    for (var g=0; g<n; g++)
      tl.layers[0].frames[g].actionScript =
        "s.x=" + (-(g%cols)*cw) + ";s.y=" + (-Math.floor(g/cols)*ch) + ";";
  });
  ```
- Place the animation MC on the main timeline with a matrix that maps the cell's art bbox to the target stage rect:
  `a = targetW / artW_sheetPx`, `d = targetH / artH_sheetPx`, `tx = targetX - a*artLeft_sheetPx`, `ty = targetY - d*artTop_sheetPx`.
- Compute `artW/artH` from the last (fully revealed) frame's alpha bbox multiplied by the cell scale; for fixed-canvas effects (ring arcs) map the full canvas instead.
- Benefits: no masks, no GIF, no eraser, one library placement per sequence, exact frame timing (85 frames stay 85).

## Coordinate reconciliation

- Reference matrices are relative to symbol origin `(0,0)` in the decompiled sprite space. When you rebuild a symbol from artwork anchored at its bbox top-left, shift placements by `-bboxMin`: `tx' = a*minx + tx`.
- For wrapped sprites whose internal artwork sits at an offset (e.g. padded/blurred PNGs, off-canvas scroll strips), always derive the offset from the *actual* alpha bbox and compute the placement matrix as above instead of guessing.
- Verify with single-frame renders rather than assuming; a 100 px vertical drift is a common sign of a missing bbox/origin shift.

## Filters and gradients offline

- Blur: bake with Pillow `GaussianBlur(radius*scale)` on a padded canvas; record the padding and compensate in placement.
- Radial gradient: sample stops (`#888888` 0 → `#595959` 0.49 → `#1e1e1e` 1 etc.), draw with per-radius ellipse steps or numpy-free loops.
- Linear gradient overlay: bake a vertical gradient PNG (alpha + colour stops from XFL `GradientEntry`), or paint with Pillow line-by-line.