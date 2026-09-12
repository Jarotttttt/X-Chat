"use client";

import {
  MessageSquarePlus,
  Trash2,
  Pencil,
  Check,
  X,
  Settings,
  Github,
  MessageSquare,
  ChevronLeft,
  Search
} from "lucide-react";
import { useState } from "react";
import { PROVIDERS } from "../lib/providers.js";

export default function Sidebar({
  isOpen,
  onToggle,
  sessions = [],
  currentSessionId,
  onSelectSession,
  onNewChat,
  onDeleteSession,
  onRenameSession,
  settings,
  onUpdateSettings,
  onOpenSettings
}) {
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState("");

  const currentProvider = PROVIDERS.find((p) => p.id === settings?.provider) || PROVIDERS[0];

  const handleProviderChange = (newProviderId) => {
    const prov = PROVIDERS.find((p) => p.id === newProviderId) || PROVIDERS[0];
    onUpdateSettings?.({
      ...settings,
      provider: prov.id,
      apiKey: settings?.keys?.[prov.id] || "",
      baseUrl: settings?.baseUrls?.[prov.id] || prov.defaultBaseUrl,
      model: settings?.models?.[prov.id] || prov.defaultModel
    });
  };

  const handleModelChange = (newModel) => {
    const models = { ...(settings?.models || {}) };
    models[currentProvider.id] = newModel;
    onUpdateSettings?.({ ...settings, model: newModel, models });
  };

  const startRename = (session) => {
    setEditingId(session.id);
    setEditTitle(session.title || "");
  };

  const commitRename = () => {
    if (editingId && editTitle.trim()) {
      onRenameSession?.(editingId, editTitle.trim());
    }
    setEditingId(null);
    setEditTitle("");
  };

  const q = search.trim().toLowerCase();
  const filtered = q
    ? sessions.filter(
        (s) =>
          (s.title || "").toLowerCase().includes(q) ||
          (s.messages || []).some((m) =>
            (typeof m.content === "string" ? m.content : "").toLowerCase().includes(q)
          )
      )
    : sessions;

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div onClick={onToggle} className="fixed inset-0 z-30 bg-black/60 backdrop-blur-xs md:hidden" />
      )}

      <aside
        className={`fixed md:static inset-y-0 left-0 z-40 flex flex-col w-72 max-w-[85vw] bg-[#0d0d0e] border-r border-[#1e1e22] text-[#ededed] transition-transform duration-200 ease-in-out ${
          isOpen ? "translate-x-0" : "-translate-x-full md:-translate-x-full md:w-0 md:border-r-0 md:overflow-hidden"
        }`}
      >
        {/* New chat + collapse */}
        <div className="p-3 border-b border-[#1e1e22] flex items-center justify-between gap-2">
          <button
            onClick={onNewChat}
            className="flex-1 flex items-center justify-center gap-2 bg-[#18181b] hover:bg-[#27272a] text-xs font-medium py-2 px-3 rounded-xl border border-[#27272a] transition-colors shadow-xs min-h-[36px]"
          >
            <MessageSquarePlus size={15} />
            <span>New Chat</span>
          </button>
          <button
            onClick={onToggle}
            className="p-2 rounded-xl text-neutral-400 hover:text-neutral-200 hover:bg-[#18181b] transition-colors"
            title="Toggle sidebar"
            aria-label="Toggle sidebar"
          >
            <ChevronLeft size={16} />
          </button>
        </div>

        {/* Search */}
        <div className="px-3 pt-3">
          <div className="relative">
            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-neutral-500 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search chats..."
              className="w-full bg-[#18181b] border border-[#27272a] focus:border-neutral-600 rounded-xl pl-8 pr-7 py-2 text-[11px] text-neutral-300 placeholder-neutral-500 outline-none transition-colors"
              aria-label="Search conversations"
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-neutral-500 hover:text-neutral-300"
                aria-label="Clear search"
              >
                <X size={12} />
              </button>
            )}
          </div>
        </div>

        {/* Sessions list */}
        <div className="flex-1 overflow-y-auto p-2 space-y-1 scrollbar-thin">
          <div className="px-2 py-1 text-[10px] font-semibold tracking-wider text-neutral-500 uppercase">
            {q ? `${filtered.length} result${filtered.length === 1 ? "" : "s"}` : "Recent Chats"}
          </div>
          {filtered.length === 0 ? (
            <div className="p-4 text-center text-xs text-neutral-500">
              {q ? "No matching conversations" : "No conversations yet"}
            </div>
          ) : (
            filtered.map((session) => {
              const isActive = session.id === currentSessionId;
              const isEditing = editingId === session.id;
              const dateStr = session.updatedAt
                ? new Date(session.updatedAt).toLocaleDateString(undefined, {
                    month: "short",
                    day: "numeric"
                  })
                : "";

              return (
                <div
                  key={session.id}
                  onClick={() => !isEditing && onSelectSession(session.id)}
                  className={`group relative flex items-center justify-between p-2 rounded-xl text-xs cursor-pointer transition-colors ${
                    isActive
                      ? "bg-[#1f1f23] text-white font-medium"
                      : "text-neutral-400 hover:bg-[#151518] hover:text-neutral-200"
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1 pr-1">
                    <MessageSquare
                      size={14}
                      className="shrink-0 text-neutral-500 group-hover:text-neutral-300"
                    />
                    {isEditing ? (
                      <input
                        autoFocus
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        onBlur={commitRename}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") commitRename();
                          if (e.key === "Escape") setEditingId(null);
                        }}
                        onClick={(e) => e.stopPropagation()}
                        className="flex-1 min-w-0 bg-[#0d0d0e] border border-neutral-600 rounded-md px-1.5 py-0.5 text-xs text-white outline-none"
                        aria-label="Rename conversation"
                      />
                    ) : (
                      <div className="truncate">
                        <div className="truncate">{session.title || "Untitled Chat"}</div>
                        {dateStr && <div className="text-[10px] text-neutral-500">{dateStr}</div>}
                      </div>
                    )}
                  </div>

                  {!isEditing && (
                    <div className="flex items-center gap-0.5 shrink-0 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          startRename(session);
                        }}
                        className="p-1.5 text-neutral-500 hover:text-neutral-200 rounded-md hover:bg-[#27272a] transition-colors"
                        title="Rename chat"
                        aria-label="Rename chat"
                      >
                        <Pencil size={12} />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (window.confirm("Delete this conversation?")) {
                            onDeleteSession(session.id);
                          }
                        }}
                        className="p-1.5 text-neutral-500 hover:text-red-400 rounded-md hover:bg-[#27272a] transition-colors"
                        title="Delete chat"
                        aria-label="Delete chat"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Bottom bar: selectors + links */}
        <div className="p-3 border-t border-[#1e1e22] space-y-2.5 bg-[#0d0d0e]">
          <div className="flex items-center gap-1.5">
            <select
              value={settings?.provider || "openai"}
              onChange={(e) => handleProviderChange(e.target.value)}
              className="w-1/2 bg-[#18181b] border border-[#27272a] rounded-lg px-2 py-2 text-[11px] text-neutral-300 focus:outline-none focus:border-neutral-600 min-h-[36px]"
              aria-label="Provider"
            >
              {PROVIDERS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>

            {currentProvider.models && currentProvider.models.length > 0 ? (
              <select
                value={settings?.model || currentProvider.defaultModel}
                onChange={(e) => handleModelChange(e.target.value)}
                className="w-1/2 bg-[#18181b] border border-[#27272a] rounded-lg px-2 py-2 text-[11px] text-neutral-300 focus:outline-none focus:border-neutral-600 truncate min-h-[36px]"
                aria-label="Model"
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
                className="w-1/2 bg-[#18181b] border border-[#27272a] rounded-lg px-2 py-2 text-[11px] text-neutral-300 focus:outline-none focus:border-neutral-600 truncate min-h-[36px]"
                aria-label="Custom model id"
              />
            )}
          </div>

          <div className="flex items-center justify-between pt-1 border-t border-[#1e1e22]/60 text-xs text-neutral-400">
            <button
              onClick={onOpenSettings}
              className="flex items-center gap-1.5 py-1.5 px-2 rounded-lg hover:bg-[#18181b] hover:text-white transition-colors min-h-[36px]"
            >
              <Settings size={14} />
              <span>Settings</span>
            </button>
            <a
              href="https://github.com/Jarotttttt/X-Chat"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 py-1.5 px-2 rounded-lg hover:bg-[#18181b] hover:text-white transition-colors min-h-[36px]"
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
