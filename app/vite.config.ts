import { createHash } from "node:crypto";
import { globSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { loadEnv, type Plugin } from "vite";
import { defineConfig } from "vitest/config";

const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as {
  version: string;
};

function dropWasm(): Plugin {
  return {
    name: "brain-drop-wasm",
    apply: "build",
    generateBundle(_options, bundle) {
      for (const file of Object.keys(bundle)) {
        if (file.endsWith(".wasm")) delete bundle[file];
      }
    },
  };
}

const CACHED_ON_FIRST_USE = /^assets\/transformers\.web-/;

function serviceWorker(): Plugin {
  return {
    name: "brain-sw",
    apply: "build",
    generateBundle(_options, bundle) {
      const files = Object.keys(bundle).filter(
        (f) =>
          !f.endsWith(".map") &&
          !/fraunces-(?!latin-opsz-normal)/.test(f) &&
          !CACHED_ON_FIRST_USE.test(f),
      );
      const urls = [
        "/",
        "/manifest.webmanifest",
        "/icons/icon.svg",
        "/icons/icon-192.png",
        "/icons/icon-512.png",
        ...files.map((f) => `/${f}`),
      ];
      const version = createHash("sha256")
        .update(urls.join())
        .update(
          files
            .map((f) => ("code" in bundle[f]! ? (bundle[f] as { code: string }).code : ""))
            .join(),
        )
        .digest("hex")
        .slice(0, 10);
      const template = readFileSync(new URL("./sw/sw.js", import.meta.url), "utf8");
      this.emitFile({
        type: "asset",
        fileName: "sw.js",
        source: template
          .replace("__PRECACHE__", JSON.stringify(urls))
          .replace("__VERSION__", version),
      });
    },
  };
}

const showLock =
  loadEnv("development", fileURLToPath(new URL(".", import.meta.url)), "SHOW_LOCK").SHOW_LOCK ===
  "true";

function macToken(): string {
  const path = process.env.BRAIN_TOKEN_FILE || join(homedir(), ".config", "brain", "token");
  try {
    return readFileSync(path, "utf8").trim();
  } catch {
    return "";
  }
}

const apiProxy = showLock
  ? { "/api": "http://127.0.0.1:8788" }
  : {
      "/api": {
        target: "http://127.0.0.1:8787",
        headers: { Authorization: `Bearer ${macToken()}` },
      },
    };

const allTests = ["test/**/*.test.{ts,tsx}"];

const needsOwnModules = /\bvi\.(mock|doMock|resetModules)\(/;

const isolatedTests = globSync(allTests, { cwd: new URL(".", import.meta.url) }).filter(
  (file) =>
    file.includes(".isolated.") ||
    needsOwnModules.test(readFileSync(new URL(file, import.meta.url), "utf8")),
);

const checkoutName = basename(fileURLToPath(new URL("..", import.meta.url)));

const LOADED_MACHINE_TIMEOUT_MS = 20000;

const GENERATED_ICONS = /\/src\/components\/icons\/phosphor\//;

export default defineConfig({
  cacheDir: fileURLToPath(new URL(`../node_modules/.vite/${checkoutName}`, import.meta.url)),
  envPrefix: ["VITE_", "SHOW_LOCK"],
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  resolve: {
    dedupe: ["react", "react-dom", "@phosphor-icons/react", "clsx"],
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      "@shared": fileURLToPath(new URL("../engine/shared", import.meta.url)),
    },
  },
  plugins: [react(), dropWasm(), serviceWorker()],
  server: {
    proxy: apiProxy,
    fs: {
      allow: [
        fileURLToPath(new URL(".", import.meta.url)),
        fileURLToPath(new URL("../engine/shared", import.meta.url)),
        fileURLToPath(new URL("../node_modules", import.meta.url)),
      ],
    },
  },
  build: {
    outDir: "dist",
    emptyOutDir: true,
    target: "es2022",
    assetsInlineLimit: 0,
    rolldownOptions: {
      treeshake: { moduleSideEffects: [{ test: GENERATED_ICONS, sideEffects: false }] },
    },
  },
  test: {
    environment: "happy-dom",
    setupFiles: ["test/setup.ts"],
    maxWorkers: 2,
    testTimeout: LOADED_MACHINE_TIMEOUT_MS,
    hookTimeout: LOADED_MACHINE_TIMEOUT_MS,
    projects: [
      {
        extends: true,
        test: {
          name: "shared",
          isolate: false,
          setupFiles: ["test/setup-shared.ts"],
          include: allTests,
          exclude: isolatedTests,
        },
      },
      { extends: true, test: { name: "isolated", include: isolatedTests } },
    ],
  },
});
