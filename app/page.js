"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { PanelLeft, Settings, Sparkles, AlertCircle, X } from "lucide-react";
import Sidebar from "../components/Sidebar.js";
import ChatArea from "../components/ChatArea.js";
import ChatInput from "../components/ChatInput.js";
import SettingsModal from "../components/SettingsModal.js";
import {
  loadSettings,
  saveSettings,
  loadSessions,
  saveSessions,
  createNewSession,
  deleteSession,
  renameSession,
  clearAllData,
  exportAllData
} from "../lib/storage.js";
import { PROVIDERS, getProvider } from "../lib/providers.js";

const STREAM_FLUSH_MS = 60; // batch SSE chunks into ~16fps UI updates

function msgId() {
  return `m_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
}

export default function HomePage() {
  const [sessions, setSessions] = useState([]);
  const [activeSessionId, setActiveSessionId] = useState(null);
  const [settings, setSettings] = useState(null);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);
  const [isAtBottom, setIsAtBottom] = useState(true);

  const abortControllerRef = useRef(null);
  const scrollRef = useRef(null);
  const containerRef = useRef(null);
  const flushTimerRef = useRef(null);

  // Initialize client state from localStorage
  useEffect(() => {
    const loadedSettings = loadSettings();
    setSettings(loadedSettings);

    const loadedSessions = loadSessions();
    if (loadedSessions.length > 0) {
      setSessions(loadedSessions);
      setActiveSessionId(loadedSessions[0].id);
    } else {
      const initial = createNewSession();
      setSessions([initial]);
      setActiveSessionId(initial.id);
      saveSessions([initial]);
    }
  }, []);

  // Desktop: sidebar open by default; mobile: closed
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    setSidebarOpen(mq.matches);
    const onChange = (e) => setSidebarOpen(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const activeSession = sessions.find((s) => s.id === activeSessionId) || sessions[0] || null;
  const currentProvider = getProvider(settings?.provider || "openai");
  const currentApiKey =
    settings?.keys?.[currentProvider.id] ||
    (settings?.provider === currentProvider.id ? settings?.apiKey : "") ||
    "";
  const currentModel =
    settings?.models?.[currentProvider.id] || settings?.model || currentProvider.defaultModel;

  const showToast = useCallback((msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage((prev) => (prev === msg ? null : prev)), 4000);
  }, []);

  /* ---------- scroll management ---------- */

  const scrollToBottom = useCallback((smooth = true) => {
    if (containerRef.current) {
      containerRef.current.scrollTo({
        top: containerRef.current.scrollHeight,
        behavior: smooth ? "smooth" : "auto"
      });
    }
  }, []);

  // Track whether the user is near the bottom
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onScroll = () => {
      const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
      setIsAtBottom(nearBottom);
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  // Follow the stream ONLY while the user is already at the bottom
  const messagesLen = activeSession?.messages?.length || 0;
  const lastContentLen = activeSession?.messages?.[messagesLen - 1]?.content?.length || 0;
  useEffect(() => {
    if (isAtBottom) scrollToBottom(messagesLen > 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messagesLen, isStreaming && lastContentLen > 0 && isAtBottom ? lastContentLen : 0]);

  /* ---------- session operations ---------- */

  const persist = (updater) => {
    setSessions((prev) => {
      const next = typeof updater === "function" ? updater(prev) : updater;
      saveSessions(next);
      return next;
    });
  };

  const handleNewChat = () => {
    if (isStreaming) handleStopStream();
    const newSession = createNewSession();
    persist((prev) => [newSession, ...prev]);
    setActiveSessionId(newSession.id);
  };

  const handleDeleteSession = (id) => {
    if (isStreaming && activeSessionId === id) handleStopStream();
    const updated = deleteSession(id);
    if (updated.length > 0) {
      setSessions(updated);
      if (activeSessionId === id) setActiveSessionId(updated[0].id);
    } else {
      const fresh = createNewSession();
      setSessions([fresh]);
      setActiveSessionId(fresh.id);
      saveSessions([fresh]);
    }
  };

  const handleRenameSession = (id, title) => {
    persist((prev) => renameSession(id, title));
  };

  const handleSelectSession = (id) => {
    if (id === activeSessionId) return;
    if (isStreaming) handleStopStream();
    setActiveSessionId(id);
    setIsAtBottom(true);
    requestAnimationFrame(() => scrollToBottom(false));
  };

  const handleUpdateSettings = (newSettings) => {
    setSettings(newSettings);
    saveSettings(newSettings);
  };

  const handleClearData = () => {
    if (isStreaming) handleStopStream();
    const fresh = createNewSession();
    clearAllData();
    setSettings(loadSettings());
    setSessions([fresh]);
    setActiveSessionId(fresh.id);
    saveSessions([fresh]);
    showToast("All local data and API keys deleted.");
  };

  const handleStopStream = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsStreaming(false);
  };

  /* ---------- streaming core ---------- */

  /**
   * Streams a completion for `history` (already includes the user turn)
   * into the LAST assistant message of session `targetSessionId`.
   * `mode` switches between fresh send, regenerate, and edit-resend.
   */
  const streamCompletion = async (targetSessionId, history, modelInfo) => {
    const controller = new AbortController();
    abortControllerRef.current = controller;
    setIsStreaming(true);
    setIsAtBottom(true);

    let accumulatedText = "";
    let pendingFlush = false;

    const flushNow = () => {
      pendingFlush = false;
      setSessions((prev) => {
        const sIdx = prev.findIndex((s) => s.id === targetSessionId);
        if (sIdx === -1) return prev;
        const s = prev[sIdx];
        if (!s.messages.length) return prev;
        const mList = [...s.messages];
        const lastMsg = mList[mList.length - 1];
        if (lastMsg.role !== "assistant") return prev;
        mList[mList.length - 1] = { ...lastMsg, content: accumulatedText };
        const updated = [...prev];
        updated[sIdx] = { ...s, messages: mList };
        return updated;
      });
    };

    const scheduleFlush = () => {
      if (pendingFlush) return;
      pendingFlush = true;
      flushTimerRef.current = setTimeout(flushNow, STREAM_FLUSH_MS);
    };

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          messages: history,
          provider: currentProvider.id,
          apiKey: currentApiKey,
          model: currentModel,
          baseUrl: settings?.baseUrls?.[currentProvider.id] || currentProvider.defaultBaseUrl,
          systemPrompt: settings?.systemPrompt,
          temperature: settings?.temperature
        })
      });

      if (!res.ok) {
        let errMessage = `Error ${res.status}: ${res.statusText}`;
        try {
          const errData = await res.json();
          if (errData?.error) errMessage = errData.error;
        } catch {}
        throw new Error(errMessage);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        accumulatedText += decoder.decode(value, { stream: true });
        scheduleFlush();
      }

      // Final flush + persist
      if (flushTimerRef.current) clearTimeout(flushTimerRef.current);
      setSessions((prev) => {
        const sIdx = prev.findIndex((s) => s.id === targetSessionId);
        if (sIdx === -1) return prev;
        const s = prev[sIdx];
        const mList = [...s.messages];
        if (mList.length && mList[mList.length - 1].role === "assistant") {
          mList[mList.length - 1] = { ...mList[mList.length - 1], content: accumulatedText };
        }
        const updated = [...prev];
        updated[sIdx] = { ...s, messages: mList, updatedAt: Date.now() };
        saveSessions(updated);
        return updated;
      });
    } catch (err) {
      if (flushTimerRef.current) clearTimeout(flushTimerRef.current);

      if (err.name === "AbortError") {
        // Keep whatever partial text arrived; mark it stopped.
        setSessions((prev) => {
          const sIdx = prev.findIndex((s) => s.id === targetSessionId);
          if (sIdx === -1) return prev;
          const s = prev[sIdx];
          const mList = [...s.messages];
          const lastMsg = mList[mList.length - 1];
          if (lastMsg?.role === "assistant") {
            mList[mList.length - 1] = {
              ...lastMsg,
              content: accumulatedText || "(stopped)"
            };
          }
          const updated = [...prev];
          updated[sIdx] = { ...s, messages: mList, updatedAt: Date.now() };
          saveSessions(updated);
          return updated;
        });
      } else {
        // Structured error message with retry affordance
        const errMsg = err.message || "Failed to reach the AI provider";
        setSessions((prev) => {
          const sIdx = prev.findIndex((s) => s.id === targetSessionId);
          if (sIdx === -1) return prev;
          const s = prev[sIdx];
          const mList = [...s.messages];
          const lastMsg = mList[mList.length - 1];
          if (lastMsg?.role === "assistant") {
            mList[mList.length - 1] = {
              ...lastMsg,
              content: errMsg,
              error: true
            };
          }
          const updated = [...prev];
          updated[sIdx] = { ...s, messages: mList, updatedAt: Date.now() };
          saveSessions(updated);
          return updated;
        });
      }
    } finally {
      setIsStreaming(false);
      abortControllerRef.current = null;
    }
  };

  /* ---------- send / regenerate / edit ---------- */

  const handleSendMessage = async (customPrompt) => {
    const messageContent = (customPrompt || input).trim();
    if (!messageContent || isStreaming) return;

    if (!currentApiKey && currentProvider.requiresKey) {
      showToast(`No API key for ${currentProvider.name}. Add one in Settings.`);
      setSettingsOpen(true);
      return;
    }

    let targetSessionId = activeSessionId;
    let sessionList = [...sessions];
    let sessionIndex = sessionList.findIndex((s) => s.id === targetSessionId);

    if (sessionIndex === -1) {
      const fresh = createNewSession();
      sessionList = [fresh, ...sessionList];
      sessionIndex = 0;
      targetSessionId = fresh.id;
      setActiveSessionId(targetSessionId);
    }

    const currentMessages = sessionList[sessionIndex].messages || [];
    const isFirstMessage = currentMessages.length === 0;

    const userMessage = { id: msgId(), role: "user", content: messageContent };
    const assistantPlaceholder = {
      id: msgId(),
      role: "assistant",
      content: "",
      model: currentModel
    };

    const newTitle = isFirstMessage
      ? messageContent.slice(0, 30) + (messageContent.length > 30 ? "..." : "")
      : sessionList[sessionIndex].title;

    sessionList[sessionIndex] = {
      ...sessionList[sessionIndex],
      title: newTitle,
      updatedAt: Date.now(),
      messages: [...currentMessages, userMessage, assistantPlaceholder]
    };

    persist(sessionList);
    setInput("");
    setIsAtBottom(true);

    // History for the API excludes placeholder/error messages
    const history = [...currentMessages, userMessage]
      .filter((m) => !m.error)
      .map(({ role, content }) => ({ role, content }));

    await streamCompletion(targetSessionId, history, currentModel);
  };

  /** Regenerate: drop the last assistant turn and re-stream it. */
  const handleRegenerate = async () => {
    if (isStreaming || !activeSession) return;
    const msgs = activeSession.messages;
    if (!msgs.length) return;

    const lastIdx = msgs.length - 1;
    if (msgs[lastIdx].role !== "assistant") return;

    // Trim trailing assistant (+ any error) messages back to the last user turn
    let cut = lastIdx;
    while (cut >= 0 && msgs[cut].role !== "user") cut--;
    if (cut < 0) return;

    const kept = msgs.slice(0, cut + 1);
    const placeholder = { id: msgId(), role: "assistant", content: "", model: currentModel };

    persist((prev) =>
      prev.map((s) =>
        s.id === activeSession.id ? { ...s, messages: [...kept, placeholder], updatedAt: Date.now() } : s
      )
    );

    const history = kept
      .filter((m) => !m.error)
      .map(({ role, content }) => ({ role, content }));

    await streamCompletion(activeSession.id, history, currentModel);
  };

  /** Edit & resend: put old text in composer and remove that turn onward. */
  const handleEditMessage = (content) => {
    if (isStreaming || !activeSession) return;
    const msgs = activeSession.messages;
    const idx = msgs.findIndex((m) => m.content === content && m.role === "user");
    if (idx === -1) {
      setInput(content);
      return;
    }
    const kept = msgs.slice(0, idx);
    persist((prev) =>
      prev.map((s) => (s.id === activeSession.id ? { ...s, messages: kept, updatedAt: Date.now() } : s))
    );
    setInput(content);
  };

  /* ---------- render ---------- */

  return (
    <div className="flex h-[100dvh] w-screen overflow-hidden bg-[#09090b] text-[#ededed]">
      {/* Toast */}
      {toastMessage && (
        <div
          className="fixed top-4 right-4 z-50 flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-950/80 border border-amber-800 text-amber-200 text-xs shadow-xl animate-fade-in max-w-[calc(100vw-2rem)]"
          role="status"
        >
          <AlertCircle size={16} className="text-amber-400 shrink-0" />
          <span>{toastMessage}</span>
          <button
            onClick={() => setToastMessage(null)}
            className="ml-2 hover:text-white"
            aria-label="Dismiss"
          >
            <X size={14} />
          </button>
        </div>
      )}

      <Sidebar
        isOpen={sidebarOpen}
        onToggle={() => setSidebarOpen(!sidebarOpen)}
        sessions={sessions}
        currentSessionId={activeSessionId}
        onSelectSession={(id) => {
          handleSelectSession(id);
          if (window.matchMedia("(max-width: 767px)").matches) setSidebarOpen(false);
        }}
        onNewChat={() => {
          handleNewChat();
          if (window.matchMedia("(max-width: 767px)").matches) setSidebarOpen(false);
        }}
        onDeleteSession={handleDeleteSession}
        onRenameSession={handleRenameSession}
        settings={settings}
        onUpdateSettings={handleUpdateSettings}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      {/* Main */}
      <div className="flex-1 flex flex-col h-full min-w-0 relative">
        <header className="h-14 border-b border-[#1e1e22] px-4 flex items-center justify-between shrink-0 bg-[#09090b]/80 backdrop-blur-md z-10">
          <div className="flex items-center gap-2 min-w-0">
            {!sidebarOpen && (
              <button
                onClick={() => setSidebarOpen(true)}
                className="p-2 rounded-xl text-neutral-400 hover:text-white hover:bg-[#18181b] transition-colors"
                title="Open sidebar"
                aria-label="Open sidebar"
              >
                <PanelLeft size={17} />
              </button>
            )}
            <div className="flex items-center gap-2 truncate">
              <span className="font-semibold text-sm tracking-tight text-white flex items-center gap-1.5">
                <Sparkles size={15} className="text-neutral-300" />
                X-Chat
              </span>
              <span className="text-neutral-600 text-xs hidden sm:inline">&bull;</span>
              <span className="text-xs text-neutral-400 truncate hidden sm:inline">
                {activeSession?.title || "New Chat"}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setSettingsOpen(true)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-[#27272a] bg-[#141417] hover:bg-[#1e1e24] text-xs text-neutral-300 transition-colors shadow-xs min-h-[36px]"
              title="Settings"
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  currentApiKey || !currentProvider.requiresKey ? "bg-emerald-400" : "bg-amber-400"
                }`}
              />
              <span className="font-medium text-[11px]">{currentProvider.name}</span>
              <span className="text-neutral-500 text-[10px] hidden sm:inline">({currentModel})</span>
              <Settings size={13} className="ml-0.5 text-neutral-400" />
            </button>
          </div>
        </header>

        <ChatArea
          messages={activeSession?.messages || []}
          isStreaming={isStreaming}
          onSelectPrompt={(prompt) => handleSendMessage(prompt)}
          scrollRef={scrollRef}
          containerRef={containerRef}
          isAtBottom={isAtBottom}
          onScrollToBottom={() => scrollToBottom(true)}
          onRegenerate={handleRegenerate}
          onEdit={handleEditMessage}
        />

        <ChatInput
          input={input}
          setInput={setInput}
          onSend={() => handleSendMessage()}
          onStop={handleStopStream}
          isLoading={isStreaming}
          providerName={currentProvider.name}
          modelName={currentModel}
        />
      </div>

      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={settings}
        onSave={handleUpdateSettings}
        onClearData={handleClearData}
        onExportData={exportAllData}
      />
    </div>
  );
}
