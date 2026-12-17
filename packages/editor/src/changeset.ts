export interface FileDiff {
  path: string;
  patch: string;
}

export interface SessionChangeset {
  files: FileDiff[];
  suggestedCommitMessage: string;
}

export function buildChangeset(
  files: FileDiff[],
  summary = "Sync annotated component contract fields",
): SessionChangeset {
  const paths = files.map((f) => f.path).slice(0, 5);
  const suggestedCommitMessage =
    files.length === 0
      ? ""
      : `${summary}\n\n${paths.map((p) => `- ${p}`).join("\n")}${files.length > 5 ? `\n- …+${files.length - 5}` : ""}`;

  return { files, suggestedCommitMessage };
}

/** Never auto-commit — caller shows confirm or copy command. */
export function commitCommand(message: string): string {
  const escaped = message.replace(/'/g, `'\\''`);
  return `git add -A && git commit -m $'${escaped}'`;
}
