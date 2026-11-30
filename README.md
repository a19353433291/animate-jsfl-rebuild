# animate-jsfl-rebuild

**Rebuild legacy Flash (SWF/FLA) animation projects inside Adobe Animate 2024 using JSFL automation — with an agent skill, reusable helper scripts, and a field-tested playbook.**

> 在 Adobe Animate 2024 中用 JSFL 自动化重建旧 Flash 动画工程。本仓库同时是一个 **agent skill**（`SKILL.md` 标准结构）、一套可复用的探针/校验脚本，以及一次真实案例（书法教学动画，550×400 / 12fps / 300 帧）沉淀下来的方法论。

## What's inside

| Path | Purpose |
|---|---|
| `SKILL.md` | Skill entry (YAML frontmatter + 5-phase workflow + hard-won rules). Load it in Qoder / any SKILL.md-compatible agent. |
| `references/jsfl-api-notes.md` | Verified Animate 2024 JSFL behavior: 0-based frames, name sanitisation, masks, folders, imports, sound, async publish. |
| `references/reconstruction-strategies.md` | Strategy matrix (tween/mask/eraser/filter/SVG/GIF), XFL edge-string grammar, sprite-sheet + per-frame AS3 math. |
| `references/verification.md` | SWF header parsing, FFDec frame rendering, PIL diff, XFL structural assertions, acceptance checklist. |
| `references/handoff-package.md` | Relocatable script header (`fl.scriptURI`), human-runnable package layout, publish caveats, README template. |
| `scripts/jsfl_probe.jsfl` | Zero-dependency capability probe. Run it once in Animate; writes `jsfl_probe.log` beside itself. |
| `scripts/validate_swf.py` | Header check (stage/fps/frame count) + optional FFDec reference-frame comparison. |
| `scripts/animate_dialog_helper.ps1` | Dev-only watchdog/dialog helper (`-Seconds N`). Never ship it with end-user packages. |
| `examples/hello.jsfl` | Minimal runnable demo: stage setup, drawing, symbol, classic tween, frame script, save. |

## Install as an agent skill

Copy (or symlink) this folder to one of:

- User-level: `~/.qoder-cn/skills/animate-jsfl-rebuild/`
- Project-level: `<project>/.qoder/skills/animate-jsfl-rebuild/`
- Claude-style agents: `~/.claude/skills/animate-jsfl-rebuild/`

The folder name must equal the `name` in `SKILL.md`.

## Quick start

```bash
# 1. Capability probe (opens Animate, writes a log, quits)
"C:/Program Files/Adobe/Animate/Adobe Animate 2024/Animate.exe" \
  "scripts/jsfl_probe.jsfl" -AlwaysRunJSFL

# 2. Check a reference SWF
python scripts/validate_swf.py --swf reference.swf --header-only

# 3. Compare a produced SWF against FFDec-exported reference frames
python scripts/validate_swf.py --swf out.swf --ref ./ref_frames \
  --frames 1,60,105,150,240,300 \
  --java .../java.exe --ffdec .../ffdec.jar
```

Rebuilding a project follows the five phases in `SKILL.md`: preflight → recon (SWF header + FFDec XFL) → strategy choice → JSFL generator → verify + handoff package.

## Compatibility & constraints

- Tested with **Adobe Animate 2024 (WIN 24,0,11,4)** on Windows. Re-run `scripts/jsfl_probe.jsfl` on other versions; publish/mask/name behaviors may differ.
- Known non-scriptable items: SVG import (modal), animated GIF import (transparent frames), eraser-based stroke isolation, element filters, stacked masks. Workarounds (pre-baked PNGs, sprite sheet + per-frame AS3, isolated mask symbols) are documented in `references/reconstruction-strategies.md`.
- `publish()` is asynchronous — closing Animate right after it yields a truncated SWF. Keep the app open and poll `FLfile.getSize`, or let a human press `Shift+F12`.
- Some installs raise modal "不支持嵌入式 OLE 对象" prompts during placement; interactive confirmation is required (see the dev helper).

## Case study (not included)

The playbook was distilled while rebuilding a Chinese-calligraphy teaching animation (original tutorial: Flash brush-writing lesson). The resulting generator produced a 31-layer, 300-frame AS3 document with:

- per-stroke writing reveal (85-frame sprite-sheet sequence, per-frame AS3 offsets)
- two title mask-reveal sequences (61 frames each)
- a 14-frame red-ring and glow animation
- scrolling calligraphy backdrop, ink-dot animation symbols, stream background music, four `stop()` scripts

**All original images, audio, fonts, tutorial documents and the reference SWF are copyrighted and are NOT part of this repository.** The generator depends on user-supplied assets; only source code and generic tooling are licensed here.

## License

- **Code / texts in this repository: MIT** (see `LICENSE`).
- **Assets you feed into these tools remain under their own licenses.** Do not commit third-party images, audio, fonts, .swf/.fla files or teaching documents that you do not have rights to redistribute.

## Topics (suggested for GitHub)

`jsfl` · `adobe-animate` · `flash` · `swf` · `ffdec` · `animation` · `code-generation` · `agent-skills` · `calligraphy`