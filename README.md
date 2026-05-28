# Hermes Atrium Tools 插件

这个目录把 `atrium-tools` 包装成 hermes agent 可以调用的薄工具层。PPTX 的真实生成逻辑仍然由 `plugins/nodejs/bundle/atrium-tools` 提供，hermes tool 只负责接收 JSON、调用 CLI、解析结果并返回结构化输出。

Hermes 插件清单在 `plugin.yaml`，入口在 `__init__.py`，其中会注册 `generate_pptx` tool 和 `pptx` skill。

## 准备工具

先在统一 Node.js 插件目录构建 CLI：

```bash
cd plugins/nodejs
pnpm install
pnpm run build
```

把构建产物同步到 hermes 插件目录：

```bash
node plugins/hermes/atrium-tools/scripts/sync-atrium-tools.mjs
```

同步后会生成：

```text
plugins/hermes/atrium-tools/bin/atrium-tools
```

如果没有同步，tool 会自动回退到仓库内的 `plugins/nodejs/bundle/atrium-tools`，方便本地开发调试。

## Tool 调用

直接从标准输入调用：

```bash
node plugins/hermes/atrium-tools/tools/generate_pptx.mjs
```

输入示例：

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

成功时返回：

```json
{
  "ok": true,
  "output": "/绝对路径/report.generated.pptx",
  "summary": {}
}
```

失败时返回：

```json
{
  "ok": false,
  "error": {
    "message": "错误信息"
  }
}
```

## Skill 使用

skill 文档入口在：

```text
plugins/hermes/atrium-tools/skills/pptx/SKILL.md
```
