/**
 * scripts/run-tests.mjs
 *
 * Chạy bộ test trong __tests__/ bằng node:test.
 *
 * Vì sao phải bundle trước: các module nguồn import bằng alias "@/..." (tsconfig
 * paths) và dùng cú pháp TypeScript, Node không tự resolve được. Script này
 * bundle từng file test bằng esbuild (đã có sẵn trong node_modules) rồi chạy.
 *
 * Dùng: npm run test
 *       npm run test -- statuses        (chỉ chạy file khớp "statuses")
 */
import { execFileSync } from "node:child_process";
import { readdirSync, mkdirSync, rmSync, existsSync } from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const TEST_DIR = path.join(ROOT, "__tests__");
const OUT_DIR = path.join(ROOT, ".test-build");

/**
 * Chạy esbuild trực tiếp bằng JS API (không qua CLI) để tránh khác biệt
 * shell giữa Windows/PowerShell và Unix.
 */
const esbuild = await import("esbuild");

const filter = process.argv.slice(2).find((a) => !a.startsWith("-"));

if (!existsSync(TEST_DIR)) {
  console.error("Không tìm thấy thư mục __tests__/");
  process.exit(1);
}

const files = readdirSync(TEST_DIR)
  .filter((f) => f.endsWith(".test.mjs"))
  .filter((f) => !filter || f.includes(filter))
  .sort();

if (files.length === 0) {
  console.error(filter ? `Không có test nào khớp "${filter}"` : "Không có file test nào");
  process.exit(1);
}

rmSync(OUT_DIR, { recursive: true, force: true });
mkdirSync(OUT_DIR, { recursive: true });

const bundles = [];

for (const file of files) {
  const out = path.join(OUT_DIR, file);
  try {
    await esbuild.build({
      entryPoints: [path.join(TEST_DIR, file)],
      bundle: true,
      platform: "node",
      format: "esm",
      target: "node20",
      outfile: out,
      alias: { "@": ROOT },
      loader: { ".ts": "ts", ".tsx": "tsx" },
      logLevel: "silent",
    });
    bundles.push(out);
  } catch (err) {
    console.error(`\n✗ Bundle thất bại: ${file}`);
    for (const e of err.errors ?? []) {
      console.error(`  ${e.location?.file}:${e.location?.line}  ${e.text}`);
    }
    rmSync(OUT_DIR, { recursive: true, force: true });
    process.exit(1);
  }
}

const env = {
  ...process.env,
  NODE_ENV: "production",
  NEXT_PUBLIC_API_ENDPOINT:
    process.env.NEXT_PUBLIC_API_ENDPOINT || "https://localhost:7109",
  NEXT_PUBLIC_URL: process.env.NEXT_PUBLIC_URL || "http://localhost:3000",
  NEXT_PUBLIC_GOOGLE_CLIENT_ID:
    process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "test-client-id.apps.googleusercontent.com",
};

console.log(`\nChạy ${bundles.length} file test...\n`);

try {
  execFileSync(process.execPath, ["--test", ...bundles.map((b) => path.relative(ROOT, b))], {
    stdio: "inherit",
    cwd: ROOT,
    env,
  });
  rmSync(OUT_DIR, { recursive: true, force: true });
  process.exit(0);
} catch (err) {
  if (process.env.KEEP_TEST_BUILD !== "1") {
    rmSync(OUT_DIR, { recursive: true, force: true });
  }
  process.exit(err.status ?? 1);
}
