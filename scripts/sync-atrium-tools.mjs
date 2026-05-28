#!/usr/bin/env node

import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const currentFile = fileURLToPath(import.meta.url);
const pluginRoot = path.resolve(path.dirname(currentFile), "..");
const repoRoot = path.resolve(pluginRoot, "../../..");
const sourcePath = path.join(repoRoot, "plugins/nodejs/bundle/atrium-tools");
const targetPath = path.join(pluginRoot, "bin/atrium-tools");

async function main() {
  if (!(await exists(sourcePath))) {
    throw new Error(
      `未找到 atrium-tools 构建产物：${sourcePath}。请先在 plugins/nodejs 目录运行 pnpm run build。`,
    );
  }

  await fs.mkdir(path.dirname(targetPath), { recursive: true });
  await fs.copyFile(sourcePath, targetPath);
  await fs.chmod(targetPath, 0o755);
  process.stdout.write(`已同步 atrium-tools 到：${targetPath}\n`);
}

async function exists(filePath) {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

main().catch((error) => {
  const message = error instanceof Error ? error.message : String(error);
  process.stderr.write(`${message}\n`);
  process.exitCode = 1;
});

