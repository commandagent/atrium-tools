#!/usr/bin/env node

import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const currentFile = fileURLToPath(import.meta.url);
const toolRoot = path.resolve(path.dirname(currentFile), "..");
const repoFallbackToolPath = path.resolve(toolRoot, "../../nodejs/bundle/atrium-tools");

export async function generatePptx(input, options = {}) {
  const normalized = normalizeInput(input);
  const atriumToolsPath = await resolveAtriumToolsPath(options.atriumToolsPath);
  const stdout = await runAtriumTools(
    atriumToolsPath,
    [
      "pptx",
      "generate",
      "--stdin",
      "--base-dir",
      normalized.baseDir,
      "--compact",
    ],
    JSON.stringify(normalized.spec),
    options.timeoutMs,
  );
  const parsed = parseToolOutput(stdout, "PPT 工具标准输出");

  if (!parsed.ok) {
    throw new Error(parsed.error?.message ?? "生成 PPT 失败。");
  }

  return {
    ok: true,
    output: parsed.output,
    summary: parsed.summary ?? {},
  };
}

function normalizeInput(input) {
  if (!isObject(input)) {
    throw new Error("PPT 生成工具输入必须是 JSON 对象。");
  }

  if (typeof input.baseDir !== "string" || input.baseDir.trim() === "") {
    throw new Error("PPT 生成工具输入 baseDir 必须是非空字符串。");
  }

  if (!isObject(input.spec)) {
    throw new Error("PPT 生成工具输入 spec 必须是 JSON 对象。");
  }

  return {
    baseDir: path.resolve(input.baseDir),
    spec: input.spec,
  };
}

async function resolveAtriumToolsPath(explicitPath) {
  const candidates = [
    explicitPath,
    process.env.ATRIUM_TOOLS_PATH,
    path.join(toolRoot, "bin/atrium-tools"),
    repoFallbackToolPath,
  ].filter(Boolean);

  for (const candidate of candidates) {
    const resolved = path.resolve(candidate);
    if (await exists(resolved)) {
      return resolved;
    }
  }

  throw new Error(
    "未找到 atrium-tools。请先运行 plugins/hermes/atrium-tools/scripts/sync-atrium-tools.mjs，或设置 ATRIUM_TOOLS_PATH。",
  );
}

function runAtriumTools(command, args, stdin, timeoutMs = 120000) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      stdio: ["pipe", "pipe", "pipe"],
    });
    const timer = setTimeout(() => {
      child.kill("SIGTERM");
      reject(new Error(`PPT 工具执行超时：${timeoutMs}ms。`));
    }, timeoutMs);
    let stdout = "";
    let stderr = "";

    child.stdout.setEncoding("utf8");
    child.stderr.setEncoding("utf8");

    child.stdout.on("data", (chunk) => {
      stdout += chunk;
    });

    child.stderr.on("data", (chunk) => {
      stderr += chunk;
    });

    child.on("error", (error) => {
      clearTimeout(timer);
      reject(new Error(`启动 PPT 工具失败：${error.message}`));
    });

    child.on("close", (code) => {
      clearTimeout(timer);

      if (code !== 0) {
        reject(new Error(formatExecutionError(readErrorMessage(stderr), code)));
        return;
      }

      resolve(stdout);
    });

    child.stdin.end(stdin);
  });
}

function parseToolOutput(output, source) {
  try {
    return JSON.parse(output);
  } catch {
    throw new Error(`无法解析 ${source} 中的 JSON 结果。`);
  }
}

function readErrorMessage(stderr) {
  if (!stderr.trim()) {
    return undefined;
  }

  try {
    const parsed = JSON.parse(stderr);
    return parsed.error?.message ?? parsed.message ?? stderr.trim();
  } catch {
    return stderr.trim();
  }
}

function formatExecutionError(message, code) {
  const fallback = `PPT 工具执行失败，退出码：${code}。`;
  if (!message) {
    return fallback;
  }

  return `PPT 工具执行失败，请检查模板路径、素材路径和生成配置。${localizeExecutionDetail(message)}`;
}

function localizeExecutionDetail(message) {
  if (/^File not found/i.test(message)) {
    return "文件不存在。";
  }

  return `原始错误：${message}`;
}

async function exists(filePath) {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

async function readStdinJson() {
  const chunks = [];
  for await (const chunk of process.stdin) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }

  const input = Buffer.concat(chunks).toString("utf8").trim();
  if (!input) {
    throw new Error("缺少 PPT 生成工具输入 JSON。");
  }

  try {
    return JSON.parse(input);
  } catch {
    throw new Error("无法解析 PPT 生成工具输入 JSON，请检查 JSON 语法。");
  }
}

function writeJson(value) {
  process.stdout.write(JSON.stringify(value, null, 0));
  process.stdout.write("\n");
}

if (process.argv[1] && currentFile === path.resolve(process.argv[1])) {
  readStdinJson()
    .then((input) => generatePptx(input))
    .then((result) => writeJson(result))
    .catch((error) => {
      const message = error instanceof Error ? error.message : String(error);
      writeJson({
        ok: false,
        error: {
          message,
        },
      });
      process.exitCode = 1;
    });
}
