"use client";

import { memo, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  Copy,
  Check,
  Sparkles,
  Bot,
  User,
  Code,
  Lightbulb,
  PenTool,
  RefreshCw,
  Pencil,
  ArrowDown,
  Square
} from "lucide-react";

/* ---------- helpers ---------- */

function useCopy(timeout = 2000) {
  const [copied, setCopied] = useState(false);
  const copy = (text) => {
    if (!navigator?.clipboard) return;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), timeout);
  };
  return { copied, copy };
}

/* ---------- code block ---------- */

function CodeBlock({ className, children, ...props }) {
  const { copied, copy } = useCopy();
  const match = /language-(\w+)/.exec(className || "");
  const lang = match ? match[1] : "";
  const codeContent = String(children).replace(/\n$/, "");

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
          onClick={() => copy(codeContent)}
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

/* ---------- markdown renderer (memoized: completed messages never re-parse) ---------- */

const Markdown = memo(function Markdown({ content }) {
  return (
    <div className="prose prose-invert prose-neutral max-w-none text-[13px] leading-relaxed
      prose-p:my-2 prose-pre:my-0 prose-headings:mb-2 prose-headings:mt-4 prose-ul:my-2 prose-ol:my-2 prose-li:my-0.5
      prose-code:before:content-none prose-code:after:content-none">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          code: CodeBlock,
          a: ({ node, href, children, ...rest }) => (
            <a href={href} target="_blank" rel="noopener noreferrer" {...rest}>
              {children}
            </a>
          )
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
});

/* ---------- message row ---------- */

const MessageRow = memo(function MessageRow({
  msg,
  isStreaming,
  isLast,
  onRegenerate,
  onEdit,
  model
}) {
  const { copied, copy } = useCopy();
  const isUser = msg.role === "user";
  const isLastAssistant = !isUser && isLast;
  const showError = Boolean(msg.error);

  return (
    <div className={`group/msg flex gap-3 text-sm ${isUser ? "justify-end" : "justify-start"}`}>
      {!isUser && (
        <div className="w-7 h-7 rounded-lg bg-[#1a1a1e] border border-[#27272a] flex items-center justify-center shrink-0 mt-0.5 text-neutral-300">
          <Bot size={15} />
        </div>
      )}

      <div className="flex flex-col items-end max-w-[85%] min-w-0">
        <div
          className={`rounded-2xl px-4 py-3 w-fit ${isUser
            ? "bg-[#27272a] text-white rounded-br-md"
            : showError
              ? "bg-red-950/40 border border-red-900/60 text-red-100 rounded-bl-md w-full"
              : "bg-[#141417] border border-[#232328] text-[#ededed] rounded-bl-md"}`}
        >
          {isUser ? (
            <div className="whitespace-pre-wrap leading-relaxed text-[13px] break-words">{msg.content}</div>
          ) : isStreaming && isLastAssistant && !msg.content ? (
            <div className="flex items-center gap-2 py-1.5 px-1">
              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-dot-1" />
              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-dot-2" />
              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-dot-3" />
            </div>
          ) : (
            <>
              {msg.error ? (
                <div className="text-[13px] leading-relaxed">{msg.content}</div>
              ) : (
                <Markdown content={msg.content} />
              )}
              {isStreaming && isLastAssistant && !msg.error && (
                <span className="animate-cursor-glow" />
              )}
            </>
          )}
        </div>

        {/* Hover actions */}
        <div
          className={`flex items-center gap-0.5 mt-1 opacity-0 group-hover/msg:opacity-100 focus-within:opacity-100 transition-opacity ${isUser ? "" : "self-start"}`}
        >
          <button
            onClick={() => copy(msg.content)}
            className="p-1.5 rounded-lg text-neutral-500 hover:text-neutral-200 hover:bg-[#18181b] transition-colors"
            title="Copy message"
          >
            {copied ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
          </button>

          {isUser && onEdit && !isStreaming && (
            <button
              onClick={() => onEdit(msg.content)}
              className="p-1.5 rounded-lg text-neutral-500 hover:text-neutral-200 hover:bg-[#18181b] transition-colors"
              title="Edit & resend"
            >
              <Pencil size={13} />
            </button>
          )}

          {!isUser && onRegenerate && isLastAssistant && !isStreaming && (
            <button
              onClick={onRegenerate}
              className="p-1.5 rounded-lg text-neutral-500 hover:text-neutral-200 hover:bg-[#18181b] transition-colors"
              title="Regenerate response"
            >
              <RefreshCw size={13} />
            </button>
          )}

          {!isUser && !isStreaming && msg.model && (
            <span className="text-[10px] text-neutral-600 px-1.5 py-1 truncate max-w-[160px]">
              {msg.model}
            </span>
          )}
        </div>
      </div>

      {isUser && (
        <div className="w-7 h-7 rounded-lg bg-[#27272a] flex items-center justify-center shrink-0 mt-0.5 text-neutral-400">
          <User size={15} />
        </div>
      )}
    </div>
  );
});

/* ---------- chat area ---------- */

export default function ChatArea({
  messages = [],
  isStreaming = false,
  onSelectPrompt,
  scrollRef,
  isAtBottom,
  onScrollToBottom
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

  const lastIdx = messages.length - 1;

  const emptyState = (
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
            <div className="text-[11px] text-neutral-500 line-clamp-2 leading-snug">{p.desc}</div>
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div className="relative flex-1 overflow-y-auto px-4 py-6 scrollbar-thin" data-chat-scroll>
      {messages.length === 0 ? (
        emptyState
      ) : (
        <div className="max-w-3xl mx-auto space-y-6">
          {messages.map((msg, index) => (
            <MessageRow
              key={msg.id || index}
              msg={msg}
              isStreaming={isStreaming}
              isLast={index === lastIdx}
            />
          ))}
          <div ref={scrollRef} className="h-px" />
        </div>
      )}

      {/* Scroll-to-bottom pill */}
      {messages.length > 0 && !isAtBottom && (
        <button
          onClick={onScrollToBottom}
          className="sticky bottom-4 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#1f1f23] border border-[#27272a] text-xs text-neutral-300 shadow-lg hover:bg-[#27272a] transition-colors animate-fade-in"
          title="Scroll to bottom"
        >
          <ArrowDown size={13} />
          <span>Latest</span>
        </button>
      )}
    </div>
  );
}
