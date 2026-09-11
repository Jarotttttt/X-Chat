"use client";

import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Copy, Check, Sparkles, Bot, User, Code, Compass, Lightbulb, PenTool } from "lucide-react";

function CodeBlock({ className, children, ...props }) {
  const [copied, setCopied] = useState(false);
  const match = /language-(\w+)/.exec(className || "");
  const lang = match ? match[1] : "";
  const codeContent = String(children).replace(/\n$/, "");

  const handleCopy = () => {
    if (!navigator?.clipboard) return;
    navigator.clipboard.writeText(codeContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Inline code snippet
  if (!match && !String(children).includes("\n")) {
    return (
      <code className="bg-[#222227] text-neutral-200 px-1.5 py-0.5 rounded text-[13px] font-mono" {...props}>
        {children}
      </code>
    );
  }

  return (
    <div className="relative my-3 rounded-xl overflow-hidden border border-[#27272a] bg-[#0d0d0f]">
      <div className="flex items-center justify-between px-3 py-1.5 bg-[#17171a] border-b border-[#27272a] text-[11px] text-neutral-400 font-mono">
        <span>{lang || "code"}</span>
        <button
          onClick={handleCopy}
          className="flex items-center gap-1 hover:text-white transition-colors"
          title="Copy code"
        >
          {copied ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
          <span>{copied ? "Copied!" : "Copy"}</span>
        </button>
      </div>
      <div className="p-3 overflow-x-auto text-xs leading-relaxed font-mono">
        <code className={className} {...props}>
          {children}
        </code>
      </div>
    </div>
  );
}

export default function ChatArea({
  messages = [],
  isStreaming = false,
  onSelectPrompt,
  scrollRef
}) {
  const examplePrompts = [
    {
      icon: <Code size={16} className="text-blue-400" />,
      title: "Write clean code",
      desc: "Create a debounce hook in TypeScript with unit test"
    },
    {
      icon: <Lightbulb size={16} className="text-amber-400" />,
      title: "Brainstorm ideas",
      desc: "Suggest 3 unique startup features for an AI developer workspace"
    },
    {
      icon: <PenTool size={16} className="text-emerald-400" />,
      title: "Draft an announcement",
      desc: "Write a punchy launch tweet announcing an open-source tool"
    }
  ];

  if (messages.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-6 text-center max-w-2xl mx-auto animate-fade-in">
        <div className="w-12 h-12 rounded-2xl bg-[#18181b] border border-[#27272a] flex items-center justify-center mb-4 text-white shadow-lg">
          <Sparkles size={24} />
        </div>
        <h1 className="text-xl font-semibold tracking-tight text-white mb-2">
          What can I help you ship today?
        </h1>
        <p className="text-xs text-neutral-400 mb-8 max-w-md">
          Universal multi-provider AI chat interface. Connect OpenAI, Grok, Claude, or self-hosted local models.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full text-left">
          {examplePrompts.map((p, i) => (
            <button
              key={i}
              onClick={() => onSelectPrompt?.(p.desc)}
              className="p-3.5 rounded-xl bg-[#141417] border border-[#232328] hover:border-neutral-500 hover:bg-[#1a1a1f] transition-all text-xs group cursor-pointer"
            >
              <div className="mb-2 p-1.5 w-fit rounded-lg bg-[#1f1f24] group-hover:scale-105 transition-transform">
                {p.icon}
              </div>
              <div className="font-medium text-neutral-200 mb-1">{p.title}</div>
              <div className="text-[11px] text-neutral-500 line-clamp-2 leading-snug">
                {p.desc}
              </div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto px-4 py-6 space-y-6 scrollbar-thin">
      <div className="max-w-3xl mx-auto space-y-6">
        {messages.map((msg, index) => {
          const isUser = msg.role === "user";
          const isLastAssistant = !isUser && index === messages.length - 1;

          return (
            <div
              key={index}
              className={`flex gap-3 text-sm ${isUser ? "justify-end" : "justify-start"}`}
            >
              {!isUser && (
                <div className="w-7 h-7 rounded-lg bg-[#1a1a1e] border border-[#27272a] flex items-center justify-center shrink-0 mt-0.5 text-neutral-300">
                  <Bot size={15} />
                </div>
              )}

              <div
                className={`rounded-2xl px-4 py-3 max-w-[85%] ${
                  isUser
                    ? "bg-[#27272a] text-white rounded-br-xs"
                    : "bg-[#141417] border border-[#232328] text-[#ededed] rounded-bl-xs"
                }`}
              >
                {isUser ? (
                  <div className="whitespace-pre-wrap leading-relaxed text-[13px]">{msg.content}</div>
                ) : isStreaming && isLastAssistant && !msg.content ? (
                  <div className="flex items-center gap-2 py-1.5 px-1">
                    <span className="w-2 h-2 rounded-full bg-cyan-400 animate-dot-1" />
                    <span className="w-2 h-2 rounded-full bg-cyan-400 animate-dot-2" />
                    <span className="w-2 h-2 rounded-full bg-cyan-400 animate-dot-3" />
                  </div>
                ) : (
                  <div className="prose prose-invert prose-neutral max-w-none text-[13px] leading-relaxed">
                    <ReactMarkdown
                      remarkPlugins={[remarkGfm]}
                      components={{
                        code: CodeBlock
                      }}
                    >
                      {msg.content}
                    </ReactMarkdown>

                    {isStreaming && isLastAssistant && (
                      <span className="animate-cursor-glow" />
                    )}
                  </div>
                )}
              </div>

              {isUser && (
                <div className="w-7 h-7 rounded-lg bg-[#27272a] flex items-center justify-center shrink-0 mt-0.5 text-neutral-400">
                  <User size={15} />
                </div>
              )}
            </div>
          );
        })}
        <div ref={scrollRef} />
      </div>
    </div>
  );
}
