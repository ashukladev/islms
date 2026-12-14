import { spawnSync } from "node:child_process";
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { afterAll, describe, expect, it } from "vitest";

const root = process.cwd();
const fixture = mkdtempSync(join(tmpdir(), "islms-boundaries-"));
mkdirSync(join(fixture, "packages/config"), { recursive: true });
copyFileSync(join(root, "biome.json"), join(fixture, "biome.json"));
copyFileSync(
  join(root, "packages/config/biome-base.json"),
  join(fixture, "packages/config/biome-base.json"),
);

afterAll(() => rmSync(fixture, { recursive: true, force: true }));

function lintImport(file: string, module: string) {
  const path = join(fixture, file);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(
    path,
    `import * as value from "${module}";\nconsole.log(value);\n`,
  );
  return spawnSync(resolve(root, "node_modules/.bin/biome"), ["lint", file], {
    cwd: fixture,
    encoding: "utf8",
  });
}

describe("workspace import boundaries", () => {
  it.each(["@incepto/db", "../../../packages/db/src/schema"])(
    "rejects web database import %s",
    (module) => {
      const result = lintImport("apps/web/app/example.ts", module);
      expect(result.status).toBe(1);
      expect(result.stderr).toContain("noRestrictedImports");
    },
  );

  it("rejects framework imports in contracts while allowing Zod", () => {
    const forbidden = lintImport("packages/contracts/src/example.ts", "react");
    expect(forbidden.status).toBe(1);
    expect(forbidden.stderr).toContain("noRestrictedImports");
    const database = lintImport(
      "packages/contracts/src/example.ts",
      "../../db/src/schema",
    );
    expect(database.status).toBe(1);
    expect(database.stderr).toContain("noRestrictedImports");
    expect(lintImport("packages/contracts/src/example.ts", "zod").status).toBe(
      0,
    );
  });
});
