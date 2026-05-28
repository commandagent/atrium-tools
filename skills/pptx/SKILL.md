# PPTX 生成

当用户需要基于已有 PowerPoint 模板生成 PPTX 文件时，调用 `generate_pptx` tool。

## 调用方式

传入 JSON：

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

字段规则：

- `baseDir` 必须是项目根目录或包含模板、素材、输出目录的工作目录。
- `spec` 使用 `atrium-tools pptx generate` 的生成配置格式。
- `rootTemplate`、`templateDir`、`templateFallbackDir`、`mediaDir`、`output` 和图片路径都可以使用相对路径，相对 `baseDir` 解析。
- 成功后读取返回值里的 `output`，它是生成 PPTX 文件的绝对路径。

## 结果处理

成功返回：

```json
{
  "ok": true,
  "output": "/绝对路径/report.generated.pptx",
  "summary": {}
}
```

失败返回：

```json
{
  "ok": false,
  "error": {
    "message": "错误信息"
  }
}
```

## 使用建议

- 优先使用已有 PPTX 模板，不从零设计复杂页面。
- 表格内容优先通过 `table.body` 写完整数据。
- 占位符建议使用 `{{中文业务名}}` 或 `{{snake_case}}`。
- 生成后向用户展示 `output` 路径，并提示用户打开 PPTX 检查模板母版、表格行高、图表数据和图片裁切。

