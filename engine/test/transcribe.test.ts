import { test, after } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync, chmodSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { voiceReady, transcribe } from "../src/voice/transcribe.ts";

const savedEnv = {
  BRAIN_WHISPER_BIN: process.env.BRAIN_WHISPER_BIN,
  BRAIN_WHISPER_MODEL: process.env.BRAIN_WHISPER_MODEL,
  BRAIN_CONFIG: process.env.BRAIN_CONFIG,
};

function restoreEnv(): void {
  if (savedEnv.BRAIN_WHISPER_BIN !== undefined) {
    process.env.BRAIN_WHISPER_BIN = savedEnv.BRAIN_WHISPER_BIN;
  } else {
    delete process.env.BRAIN_WHISPER_BIN;
  }
  if (savedEnv.BRAIN_WHISPER_MODEL !== undefined) {
    process.env.BRAIN_WHISPER_MODEL = savedEnv.BRAIN_WHISPER_MODEL;
  } else {
    delete process.env.BRAIN_WHISPER_MODEL;
  }
  if (savedEnv.BRAIN_CONFIG !== undefined) {
    process.env.BRAIN_CONFIG = savedEnv.BRAIN_CONFIG;
  } else {
    delete process.env.BRAIN_CONFIG;
  }
}

after(() => {
  restoreEnv();
});

test("voiceReady is true when both bin and model exist", () => {
  const tmpDir = mkdtempSync(join(tmpdir(), "brain-voice-"));
  const binPath = join(tmpDir, "whisper");
  const modelPath = join(tmpDir, "model.bin");
  const configDir = join(tmpDir, "config");
  mkdirSync(configDir, { recursive: true });

  writeFileSync(join(configDir, "env"), "");
  writeFileSync(binPath, "#!/bin/sh\necho ok\n");
  chmodSync(binPath, 0o755);
  writeFileSync(modelPath, "fake model");

  process.env.BRAIN_WHISPER_BIN = binPath;
  process.env.BRAIN_WHISPER_MODEL = modelPath;
  process.env.BRAIN_CONFIG = configDir;

  assert.equal(voiceReady(), true);
  restoreEnv();
  rmSync(tmpDir, { recursive: true, force: true });
});

test("voiceReady is false with no model file", () => {
  const tmpDir = mkdtempSync(join(tmpdir(), "brain-voice-"));
  const binPath = join(tmpDir, "whisper");
  const configDir = join(tmpDir, "config");
  mkdirSync(configDir, { recursive: true });

  writeFileSync(join(configDir, "env"), "");
  writeFileSync(binPath, "#!/bin/sh\necho ok\n");
  chmodSync(binPath, 0o755);

  process.env.BRAIN_WHISPER_BIN = binPath;
  process.env.BRAIN_WHISPER_MODEL = "";
  process.env.BRAIN_CONFIG = configDir;

  assert.equal(voiceReady(), false);
  restoreEnv();
  rmSync(tmpDir, { recursive: true, force: true });
});

test("transcribe returns joined text from the fake binary", () => {
  const tmpDir = mkdtempSync(join(tmpdir(), "brain-voice-"));
  const binPath = join(tmpDir, "whisper");
  const modelPath = join(tmpDir, "model.bin");
  const configDir = join(tmpDir, "config");
  mkdirSync(configDir, { recursive: true });

  writeFileSync(join(configDir, "env"), "");
  writeFileSync(binPath, "#!/bin/sh\necho \"Hello world\"\necho \"Goodbye now\"\n");
  chmodSync(binPath, 0o755);
  writeFileSync(modelPath, "fake model");

  process.env.BRAIN_WHISPER_BIN = binPath;
  process.env.BRAIN_WHISPER_MODEL = modelPath;
  process.env.BRAIN_CONFIG = configDir;

  assert.equal(voiceReady(), true);
  return transcribe("fake-audio.wav").then((result) => {
    assert.equal(result, "Hello world Goodbye now");
    restoreEnv();
    rmSync(tmpDir, { recursive: true, force: true });
  });
});

test("transcribe rejects when voice is not set up", () => {
  const tmpDir = mkdtempSync(join(tmpdir(), "brain-voice-"));
  const configDir = join(tmpDir, "config");
  mkdirSync(configDir, { recursive: true });

  writeFileSync(join(configDir, "env"), "");
  process.env.BRAIN_CONFIG = configDir;
  delete process.env.BRAIN_WHISPER_BIN;
  delete process.env.BRAIN_WHISPER_MODEL;

  assert.equal(voiceReady(), false);
  return assert.rejects(
    transcribe("fake-audio.wav"),
    (err: Error) => {
      assert.equal(err.message, "Voice is not set up");
      return true;
    }
  ).then(() => {
    restoreEnv();
    rmSync(tmpDir, { recursive: true, force: true });
  });
});

test("transcribe rejects with stderr when the binary exits non-zero", () => {
  const tmpDir = mkdtempSync(join(tmpdir(), "brain-voice-"));
  const binPath = join(tmpDir, "whisper");
  const modelPath = join(tmpDir, "model.bin");
  const configDir = join(tmpDir, "config");
  mkdirSync(configDir, { recursive: true });

  writeFileSync(join(configDir, "env"), "");
  writeFileSync(binPath, "#!/bin/sh\necho \"error here\" >&2\nexit 1\n");
  chmodSync(binPath, 0o755);
  writeFileSync(modelPath, "fake model");

  process.env.BRAIN_WHISPER_BIN = binPath;
  process.env.BRAIN_WHISPER_MODEL = modelPath;
  process.env.BRAIN_CONFIG = configDir;

  return assert.rejects(
    transcribe("fake-audio.wav"),
    (err: Error) => {
      assert.ok(err.message.includes("error here"));
      return true;
    }
  ).then(() => {
    restoreEnv();
    rmSync(tmpDir, { recursive: true, force: true });
  });
});
