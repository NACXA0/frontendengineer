import fs from "node:fs";
import path from "node:path";
import type { ProjectConfig } from "frontendengineer-core";

export function initWorkspace(
  cwd: string,
  opts: { uiLibrary?: "radix" | "none"; iconLibrary?: "lucide" | "remix" } = {},
): ProjectConfig {
  const config: ProjectConfig = {
    schemaVersion: 1,
    aliases: { components: "src/components" },
    registry: ".frontendengineer/registry.json",
    uiLibrary: opts.uiLibrary ?? "radix",
    iconLibrary: opts.iconLibrary ?? "lucide",
    fontsDir: "fonts",
    daemon: { port: 0 },
    httpApi: { enabled: false },
  };

  fs.writeFileSync(
    path.join(cwd, "frontendengineer.config.json"),
    JSON.stringify(config, null, 2) + "\n",
  );

  const dir = path.join(cwd, ".frontendengineer");
  fs.mkdirSync(dir, { recursive: true });
  const registry = {
    schemaVersion: 1,
    shapes: {},
    components: {},
    libraries: { detected: [], notes: [] },
  };
  fs.writeFileSync(path.join(dir, "registry.json"), JSON.stringify(registry, null, 2) + "\n");

  const gi = path.join(cwd, ".gitignore");
  const lines = [
    ".frontendengineer/daemon.json",
    ".frontendengineer/pending/",
    ".frontendengineer/audits/",
  ];
  let existing = "";
  if (fs.existsSync(gi)) existing = fs.readFileSync(gi, "utf8");
  for (const line of lines) {
    if (!existing.includes(line)) existing += (existing.endsWith("\n") || existing === "" ? "" : "\n") + line + "\n";
  }
  fs.writeFileSync(gi, existing);

  fs.mkdirSync(path.join(cwd, config.aliases.components), { recursive: true });
  return config;
}
