"use client";

import { useRef, useEffect } from "react";
import { ArrowUp, Square } from "lucide-react";

export default function ChatInput({
  input,
  setInput,
  onSend,
  onStop,
  isLoading,
  providerName = "OpenAI",
  modelName = "gpt-4o",
  disabled = false
}) {
  const textareaRef = useRef(null);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
    }
  }, [input]);

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      if (!isLoading && input.trim()) onSend();
    }
  };

  return (
    <div
      className="w-full max-w-3xl mx-auto px-4 pb-4"
      style={{ paddingBottom: "max(1rem, env(safe-area-inset-bottom))" }}
    >
      <div className="relative flex flex-col bg-[#141417] border border-[#27272a] focus-within:border-neutral-500 rounded-2xl p-2.5 transition-colors shadow-lg">
        <label htmlFor="chat-input" className="sr-only">
          Message
        </label>
        <textarea
          id="chat-input"
          ref={textareaRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          placeholder="Ask anything... (Enter to send, Shift+Enter for newline)"
          rows={1}
          className="w-full bg-transparent text-sm text-[#ededed] placeholder-neutral-500 resize-none outline-none max-h-48 overflow-y-auto px-2 py-1.5 scrollbar-thin"
        />

        <div className="flex items-center justify-between pt-2 px-1 text-xs">
          <div className="text-[11px] text-neutral-500 truncate max-w-[70%]">
            Using <span className="text-neutral-300 font-medium">{providerName}</span> &bull;{" "}
            <span className="text-neutral-400">{modelName}</span>
          </div>

          <div className="flex items-center gap-1">
            {isLoading ? (
              <button
                type="button"
                onClick={onStop}
                className="p-2 rounded-xl bg-red-500/15 text-red-400 hover:bg-red-500/25 transition-colors min-w-[36px] min-h-[36px] flex items-center justify-center"
                title="Stop generation"
                aria-label="Stop generation"
              >
                <Square size={16} className="fill-current" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onSend}
                disabled={!input.trim() || disabled}
                className={`p-2 rounded-xl transition-colors min-w-[36px] min-h-[36px] flex items-center justify-center ${
                  input.trim() && !disabled
                    ? "bg-white text-black hover:bg-neutral-200"
                    : "bg-[#27272a] text-neutral-500 cursor-not-allowed"
                }`}
                title="Send message"
                aria-label="Send message"
              >
                <ArrowUp size={16} />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
