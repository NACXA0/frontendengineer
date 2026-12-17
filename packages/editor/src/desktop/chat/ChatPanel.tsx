/**
 * Adapted from Onlook main `ChatPanelFrame` + composer strip semantics.
 * Send hands off to the preferred MCP agent app (Cursor / OpenCode / …), not an LLM API.
 */
import { useEffect, useRef, useState } from "react";
import { MessageSquarePlus, Send, X } from "lucide-react";
import { useI18n } from "../../i18n/index.js";
import { getAgentApp } from "../../seams/desktop/agentApps.js";
import { useDesktopStore } from "../../seams/desktop/store.js";
import { AgentAppsPanel } from "./AgentAppsPanel.js";
import { ComposerChips } from "./ComposerChips.js";

export function ChatPanel({ width }: { width?: number }) {
  const { t } = useI18n();
  const messages = useDesktopStore((s) => s.chatMessages);
  const sendChat = useDesktopStore((s) => s.sendChat);
  const clearElementSelections = useDesktopStore((s) => s.clearElementSelections);
  const setChatOpen = useDesktopStore((s) => s.setChatOpen);
  const elementSelections = useDesktopStore((s) => s.elementSelections);
  const preferredAgent = useDesktopStore((s) => s.preferredAgent);
  const [draft, setDraft] = useState("");
  const [appsOpen, setAppsOpen] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const agent = getAgentApp(preferredAgent);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  useEffect(() => {
    const openApps = () => setAppsOpen(true);
    window.addEventListener("fe-editor-open-agent-apps", openApps);
    return () => window.removeEventListener("fe-editor-open-agent-apps", openApps);
  }, []);

  const canSend = draft.trim().length > 0 || elementSelections.length > 0;

  const submit = () => {
    if (!canSend) return;
    sendChat(draft);
    setDraft("");
  };

  const newChat = () => {
    useDesktopStore.setState({ chatMessages: [] });
    clearElementSelections();
    setDraft("");
  };

  const sendLabel =
    preferredAgent === "stub"
      ? t("chat.composer.send")
      : t("chat.composer.sendTo", { agent: t(agent.labelKey as never) });

  return (
    <aside
      className="ds-chat"
      data-testid="chat-panel"
      data-chat-region="true"
      data-fe-keep-selection
      style={width != null ? { width } : undefined}
    >
      <header className="ds-chat-head" data-testid="chat-header">
        <strong>{t("chat.title")}</strong>
        <div style={{ display: "flex", gap: 4 }}>
          <button
            type="button"
            className={`ds-btn ghost ${appsOpen ? "is-active" : ""}`}
            aria-label={t("agent.apps.title")}
            title={t("agent.apps.title")}
            data-testid="chat-agent-apps-toggle"
            onClick={() => setAppsOpen((v) => !v)}
          >
            {t(agent.labelKey as never)}
          </button>
          <button
            type="button"
            className="ds-btn ghost"
            aria-label={t("chat.header.new")}
            title={t("chat.header.new")}
            data-testid="chat-new"
            onClick={newChat}
          >
            <MessageSquarePlus size={14} />
          </button>
          <button
            type="button"
            className="ds-btn ghost"
            aria-label={t("chat.close")}
            data-testid="chat-close"
            onClick={() => setChatOpen(false)}
          >
            <X size={14} />
          </button>
        </div>
      </header>

      {appsOpen ? <AgentAppsPanel /> : null}

      <div className="ds-chat-body" data-testid="chat-transcript">
        {messages.length === 0 ? (
          <div className="ds-chat-empty" data-testid="chat-welcome">
            <p>{t("chat.welcome.blank.title")}</p>
            <p style={{ color: "var(--fg-dim)" }}>{t("chat.element.picking")}</p>
          </div>
        ) : (
          messages.map((m) => (
            <div
              key={m.id}
              className={`ds-chat-msg ds-chat-msg-${m.role}`}
              data-testid={`chat-msg-${m.role}`}
            >
              {m.elements?.length ? (
                <div className="ds-chip-row" style={{ marginBottom: 6 }}>
                  {m.elements.map((e) => (
                    <span key={e.id} className="ds-chip" title={e.domPath}>
                      <span className="ds-chip-label">&lt;{e.tag}&gt;</span>
                    </span>
                  ))}
                </div>
              ) : null}
              <pre className="ds-chat-msg-text">{m.text}</pre>
            </div>
          ))
        )}
        <div ref={endRef} />
      </div>

      <div className="ds-chat-composer" data-testid="chat-composer">
        <ComposerChips />
        <textarea
          className="ds-chat-input"
          data-testid="chat-composer-input"
          rows={3}
          value={draft}
          placeholder={
            elementSelections.length
              ? t("chat.composer.placeholder")
              : t("chat.composer.placeholderFresh")
          }
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              submit();
            }
          }}
        />
        <div className="ds-chat-composer-foot">
          <span style={{ color: "var(--fg-dim)", fontSize: 11 }}>
            {elementSelections.length
              ? t("chat.context.count", { n: elementSelections.length })
              : t("chat.element.pick")}
          </span>
          <button
            type="button"
            className="ds-btn"
            data-testid="chat-composer-send"
            disabled={!canSend}
            onClick={submit}
            aria-label={sendLabel}
          >
            <Send size={14} />
            {sendLabel}
          </button>
        </div>
      </div>
    </aside>
  );
}
