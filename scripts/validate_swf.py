#!/usr/bin/env python3
"""Validate a published SWF against a reference.

Header mode (no dependencies):
  python validate_swf.py --swf out.swf --header-only

Frame comparison (requires FFDec + Java):
  python validate_swf.py --swf out.swf --ref <reference_frame_dir> \
      --frames 1,60,105,150,240,300 --out <cmp_dir> \
      --java <java.exe> --ffdec <ffdec.jar>

Prints a compact report; exit code 1 on header parse failure or missing outputs.
"""
import argparse
import os
import struct
import subprocess
import sys
import zlib


def swf_header(path):
    d = open(path, 'rb').read()
    sig = d[:3].decode('latin-1')
    body = zlib.decompress(d[8:]) if sig == 'CWS' else d[8:]
    nb = body[0] >> 3
    rb = (5 + 4 * nb + 7) // 8
    bits = ''.join(f'{x:08b}' for x in body[:rb])
    n = int(bits[:5], 2)
    vals = []
    for i in range(4):
        s = bits[5 + i * n:5 + (i + 1) * n]
        v = int(s, 2)
        if s[0] == '1':
            v -= 1 << n
        vals.append(v / 20)
    pos = rb
    fps = struct.unpack('<H', body[pos:pos + 2])[0] / 256
    frames = struct.unpack('<H', body[pos + 2:pos + 4])[0]
    return {'sig': sig, 'size': (round(vals[1] - vals[0], 2), round(vals[3] - vals[2], 2)),
            'fps': fps, 'frames': frames, 'bytes': len(d)}


def export_frames(java, jar, swf, outdir):
    os.makedirs(outdir, exist_ok=True)
    subprocess.run([java, '-jar', jar, '-export', 'frame', outdir, swf],
                   check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def compare(refdir, gendir, frames, outdir):
    from PIL import Image, ImageChops
    os.makedirs(outdir, exist_ok=True)
    rows = []
    for k in frames:
        rp = os.path.join(refdir, f'{k}.png')
        gp = os.path.join(gendir, f'{k}.png')
        if not (os.path.exists(rp) and os.path.exists(gp)):
            rows.append((k, 'missing'))
            continue
        r = Image.open(rp).convert('RGB')
        g = Image.open(gp).convert('RGB')
        if r.size != g.size:
            g = g.resize(r.size)
        gray = ImageChops.difference(r, g).convert('L')
        hist = gray.histogram()
        mean = sum(i * c for i, c in enumerate(hist)) / max(1, sum(hist))
        rows.append((k, round(mean, 2)))
        canvas = Image.new('RGB', (r.width, r.height * 2 + 10), (30, 30, 30))
        canvas.paste(r, (0, 0))
        canvas.paste(g, (0, r.height + 10))
        canvas.save(os.path.join(outdir, f'cmp_{k}.png'))
    return rows


def main(argv=None):
    ap = argparse.ArgumentParser(description='SWF header check + reference frame comparison')
    ap.add_argument('--swf', required=True)
    ap.add_argument('--header-only', action='store_true')
    ap.add_argument('--ref', help='directory of 1-based reference frame PNGs')
    ap.add_argument('--frames', default='1,60,105,150,240,300')
    ap.add_argument('--out', default=None, help='comparison output dir (default: <swf-dir>/cmp)')
    ap.add_argument('--java', default=os.environ.get('JAVA_EXE', ''))
    ap.add_argument('--ffdec', default=os.environ.get('FFDEC_JAR', ''))
    args = ap.parse_args(argv)

    try:
        h = swf_header(args.swf)
    except Exception as e:
        print(f'HEADER FAIL: {e} (file is likely truncated/corrupt)')
        return 1
    print(f"header: sig={h['sig']} size={h['size'][0]}x{h['size'][1]} "
          f"fps={h['fps']:.4g} frames={h['frames']} bytes={h['bytes']}")
    if args.header_only:
        return 0
    if not args.ref:
        print('no --ref given: header-only done')
        return 0
    if not (args.java and args.ffdec and os.path.exists(args.java) and os.path.exists(args.ffdec)):
        print('Java/FFDec not configured: pass --java/--ffdec or set JAVA_EXE/FFDEC_JAR')
        return 1

    base = os.path.dirname(os.path.abspath(args.swf)) or '.'
    outdir = args.out or os.path.join(base, 'cmp')
    gendir = os.path.join(outdir, '_generated')
    export_frames(args.java, args.ffdec, args.swf, gendir)
    frames = [int(x) for x in args.frames.split(',') if x.strip()]
    rows = compare(args.ref, gendir, frames, outdir)
    print('frame | mean-diff')
    for k, v in rows:
        print(f'{k} | {v}')
    return 0


if __name__ == '__main__':
    sys.exit(main())