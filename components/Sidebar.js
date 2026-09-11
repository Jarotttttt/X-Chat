"use client";

import { MessageSquarePlus, Trash2, Settings, Github, MessageSquare, ChevronLeft, ChevronRight } from "lucide-react";
import { PROVIDERS } from "../lib/providers.js";

export default function Sidebar({
  isOpen,
  onToggle,
  sessions = [],
  currentSessionId,
  onSelectSession,
  onNewChat,
  onDeleteSession,
  settings,
  onUpdateSettings,
  onOpenSettings
}) {
  const currentProvider = PROVIDERS.find((p) => p.id === settings?.provider) || PROVIDERS[0];

  const handleProviderChange = (newProviderId) => {
    const prov = PROVIDERS.find((p) => p.id === newProviderId) || PROVIDERS[0];
    const savedKey = settings?.keys?.[prov.id] || "";
    const savedBaseUrl = settings?.baseUrls?.[prov.id] || prov.defaultBaseUrl;
    const savedModel = settings?.models?.[prov.id] || prov.defaultModel;

    onUpdateSettings?.({
      ...settings,
      provider: prov.id,
      apiKey: savedKey,
      baseUrl: savedBaseUrl,
      model: savedModel
    });
  };

  const handleModelChange = (newModel) => {
    const models = { ...(settings?.models || {}) };
    models[currentProvider.id] = newModel;

    onUpdateSettings?.({
      ...settings,
      model: newModel,
      models
    });
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          onClick={onToggle}
          className="fixed inset-0 z-30 bg-black/60 backdrop-blur-xs md:hidden"
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed md:static inset-y-0 left-0 z-40 flex flex-col w-64 bg-[#0d0d0e] border-r border-[#1e1e22] text-[#ededed] transition-transform duration-200 ease-in-out ${
          isOpen ? "translate-x-0" : "-translate-x-full md:-translate-x-full md:w-0 md:border-r-0 md:overflow-hidden"
        }`}
      >
        {/* Top Header & New Chat */}
        <div className="p-3 border-b border-[#1e1e22] flex items-center justify-between gap-2">
          <button
            onClick={onNewChat}
            className="flex-1 flex items-center justify-center gap-2 bg-[#18181b] hover:bg-[#27272a] text-xs font-medium py-2 px-3 rounded-xl border border-[#27272a] transition-colors shadow-xs"
          >
            <MessageSquarePlus size={15} />
            <span>New Chat</span>
          </button>
          <button
            onClick={onToggle}
            className="p-2 rounded-xl text-neutral-400 hover:text-neutral-200 hover:bg-[#18181b] transition-colors"
            title="Toggle sidebar"
          >
            <ChevronLeft size={16} />
          </button>
        </div>

        {/* Sessions List */}
        <div className="flex-1 overflow-y-auto p-2 space-y-1 scrollbar-thin">
          <div className="px-2 py-1 text-[10px] font-semibold tracking-wider text-neutral-500 uppercase">
            Recent Chats
          </div>
          {sessions.length === 0 ? (
            <div className="p-4 text-center text-xs text-neutral-500">
              No conversations yet
            </div>
          ) : (
            sessions.map((session) => {
              const isActive = session.id === currentSessionId;
              const dateStr = session.updatedAt
                ? new Date(session.updatedAt).toLocaleDateString(undefined, {
                    month: "short",
                    day: "numeric"
                  })
                : "";

              return (
                <div
                  key={session.id}
                  onClick={() => onSelectSession(session.id)}
                  className={`group relative flex items-center justify-between p-2 rounded-xl text-xs cursor-pointer transition-colors ${
                    isActive
                      ? "bg-[#1f1f23] text-white font-medium"
                      : "text-neutral-400 hover:bg-[#151518] hover:text-neutral-200"
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0 pr-1">
                    <MessageSquare size={14} className="shrink-0 text-neutral-500 group-hover:text-neutral-300" />
                    <div className="truncate">
                      <div className="truncate">{session.title || "Untitled Chat"}</div>
                      {dateStr && <div className="text-[10px] text-neutral-500">{dateStr}</div>}
                    </div>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteSession(session.id);
                    }}
                    className="opacity-0 group-hover:opacity-100 p-1 text-neutral-500 hover:text-red-400 rounded transition-opacity"
                    title="Delete Chat"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              );
            })
          )}
        </div>

        {/* Bottom Bar: Provider & Model Selector, Settings, Repo */}
        <div className="p-3 border-t border-[#1e1e22] space-y-2.5 bg-[#0d0d0e]">
          {/* Quick Selectors */}
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5">
              <select
                value={settings?.provider || "openai"}
                onChange={(e) => handleProviderChange(e.target.value)}
                className="w-1/2 bg-[#18181b] border border-[#27272a] rounded-lg px-2 py-1.5 text-[11px] text-neutral-300 focus:outline-none"
              >
                {PROVIDERS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name.split(" ")[0]}
                  </option>
                ))}
              </select>

              {currentProvider.models && currentProvider.models.length > 0 ? (
                <select
                  value={settings?.model || currentProvider.defaultModel}
                  onChange={(e) => handleModelChange(e.target.value)}
                  className="w-1/2 bg-[#18181b] border border-[#27272a] rounded-lg px-2 py-1.5 text-[11px] text-neutral-300 focus:outline-none truncate"
                >
                  {currentProvider.models.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  value={settings?.model || ""}
                  onChange={(e) => handleModelChange(e.target.value)}
                  placeholder="Custom model"
                  className="w-1/2 bg-[#18181b] border border-[#27272a] rounded-lg px-2 py-1.5 text-[11px] text-neutral-300 focus:outline-none truncate"
                />
              )}
            </div>
          </div>

          {/* Action Links */}
          <div className="flex items-center justify-between pt-1 border-t border-[#1e1e22]/60 text-xs text-neutral-400">
            <button
              onClick={onOpenSettings}
              className="flex items-center gap-1.5 py-1 px-2 rounded-lg hover:bg-[#18181b] hover:text-white transition-colors"
            >
              <Settings size={14} />
              <span>Settings</span>
            </button>
            <a
              href="https://github.com/Jarotttttt/X-Chat"
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1 py-1 px-2 rounded-lg hover:bg-[#18181b] hover:text-white transition-colors"
              title="GitHub Repository"
            >
              <Github size={14} />
              <span>GitHub</span>
            </a>
          </div>
        </div>
      </aside>
    </>
  );
}
