# Handoff Package

Ship a zip a non-technical recipient can run in Adobe Animate with **no Python, no helpers, no CLI**.

## Package layout

```
<package>/
  build.jsfl          # generator (relocatable; resolve paths from fl.scriptURI)
  README.md           # Chinese instructions for the recipient
  <prebuilt>.fla      # sample result produced by the same package (proof + fallback)
  source/             # original images + audio used by the tutorial
  assets/             # pre-baked PNGs; assets/sheets/*.png for sequences
  data/               # extracted frame data (gen_data.jsfl, spec.jsfl, …)
```

- Use ASCII directory names (`source`, `assets`, `data`) and keep original Chinese file names inside `source/` (percent-encode in URIs).
- Exclude: dev tools (FFDec/JRE/resvg), logs, probes, PSD/large temp dirs, any `.ps1`/watcher.

## Relocatable script header

```js
var SU = String(fl.scriptURI || "");
var PACK = SU.substring(0, SU.lastIndexOf("/")).replace("|", ":");   // file:///C|/... → file:///C:/...
if (PACK.indexOf("file:///") !== 0) { throw new Error("请通过 文件>脚本>运行脚本 运行"); }
var PACK_FS = PACK.replace("file:///", "");   // filesystem prefix for "file:///" + FS + "/..."
var A = PACK_FS + "/assets";                  // used as "file:///" + A + "/" + file
var U = PACK + "/source/";                    // already a file URI prefix
var LOG = PACK + "/build.log";
var OUT_FLA = PACK + "/成品.fla";
```

- `fl.scriptURI` returns the pipe form `file:///C|/...`; normalize exactly once.
- `FLfile.read/write/exists/getSize` and `importFile` want file URIs (`file:///...`), while prefix-building for imports is easiest from the stripped filesystem path. Mixing the two produces `file:///file:///...` and "invalid URI".
- Percent-encode non-ASCII in constructed URIs for `importFile`; literal Chinese works for `fl.saveDocument`/`fl.openDocument` paths on this install.

## Human-friendly script ending

- Do not call `fl.quit()`. Leave the generated document open so the recipient can preview (Ctrl+Enter).
- Publish attempt: save → reopen FLA → `publish()`. If a settings dialog appears, the human clicks 确定; if the SWF is still missing, README instructs `Shift+F12`.
- Do not add busy-wait size polling to shipped scripts (triggers the "script running long" watchdog). Publishing verification belongs in the dev loop, not the handoff.

## Recipient README template (core points)

1. Keep the folder structure; extract anywhere (Chinese paths OK).
2. Animate 2024 → 文件 > 脚本 > 运行脚本 → 选 `build.jsfl`.
3. Click 确定/是 on any prompt (OLE notice, long-script watchdog, export settings).
4. Result: `<prebuilt-name>.fla` opens automatically; press Ctrl+Enter to preview.
5. If no `.swf`: open the FLA and press `Shift+F12`.
6. Re-running rebuilds and overwrites the outputs.
7. Note about antivirus blocking writes into the extracted folder.

## Packaging commands

- Create the zip with Python (preserves UTF-8 names; PowerShell `Compress-Archive` can mangle Chinese names):
  ```python
  import zipfile, os
  with zipfile.ZipFile(zip_path, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
      for dp, _, fns in os.walk(src):
          for f in fns:
              fp = os.path.join(dp, f)
              rel = os.path.relpath(fp, src).replace(os.sep, '/')
              z.write(fp, package_name + '/' + rel)
  ```
- Verify by listing `zipfile.namelist()` and by extracting to a test directory that **differs** from the build path, then run the script there once (path-independence proof).

## Test-run protocol (before shipping)

1. Extract the zip to a temp path (different drive/path).
2. Run the packaged script through Animate CLI; watch the package-local `build.log`.
3. Assert no `ERR` lines, FLA size in the same order of magnitude as the prebuilt sample, and re-open the FLA for structural checks.
4. Delete `build.log` and any test outputs you do not want to ship; keep one known-good prebuilt FLA.