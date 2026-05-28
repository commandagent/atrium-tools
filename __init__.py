"""Hermes 插件入口：注册 Atrium Tools 的 PPTX 生成工具。"""

from __future__ import annotations

import json
import subprocess
from pathlib import Path
from typing import Any

_PLUGIN_DIR = Path(__file__).parent
_NODE_TOOL = _PLUGIN_DIR / "tools" / "generate_pptx.mjs"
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
        payload = {
            "baseDir": args.get("baseDir"),
            "spec": args.get("spec"),
        }
        result = subprocess.run(
            ["node", str(_NODE_TOOL)],
            input=json.dumps(payload, ensure_ascii=False),
            text=True,
            capture_output=True,
            check=False,
            timeout=120,
        )

        output = (result.stdout or "").strip()
        if output:
            parsed = json.loads(output)
        else:
            parsed = {
                "ok": False,
                "error": {
                    "message": (result.stderr or "PPT 生成工具没有返回结果。").strip(),
                },
            }

        if result.returncode != 0 and parsed.get("ok") is not False:
            parsed = {
                "ok": False,
                "error": {
                    "message": parsed.get("error", {}).get("message")
                    or f"PPT 生成工具执行失败，退出码：{result.returncode}。",
                },
            }

        return json.dumps(parsed, ensure_ascii=False)
    except subprocess.TimeoutExpired:
        return _error_json("PPT 生成工具执行超时。")
    except FileNotFoundError:
        return _error_json("无法启动 Node.js，请确认运行环境已安装 node。")
    except json.JSONDecodeError:
        return _error_json("PPT 生成工具返回了无法解析的 JSON。")
    except Exception as exc:
        return _error_json(f"PPT 生成工具执行失败：{exc}")


def _error_json(message: str) -> str:
    return json.dumps(
        {
            "ok": False,
            "error": {
                "message": message,
            },
        },
        ensure_ascii=False,
    )
