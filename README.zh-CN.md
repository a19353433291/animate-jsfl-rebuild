# animate-jsfl-rebuild

[English](README.md) | **简体中文**

**在 Adobe Animate 2024 中用 JSFL 自动化重建旧 Flash（SWF/FLA）动画工程** —— 本仓库既是一个 agent skill（标准 `SKILL.md` 结构），也是一套可复用的能力探针/校验脚本，以及一次真实重建（书法教学动画，550×400 / 12fps / 300 帧）沉淀下来的实战手册。

## 仓库内容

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

## 作为技能安装

把本文件夹复制（或软链接）到以下任一位置：

- 用户级：`~/.qoder-cn/skills/animate-jsfl-rebuild/`
- 项目级：`<project>/.qoder/skills/animate-jsfl-rebuild/`
- Claude 风格 agent：`~/.claude/skills/animate-jsfl-rebuild/`

文件夹名必须与 `SKILL.md` 中的 `name` 一致。

## 快速上手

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

## 兼容性与限制

- 在 Windows + **Adobe Animate 2024（24,0,11,4）** 实测。其他版本请先运行 `scripts/jsfl_probe.jsfl`；发布、遮罩与名称行为可能不同。
- 已知不可脚本化的项目：SVG 导入（模态框）、动态 GIF 导入（帧内容透明）、橡皮擦笔画隔离、元件滤镜、叠层遮罩。替代方案（预烘 PNG、精灵表 + 逐帧 AS3、独立遮罩符号）见 `references/reconstruction-strategies.md`。
- `publish()` 是异步的 —— 调用后立刻关闭 Animate 会得到截断的 SWF。应保持应用打开并轮询 `FLfile.getSize`，或交给人工按 `Shift+F12`。
- 部分安装会在放置元件时弹出「不支持嵌入式 OLE 对象」模态框，需要人工确认（见开发助手）。

## 案例说明（素材不包含）

这套方法论来自重建一个中国书法教学动画（原教程为 Flash 毛笔写字课）。生成的文档为 31 层、300 帧的 AS3 工程，包含：

- 逐笔写字显现（85 帧精灵表序列，逐帧 AS3 偏移）
- 两段标题遮罩显现（各 61 帧）
- 14 帧红圈与辉光动画
- 滚动书法背景、墨点动画符号、流式背景音乐、四个 `stop()` 帧脚本

**所有原始图片、音频、字体、教程文档与参考 SWF 均有版权，不包含在本仓库中。** 生成器依赖使用者自备素材；本仓库仅对源代码与通用工具授权。

## 许可证

- **本仓库的代码 / 文本：MIT**（见 `LICENSE`）。
- **你喂给这些工具的素材仍受各自许可约束。** 请勿提交你无权再分发的第三方图片、音频、字体、`.swf` / `.fla` 文件或教材文档。

## 建议 Topics

`jsfl` · `adobe-animate` · `flash` · `swf` · `ffdec` · `animation` · `code-generation` · `agent-skills` · `calligraphy`
