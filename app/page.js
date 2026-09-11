"use client";

import { useState, useEffect, useRef } from "react";
import { PanelLeft, Settings, Sparkles, AlertCircle, X } from "lucide-react";
import Sidebar from "../components/Sidebar.js";
import ChatArea from "../components/ChatArea.js";
import ChatInput from "../components/ChatInput.js";
import SettingsModal from "../components/SettingsModal.js";
import { loadSettings, saveSettings, loadSessions, saveSessions, createNewSession, deleteSession } from "../lib/storage.js";
import { PROVIDERS, getProvider } from "../lib/providers.js";

export default function HomePage() {
  const [sessions, setSessions] = useState([]);
  const [activeSessionId, setActiveSessionId] = useState(null);
  const [settings, setSettings] = useState(null);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);

  const abortControllerRef = useRef(null);
  const scrollRef = useRef(null);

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

  // Auto scroll to bottom during chat
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [sessions, isStreaming]);

  const activeSession = sessions.find((s) => s.id === activeSessionId) || sessions[0] || null;
  const currentProvider = getProvider(settings?.provider || "openai");
  const currentApiKey = settings?.keys?.[currentProvider.id] || (settings?.provider === currentProvider.id ? settings?.apiKey : "") || "";

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 4000);
  };

  const handleNewChat = () => {
    if (isStreaming) handleStopStream();
    const newSession = createNewSession();
    const updated = [newSession, ...sessions];
    setSessions(updated);
    setActiveSessionId(newSession.id);
    saveSessions(updated);
  };

  const handleDeleteSession = (id) => {
    if (isStreaming && activeSessionId === id) handleStopStream();
    const updated = deleteSession(id);
    setSessions(updated);
    if (activeSessionId === id) {
      if (updated.length > 0) {
        setActiveSessionId(updated[0].id);
      } else {
        const fresh = createNewSession();
        setSessions([fresh]);
        setActiveSessionId(fresh.id);
        saveSessions([fresh]);
      }
    }
  };

  const handleSelectSession = (id) => {
    if (isStreaming) handleStopStream();
    setActiveSessionId(id);
  };

  const handleUpdateSettings = (newSettings) => {
    setSettings(newSettings);
    saveSettings(newSettings);
  };

  const handleStopStream = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsStreaming(false);
  };

  const handleSendMessage = async (customPrompt) => {
    const messageContent = (customPrompt || input).trim();
    if (!messageContent || isStreaming) return;

    if (!currentApiKey && currentProvider.id !== "custom") {
      showToast(`API Key untuk ${currentProvider.name} belum diisi. Silakan masukkan di Pengaturan.`);
      setSettingsOpen(true);
      return;
    }

    let targetSessionId = activeSessionId;
    let currentSessionList = [...sessions];
    let sessionIndex = currentSessionList.findIndex((s) => s.id === targetSessionId);

    if (sessionIndex === -1) {
      const fresh = createNewSession();
      currentSessionList = [fresh, ...currentSessionList];
      sessionIndex = 0;
      targetSessionId = fresh.id;
      setActiveSessionId(targetSessionId);
    }

    const currentMessages = currentSessionList[sessionIndex].messages || [];
    const isFirstMessage = currentMessages.length === 0;

    const userMessage = { role: "user", content: messageContent };
    const assistantPlaceholder = { role: "assistant", content: "" };

    const newTitle = isFirstMessage
      ? messageContent.slice(0, 30) + (messageContent.length > 30 ? "..." : "")
      : currentSessionList[sessionIndex].title;

    const updatedSession = {
      ...currentSessionList[sessionIndex],
      title: newTitle,
      updatedAt: Date.now(),
      messages: [...currentMessages, userMessage, assistantPlaceholder]
    };

    currentSessionList[sessionIndex] = updatedSession;
    setSessions([...currentSessionList]);
    setInput("");
    setIsStreaming(true);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          messages: [...currentMessages, userMessage],
          provider: currentProvider.id,
          apiKey: currentApiKey,
          model: settings?.models?.[currentProvider.id] || settings?.model || currentProvider.defaultModel,
          baseUrl: settings?.baseUrls?.[currentProvider.id] || settings?.baseUrl || currentProvider.defaultBaseUrl,
          systemPrompt: settings?.systemPrompt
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
      let accumulatedText = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        accumulatedText += decoder.decode(value, { stream: true });

        // Update assistant message in real-time
        setSessions((prevSessions) => {
          const sIdx = prevSessions.findIndex((s) => s.id === targetSessionId);
          if (sIdx === -1) return prevSessions;

          const s = prevSessions[sIdx];
          const mList = [...s.messages];
          const lastMsg = { ...mList[mList.length - 1], content: accumulatedText };
          mList[mList.length - 1] = lastMsg;

          const updated = [...prevSessions];
          updated[sIdx] = { ...s, messages: mList, updatedAt: Date.now() };
          return updated;
        });
      }

      // Final save to localStorage
      setSessions((finalSessions) => {
        saveSessions(finalSessions);
        return finalSessions;
      });
    } catch (err) {
      if (err.name === "AbortError") {
        setSessions((finalSessions) => {
          saveSessions(finalSessions);
          return finalSessions;
        });
      } else {
        const errMsg = `[Error]: ${err.message || "Gagal menghubungi AI provider"}`;
        setSessions((prevSessions) => {
          const sIdx = prevSessions.findIndex((s) => s.id === targetSessionId);
          if (sIdx === -1) return prevSessions;

          const s = prevSessions[sIdx];
          const mList = [...s.messages];
          const lastMsg = mList[mList.length - 1];
          mList[mList.length - 1] = {
            ...lastMsg,
            content: lastMsg.content ? `${lastMsg.content}\n\n${errMsg}` : errMsg
          };

          const updated = [...prevSessions];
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

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#09090b] text-[#ededed]">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed top-4 right-4 z-50 flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-950/80 border border-amber-800 text-amber-200 text-xs shadow-xl animate-fade-in">
          <AlertCircle size={16} className="text-amber-400 shrink-0" />
          <span>{toastMessage}</span>
          <button onClick={() => setToastMessage(null)} className="ml-2 hover:text-white">
            <X size={14} />
          </button>
        </div>
      )}

      {/* Sidebar */}
      <Sidebar
        isOpen={sidebarOpen}
        onToggle={() => setSidebarOpen(!sidebarOpen)}
        sessions={sessions}
        currentSessionId={activeSessionId}
        onSelectSession={handleSelectSession}
        onNewChat={handleNewChat}
        onDeleteSession={handleDeleteSession}
        settings={settings}
        onUpdateSettings={handleUpdateSettings}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      {/* Main Container */}
      <div className="flex-1 flex flex-col h-full min-w-0 relative">
        {/* Top Navigation Bar */}
        <header className="h-14 border-b border-[#1e1e22] px-4 flex items-center justify-between shrink-0 bg-[#09090b]/80 backdrop-blur-md z-10">
          <div className="flex items-center gap-2 min-w-0">
            {!sidebarOpen && (
              <button
                onClick={() => setSidebarOpen(true)}
                className="p-2 rounded-xl text-neutral-400 hover:text-white hover:bg-[#18181b] transition-colors"
                title="Open sidebar"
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
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-[#27272a] bg-[#141417] hover:bg-[#1e1e24] text-xs text-neutral-300 transition-colors shadow-xs"
              title="API Settings"
            >
              <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
              <span className="font-medium text-[11px]">{currentProvider.name.split(" ")[0]}</span>
              <span className="text-neutral-500 text-[10px]">
                ({settings?.models?.[currentProvider.id] || settings?.model || currentProvider.defaultModel})
              </span>
              <Settings size={13} className="ml-0.5 text-neutral-400" />
            </button>
          </div>
        </header>

        {/* Chat Area */}
        <ChatArea
          messages={activeSession?.messages || []}
          isStreaming={isStreaming}
          onSelectPrompt={(prompt) => handleSendMessage(prompt)}
          scrollRef={scrollRef}
        />

        {/* Chat Input */}
        <ChatInput
          input={input}
          setInput={setInput}
          onSend={() => handleSendMessage()}
          onStop={handleStopStream}
          isLoading={isStreaming}
          providerName={currentProvider.name}
          modelName={settings?.models?.[currentProvider.id] || settings?.model || currentProvider.defaultModel}
        />
      </div>

      {/* Settings Modal */}
      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={settings}
        onSave={handleUpdateSettings}
      />
    </div>
  );
}
