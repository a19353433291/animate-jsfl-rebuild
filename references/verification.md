# Verification

## 1. SWF header (ground truth)

Parse manually (no dependencies):

```python
import zlib, struct
def header(path):
    d = open(path, 'rb').read()
    sig = d[:3].decode()
    body = zlib.decompress(d[8:]) if sig == 'CWS' else d[8:]
    nb = body[0] >> 3
    rb = (5 + 4*nb + 7)//8
    bits = ''.join(f'{x:08b}' for x in body[:rb])
    n = int(bits[:5], 2); vals = []
    for i in range(4):
        s = bits[5+i*n:5+(i+1)*n]; v = int(s, 2)
        if s[0] == '1': v -= 1 << n
        vals.append(v/20)
    pos = rb
    fps = struct.unpack('<H', body[pos:pos+2])[0]/256
    frames = struct.unpack('<H', body[pos+2:pos+4])[0]
    return sig, (vals[1]-vals[0], vals[3]-vals[2]), fps, frames
```

A freshly published but truncated SWF is ~32–50 bytes and fails `zlib.decompress` ("incorrect header check"). Treat header parse failure as publish failure, regardless of `publish()` return values.

## 2. Render reference vs produced frames

- FFDec: `java -jar ffdec.jar -export frame <outdir> <file.swf>` → `1.png … N.png` (1-based).
- Compare key frames (start, transitions, holds, end):
  ```python
  from PIL import Image, ImageChops
  r = Image.open(ref); g = Image.open(gen).convert('RGB')
  diff = ImageChops.difference(r, g); mean = ...  # or resize(1,1)
  canvas = stack vertically for eyeballing
  ```
- Mean-diff thresholds are unreliable for global palette shifts; always eyeball the stacked image. Background re-compression alone can add ~15–20 mean diff.
- For reveal animations compare the *last* frame of the sequence (must equal the finished artwork) and 2–3 intermediates.

## 3. Structural FLA checks (no Animate needed)

A `.fla` is a zip (XFL). Assert:

- `DOMDocument.xml`: stage `frameRate`, `backgroundColor`, layer count, folder ordering, `soundName` on the music layer, `<Actionscript>` at the expected frame indices.
- Animation symbols: expected frame counts (e.g. 85/61/61/14), per-frame ActionScript count equals frame count, instance `name="s"` present, bitmap sheet item exists and is non-empty when opened with Pillow (opacity > 0, colours present).
- Mask symbols: `DOMLayer layerType="mask"` on the mask and `parentLayerIndex` on the child.
- Bitmap swaps: open referenced `LIBRARY/*.png` and assert alpha coverage / dominant colours (catches transparent-frame import failures).

## 4. Acceptance checklist

- [ ] header: stage size, fps, frame count equal to reference.
- [ ] layer/folder names and main frame milestones match the tutorial/SWF.
- [ ] every animation symbol frame count and per-frame AS present.
- [ ] sound item name on the music layer; sound stream sync if required.
- [ ] all `stop()` frame scripts present (e.g. 300/20/21/14).
- [ ] key-frame visual comparison passes for intro, transitions and finale.
- [ ] produced FLA reopens in Animate without recovery prompts.

`scripts/validate_swf.py` automates header parse plus optional frame export/comparison.