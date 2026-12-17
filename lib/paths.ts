import path from "node:path";

export function projectRoot(): string {
  return process.cwd();
}

export function resolveFromRoot(...parts: string[]): string {
  return path.join(projectRoot(), ...parts);
}

export function storagePath(...parts: string[]): string {
  return resolveFromRoot("storage", ...parts);
}

export function dataPath(...parts: string[]): string {
  return resolveFromRoot("data", ...parts);
}

export function configPath(...parts: string[]): string {
  return resolveFromRoot("config", ...parts);
}
