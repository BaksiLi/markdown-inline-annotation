import { cpSync, rmSync } from "node:fs";
import { resolve } from "node:path";
import { root } from "./lib.mjs";

export function syncPackageSpec() {
  for (const name of ["SPEC.md", "fixtures", "docs"]) {
    const target = resolve(root, "packages/markdown-it", name);
    // Clear the old copy so files removed from the source do not linger in the package.
    rmSync(target, { recursive: true, force: true });
    cpSync(resolve(root, name), target, { recursive: true });
  }
}
