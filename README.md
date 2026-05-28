# Hermes Atrium Tools 插件

把 `atrium-tools` 包装成 hermes agent 可以调用的薄工具层。
PPTX 的真实生成逻辑由运行环境中的 `atrium-tools` 命令提供，Hermes tool 只负责接收 JSON、直接调用 CLI，并把控制台输出原样返回给 agent。

Hermes 插件清单在 `plugin.yaml`，入口在 `__init__.py`，其中会注册 `generate_pptx` tool 和 `pptx` skill。

## 仓库要求

这是独立 Hermes tool 仓库。仓库根目录必须包含：

```text
plugin.yaml
__init__.py
README.md
skills/pptx/SKILL.md
```

运行环境必须可以直接执行 `atrium-tools` 命令。

## Tool 调用

Hermes 注册的 `generate_pptx` tool 会直接执行命令行：

```bash
atrium-tools pptx generate --stdin --base-dir <项目根目录> --compact
```

tool 输入示例：

```json
{
  "baseDir": "/项目根目录",
  "spec": {
    "rootTemplate": "templates/report.pptx",
    "output": ".tmp/report.generated.pptx",
    "slides": []
  }
}
```

tool 不解析输出，也不根据输出内容判断成功失败。命令行输出可能是 JSON，也可能是普通文本，都会直接返回给 agent。

可能返回 JSON：

```json
{
  "ok": true,
  "output": "/绝对路径/report.generated.pptx",
  "summary": {}
}
```

也可能返回普通文本：

```text
PPT 生成工具执行失败，请检查模板路径、素材路径和生成配置。
```

## Skill 使用

skill 文档入口在：

```text
plugins/hermes/atrium-tools/skills/pptx/SKILL.md
```
