# animate-jsfl-rebuild

**English** | [中文文档](#中文文档)

Rebuild legacy Flash (SWF/FLA) animation projects inside Adobe Animate 2024 with JSFL automation — an agent skill, a set of reusable probe/validation scripts, and a playbook distilled from a real case (a Chinese-calligraphy teaching animation, 550×400 / 12fps / 300 frames).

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

---

## 中文文档

[English](#animate-jsfl-rebuild) | **中文**

**在 Adobe Animate 2024 中用 JSFL 自动化重建旧 Flash（SWF/FLA）动画工程** —— 本仓库既是一个 agent skill（标准 `SKILL.md` 结构），也是一套可复用的能力探针/校验脚本，以及一次真实重建（书法教学动画，550×400 / 12fps / 300 帧）沉淀下来的实战手册。

### 仓库内容

| 路径 | 用途 |
|---|---|
| `SKILL.md` | 技能入口（YAML frontmatter + 五阶段工作流 + 实测硬规则）。可在 Qoder 或任何支持 SKILL.md 的 agent 中加载。 |
| `references/jsfl-api-notes.md` | Animate 2024 JSFL 实测行为：0 基帧、名称净化、遮罩、文件夹、导入、声音、异步发布。 |
| `references/reconstruction-strategies.md` | 策略矩阵（补间/遮罩/橡皮擦/滤镜/SVG/GIF）、XFL 边线字符串语法、精灵表 + 逐帧 AS3 数学。 |
| `references/verification.md` | SWF 头解析、FFDec 帧渲染、PIL 差异对比、XFL 结构断言、验收清单。 |
| `references/handoff-package.md` | 可迁移脚本头（`fl.scriptURI`）、人工可运行包结构、发布注意事项、说明模板。 |
| `scripts/jsfl_probe.jsfl` | 零依赖能力探针。在 Animate 中运行一次，会在脚本旁写出 `jsfl_probe.log`。 |
| `scripts/validate_swf.py` | 头部检查（舞台/fps/帧数）+ 可选的 FFDec 参考帧对比。 |
| `scripts/animate_dialog_helper.ps1` | 仅开发用的看门狗/对话框助手（`-Seconds N`）。交付给最终用户时绝不要带上它。 |
| `examples/hello.jsfl` | 最小可运行示例：建文档、绘图、转元件、经典补间、帧脚本、保存。 |

### 作为技能安装

把本文件夹复制（或软链接）到以下任一位置：

- 用户级：`~/.qoder-cn/skills/animate-jsfl-rebuild/`
- 项目级：`<project>/.qoder/skills/animate-jsfl-rebuild/`
- Claude 风格 agent：`~/.claude/skills/animate-jsfl-rebuild/`

文件夹名必须与 `SKILL.md` 中的 `name` 一致。

### 快速上手

```bash
# 1. 能力探针（打开 Animate、写日志、退出）
"C:/Program Files/Adobe/Animate/Adobe Animate 2024/Animate.exe" \
  "scripts/jsfl_probe.jsfl" -AlwaysRunJSFL

# 2. 检查参考 SWF 头部
python scripts/validate_swf.py --swf reference.swf --header-only

# 3. 将产出的 SWF 与 FFDec 导出的参考帧对比
python scripts/validate_swf.py --swf out.swf --ref ./ref_frames \
  --frames 1,60,105,150,240,300 \
  --java .../java.exe --ffdec .../ffdec.jar
```

重建项目遵循 `SKILL.md` 中的五个阶段：预检 → 侦察（SWF 头 + FFDec XFL）→ 策略选择 → JSFL 生成器 → 验证 + 交付包。

### 兼容性与限制

- 在 Windows + **Adobe Animate 2024（24,0,11,4）** 实测。其他版本请先运行 `scripts/jsfl_probe.jsfl`；发布、遮罩与名称行为可能不同。
- 已知不可脚本化的项目：SVG 导入（模态框）、动态 GIF 导入（帧内容透明）、橡皮擦笔画隔离、元件滤镜、叠层遮罩。替代方案（预烘 PNG、精灵表 + 逐帧 AS3、独立遮罩符号）见 `references/reconstruction-strategies.md`。
- `publish()` 是异步的 —— 调用后立刻关闭 Animate 会得到截断的 SWF。应保持应用打开并轮询 `FLfile.getSize`，或交给人工按 `Shift+F12`。
- 部分安装会在放置元件时弹出「不支持嵌入式 OLE 对象」模态框，需要人工确认（见开发助手）。

### 案例说明（素材不包含）

这套方法论来自重建一个中国书法教学动画（原教程为 Flash 毛笔写字课）。生成的文档为 31 层、300 帧的 AS3 工程，包含：

- 逐笔写字显现（85 帧精灵表序列，逐帧 AS3 偏移）
- 两段标题遮罩显现（各 61 帧）
- 14 帧红圈与辉光动画
- 滚动书法背景、墨点动画符号、流式背景音乐、四个 `stop()` 帧脚本

**所有原始图片、音频、字体、教程文档与参考 SWF 均有版权，不包含在本仓库中。** 生成器依赖使用者自备素材；本仓库仅对源代码与通用工具授权。

### 许可证

- **本仓库的代码 / 文本：MIT**（见 `LICENSE`）。
- **你喂给这些工具的素材仍受各自许可约束。** 请勿提交你无权再分发的第三方图片、音频、字体、`.swf` / `.fla` 文件或教材文档。

### 建议 Topics

`jsfl` · `adobe-animate` · `flash` · `swf` · `ffdec` · `animation` · `code-generation` · `agent-skills` · `calligraphy`