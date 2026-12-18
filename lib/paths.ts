import os from "node:os";
import path from "node:path";

export function projectRoot(): string {
  return process.cwd();
}

export function resolveFromRoot(...parts: string[]): string {
  return path.join(projectRoot(), ...parts);
}

/** Writable storage — /tmp on Vercel (deployment FS is read-only). */
export function storagePath(...parts: string[]): string {
  if (process.env.VERCEL) {
    return path.join(os.tmpdir(), "leadroute", ...parts);
  }
  return resolveFromRoot("storage", ...parts);
}

export function dataPath(...parts: string[]): string {
  return resolveFromRoot("data", ...parts);
}

export function configPath(...parts: string[]): string {
  return resolveFromRoot("config", ...parts);
}
