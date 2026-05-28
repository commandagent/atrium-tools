"""Hermes 插件入口：注册 Atrium Tools 的 PPTX 生成工具。"""

from __future__ import annotations

import json
import shutil
import subprocess
from pathlib import Path
from typing import Any

_PLUGIN_DIR = Path(__file__).parent
_SKILL_PATH = _PLUGIN_DIR / "skills" / "pptx" / "SKILL.md"

_GENERATE_PPTX_SCHEMA = {
    "name": "generate_pptx",
    "description": "基于已有 PPTX 模板生成新的 PowerPoint 文件。",
    "parameters": {
        "type": "object",
        "additionalProperties": False,
        "required": ["baseDir", "spec"],
        "properties": {
            "baseDir": {
                "type": "string",
                "description": "用于解析模板、素材和输出路径的工作目录。",
            },
            "spec": {
                "type": "object",
                "description": "atrium-tools pptx generate 接收的 PPTX 生成配置。",
            },
        },
    },
}


def register(ctx: Any) -> None:
    """注册 Hermes tool 和 skill。"""

    ctx.register_tool(
        name="generate_pptx",
        toolset="atrium-tools",
        schema=_GENERATE_PPTX_SCHEMA,
        handler=_handle_generate_pptx,
        description="基于已有 PPTX 模板生成新的 PowerPoint 文件。",
    )

    if _SKILL_PATH.exists() and hasattr(ctx, "register_skill"):
        ctx.register_skill("pptx", _SKILL_PATH)


def _handle_generate_pptx(args: dict[str, Any], **kwargs: Any) -> str:
    del kwargs

    try:
        base_dir = _read_base_dir(args)
        spec = _read_spec(args)
        atrium_tools = _resolve_atrium_tools()
        result = subprocess.run(
            [
                str(atrium_tools),
                "pptx",
                "generate",
                "--stdin",
                "--base-dir",
                base_dir,
                "--compact",
            ],
            input=json.dumps(spec, ensure_ascii=False),
            text=True,
            capture_output=True,
            check=False,
            timeout=120,
        )

        return _merge_console_output(result.stdout, result.stderr, result.returncode)
    except subprocess.TimeoutExpired:
        return "PPT 生成工具执行超时。"
    except FileNotFoundError:
        return "无法启动 atrium-tools，请确认运行环境可以直接执行 atrium-tools。"
    except Exception as exc:
        return f"PPT 生成工具执行失败：{exc}"


def _read_base_dir(args: dict[str, Any]) -> str:
    base_dir = args.get("baseDir")
    if not isinstance(base_dir, str) or not base_dir.strip():
        raise ValueError("PPT 生成工具输入 baseDir 必须是非空字符串。")
    return str(Path(base_dir).resolve())


def _read_spec(args: dict[str, Any]) -> dict[str, Any]:
    spec = args.get("spec")
    if not isinstance(spec, dict):
        raise ValueError("PPT 生成工具输入 spec 必须是 JSON 对象。")
    return spec


def _resolve_atrium_tools() -> Path:
    path_in_env = shutil.which("atrium-tools")
    if path_in_env:
        return Path(path_in_env).resolve()

    raise FileNotFoundError("未找到 atrium-tools。请确认运行环境可以直接执行 atrium-tools。")


def _merge_console_output(stdout: str, stderr: str, returncode: int) -> str:
    output_parts = [part.strip() for part in [stdout, stderr] if part and part.strip()]
    if output_parts:
        return "\n".join(output_parts)

    return f"atrium-tools 没有输出内容，退出码：{returncode}。"
