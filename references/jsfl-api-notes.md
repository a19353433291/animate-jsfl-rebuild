# JSFL API Notes (verified on Animate 2024, WIN 24,0,11,4)

## Runtime & paths

- Run: `"D:\...\Adobe Animate 2024\Animate.exe" "C:\...\build.jsfl" -AlwaysRunJSFL`
- `fl.scriptURI` → `file:///C|/Users/.../build.jsfl` (pipe after drive). Normalize:
  ```js
  var PACK = String(fl.scriptURI).substring(0, String(fl.scriptURI).lastIndexOf("/")).replace("|", ":");
  var FS = PACK.replace("file:///", "");   // C:/... for prefixes that will be wrapped in "file:///" later
  ```
- `fl.createDocument("timeline")` creates a classic AS3 document (verified: saved PublishSettings `ActionScriptVersion 3`). `doc.actionsPanel` may be null regardless — not a type indicator.
- Logging: `FLfile.write(LOG_URI, line + "\n", true)`; use `file:///` URIs. Check existence/size with `FLfile.exists` / `FLfile.getSize` (parseInt the result).

## Documents, imports

- `doc.importFile(uri, true)` imports to library. URI **must** be `file:///...`; non-ASCII percent-encode (e.g. `%E5%85%B0%E4%BA%AD%E5%BA%8F.png`); plain Windows paths fail.
- Imports may return `true` yet leave the item missing under dialog interference — verify with a normalized-name scan and retry (≤5).
- SVG import always opens a modal options dialog → unusable for automation; rasterize to PNG instead (resvg `-z 4`).
- Animated GIF import creates per-frame bitmaps, but content can import fully transparent depending on GIF palette/transparency encoding → avoid; bake a sprite sheet.

## Library & symbols

- `doc.library.addNewItem("movie clip"|"graphic", name)` → empty symbol; `doc.library.editItem(name)` enters; `doc.exitEditMode()` leaves (scene timeline restored).
- `doc.convertToSymbol("movie clip", name, "top left")` converts the selection; registration choices: `top left|top center|top right|center left|center|center right|bottom left|bottom center|bottom right`.
- Symbol/library item names may be sanitized (`-`→`_`, sometimes `.`→`_`). Resolve before placing:
  ```js
  function actualItem(nm){
    var it = doc.library.items, norm = nm.replace(/[-_.]/g,"");
    for (var i=0;i<it.length;i++) if (it[i].name==nm) return nm;
    for (var j=0;j<it.length;j++) if (String(it[j].name).replace(/[-_.]/g,"")==norm) return it[j].name;
    return nm;
  }
  ```
- `doc.library.addItemToDocument({x,y}, itemName)`:
  - Symbol instance: `{x,y}` is the registration point position (= `element.matrix.tx/ty`).
  - Raw bitmap: initially placed by center; after setting `width/height`, `element.x/y` behave as left/top; assign `x=0,y=0` to anchor at origin before `convertToSymbol("top left")`.

## Elements

- `el.matrix = {a,b,c,d,tx,ty}` is read/write; setters `x,y,width,height` rescale around the registration point.
- Color: `el.colorAlphaPercent`, `el.colorMode="advanced"` + `colorRedAmount/colorBlueAmount...`, `el.colorMode="brightness"` + `colorBrightnessPercent` (XFL `redOffset` maps to `colorRedAmount`; `redMultiplier 0..1` → brightness −100..0).
- Blend: `el.blendMode = "multiply" | "overlay" | "normal"` on instances.
- Instance name for AS3 access: `el.name = "s"` (wrap sprites in a symbol so the child is a nameable DisplayObject).
- Text: `doc.addNewText(rect)` then `textType="static"`, `font`, `size`, `setTextString`; `doc.breakApart()` converts to shapes. Width readback is unreliable before layout — prefer extracted vector shapes for text art.

## Timeline & frames (0-based)

- `timeline.layers` is a flat array; folders occupy a row and children follow with a larger index.
- `timeline.addNewLayer(name, type, bAddAbove)` types: `normal|folder|mask|masked|guide|guided`. Insert above the selected layer with `true`, below with `false`.
- Folder children: select folder row, `addNewLayer(name,"normal",false)` inserts at folderIndex+1; create top→bottom list in reverse; set `child.parentLayer = folder` explicitly.
- Duplicate names (folder + same-named layer): resolve first occurrence for folder ops, last occurrence for content ops.
- `timeline.currentFrame` setter is unreliable (readback 0). Use:
  ```js
  tl.setSelectedLayers(li, true); tl.setSelectedFrames(f, f, true);
  ```
- Keyframe test: `f < frames.length && frames[f].startFrame === f`. `frames` is a per-frame array; non-key frames repeat their span's `startFrame`.
- Insert: `insertBlankKeyframe(f)` (empty key; inserts on selected layer only), `insertKeyframe(f)` (copies previous content — use for repeated keys), `convertToKeyframes(f1,f2)` (selected range), `removeFrames(f1,f2)`.
- Extend: select current last frame, `insertFrames(n, false)`; clear tail with `insertBlankKeyframe(end)`.
- Repeat-key placement pattern (fast, avoids per-key library calls):
  ```js
  // first key: placeItem; later keys:
  tl.setSelectedLayers(li,true); tl.setSelectedFrames(f,f,true);
  var frs = tl.layers[li].frames;
  if (f >= frs.length || frs[f].startFrame !== f) tl.insertKeyframe(f);
  var el = getLayerElem(tl, li, f); // selectNone + setSelectedFrames + selectAll, filter by el.layer.name
  if (!el) el = placeItem(tl, li, f, item); // fallback
  el.matrix = {...};
  ```
- `frame.tweenType = "motion" | "shape"` on a span's first frame creates classic tweens. `frame.actionScript = "stop();"` writes AS3 on that key.
- Masks: create mask layer and set `layer.layerType="mask"` **before** adding frames/content; associate child with `child.parentLayer = maskLayer`; child type may remain `normal` (XFL persists parentLayerIndex, not the "masked" type). A mask clips every layer below it in the same timeline → wrap each mask+child pair in its own symbol.
- Guides: layer type support is flaky; create the layers, set `guide`/`guided` best-effort and rely on keyframed positions for fidelity.

## Sound

```js
doc.importFile(fileURI_mp3, true);
tl.layers[li].frames[0].soundName = "streamsound1.mp3";
tl.layers[li].frames[0].soundSync = "stream";
```
Extend the sound layer's frames to the movie length. Sound appears as `soundName` in XFL.

## Publish/export

- `doc.exportSWF(uri, true)` opens the "导出 SWF 影片" settings modal — not headless-safe.
- `doc.publish()` from a just-created document can silently no-op; after `fl.saveDocument`, reopen the FLA (`fl.openDocument`) and publish.
- Publishing is asynchronous: do not `fl.closeDocument`/`fl.quit()` immediately or the SWF is truncated (~50 bytes, corrupt zlib). Either poll `FLfile.getSize` until it stabilizes (keep the app open) or leave publishing to the human (`Shift+F12`).
- JSFL watchdog: CPU busy-wait loops trigger "A script has been running for a long time. Continue?" — answers must come from a human or an external clicker; keep loops short in shipped scripts.
- Some installs raise modal "不支持嵌入式 OLE 对象…" during `addItemToDocument` / SVG import; treat as blocking, retry placement after dismissal.