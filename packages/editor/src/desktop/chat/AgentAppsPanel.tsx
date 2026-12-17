/**
 * Optional agent-app connections — Onlook Settings › Local agents, adapted for plugin host.
 * Snippets target Cursor / OpenCode / Claude Code / Codex / VS Code via `frontendengineer mcp`.
 */
import { useState } from "react";
import { Check, Copy, Plug } from "lucide-react";
import { useI18n } from "../../i18n/index.js";
import {
  AGENT_APPS,
  getAgentApp,
  type AgentAppId,
} from "../../seams/desktop/agentApps.js";
import { useDesktopStore } from "../../seams/desktop/store.js";

export function AgentAppsPanel() {
  const { t } = useI18n();
  const preferredAgent = useDesktopStore((s) => s.preferredAgent);
  const setPreferredAgent = useDesktopStore((s) => s.setPreferredAgent);
  const [copied, setCopied] = useState(false);
  const app = getAgentApp(preferredAgent);
  const connectable = AGENT_APPS.filter((a) => a.id !== "stub");

  const copySnippet = async () => {
    const text = app.snippet();
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      /* ignore */
    }
  };

  return (
    <div className="ds-agent-apps" data-testid="agent-apps">
      <div className="ds-agent-apps-head">
        <Plug size={12} />
        <span>{t("agent.apps.title")}</span>
      </div>
      <p className="ds-agent-apps-hint">{t("agent.apps.hint")}</p>
      <div className="ds-agent-apps-list" role="list">
        {connectable.map((a) => (
          <button
            key={a.id}
            type="button"
            role="listitem"
            className={`ds-agent-app-row ${preferredAgent === a.id ? "is-active" : ""}`}
            data-testid={`agent-app-${a.id}`}
            onClick={() => setPreferredAgent(a.id as AgentAppId)}
          >
            <span>{t(a.labelKey as never)}</span>
            {preferredAgent === a.id ? <Check size={12} /> : null}
          </button>
        ))}
        <button
          type="button"
          className={`ds-agent-app-row ${preferredAgent === "stub" ? "is-active" : ""}`}
          data-testid="agent-app-stub"
          onClick={() => setPreferredAgent("stub")}
        >
          <span>{t("agent.app.stub")}</span>
          {preferredAgent === "stub" ? <Check size={12} /> : null}
        </button>
      </div>
      {preferredAgent !== "stub" ? (
        <div className="ds-agent-apps-config" data-testid="agent-app-config">
          <div className="ds-agent-apps-path">
            {t("agent.apps.configPath")}: <code>{app.configPath}</code>
          </div>
          {app.cliHint ? (
            <pre className="ds-agent-apps-cli">{app.cliHint}</pre>
          ) : null}
          <button
            type="button"
            className="ds-btn"
            data-testid="agent-app-copy"
            onClick={copySnippet}
          >
            {copied ? <Check size={14} /> : <Copy size={14} />}
            {copied ? t("agent.apps.copied") : t("agent.apps.copy")}
          </button>
        </div>
      ) : (
        <p className="ds-agent-apps-hint">{t("agent.apps.stubHint")}</p>
      )}
    </div>
  );
}
