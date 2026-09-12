"use client";

import { useState, useEffect } from "react";
import { X, Eye, EyeOff, Save, Check, Trash2, Download } from "lucide-react";
import { PROVIDERS, DEFAULT_SYSTEM_PROMPT } from "../lib/providers.js";

/**
 * Settings dialog.
 * - Per-provider API key / base URL / model / system prompt
 * - Temperature, default model
 * - Data controls: export everything, wipe keys + conversations
 * API keys live only in localStorage and are never echoed to logs.
 */

export default function SettingsModal({ isOpen, onClose, settings, onSave, onClearData, onExportData }) {
  const [activeProviderId, setActiveProviderId] = useState(settings?.provider || "openai");
  const [providerSettings, setProviderSettings] = useState({});
  const [temperature, setTemperature] = useState(settings?.temperature ?? 0.7);
  const [showKey, setShowKey] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    if (settings && isOpen) {
      setActiveProviderId(settings.provider || "openai");
      setTemperature(settings.temperature ?? 0.7);
      const initialMap = {};
      PROVIDERS.forEach((p) => {
        initialMap[p.id] = {
          apiKey: settings.keys?.[p.id] || (settings.provider === p.id ? settings.apiKey || "" : ""),
          baseUrl: settings.baseUrls?.[p.id] || (settings.provider === p.id ? settings.baseUrl || p.defaultBaseUrl : p.defaultBaseUrl),
          model: settings.models?.[p.id] || (settings.provider === p.id ? settings.model || p.defaultModel : p.defaultModel),
          systemPrompt: settings.systemPrompt || DEFAULT_SYSTEM_PROMPT
        };
      });
      setProviderSettings(initialMap);
      setShowKey(false);
    }
  }, [settings, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onEsc = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const currentProvider = PROVIDERS.find((p) => p.id === activeProviderId) || PROVIDERS[0];
  const currentConfig = providerSettings[activeProviderId] || {
    apiKey: "",
    baseUrl: currentProvider.defaultBaseUrl,
    model: currentProvider.defaultModel,
    systemPrompt: DEFAULT_SYSTEM_PROMPT
  };

  const updateConfig = (field, value) => {
    setProviderSettings((prev) => ({
      ...prev,
      [activeProviderId]: { ...prev[activeProviderId], [field]: value }
    }));
  };

  const handleSave = () => {
    const keys = {};
    const baseUrls = {};
    const models = {};

    PROVIDERS.forEach((p) => {
      const cfg = providerSettings[p.id] || {};
      keys[p.id] = cfg.apiKey || "";
      baseUrls[p.id] = cfg.baseUrl || p.defaultBaseUrl;
      models[p.id] = cfg.model || p.defaultModel;
    });

    const activeCfg = providerSettings[activeProviderId] || {};

    onSave({
      ...settings,
      provider: activeProviderId,
      apiKey: activeCfg.apiKey || "",
      baseUrl: activeCfg.baseUrl || currentProvider.defaultBaseUrl,
      model: activeCfg.model || currentProvider.defaultModel,
      systemPrompt: activeCfg.systemPrompt || DEFAULT_SYSTEM_PROMPT,
      temperature: Number.isFinite(Number(temperature)) ? Number(temperature) : 0.7,
      keys,
      baseUrls,
      models
    });

    setSavedSuccess(true);
    setTimeout(() => {
      setSavedSuccess(false);
      onClose();
    }, 400);
  };

  const handleClear = () => {
    if (
      window.confirm(
        "Delete ALL conversations and saved API keys from this browser? This cannot be undone."
      )
    ) {
      onClearData?.();
      onClose();
    }
  };

  const inputCls =
    "w-full bg-[#18181b] border border-[#27272a] focus:border-neutral-400 rounded-xl px-3 py-2 text-xs outline-none transition-colors";

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/70 backdrop-blur-sm animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label="Settings"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="relative w-full sm:max-w-lg max-h-[92vh] overflow-y-auto sm:max-h-[85vh] bg-[#121214] border border-[#27272a] rounded-t-2xl sm:rounded-2xl shadow-2xl p-5 sm:p-6 text-[#ededed] scrollbar-thin">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-[#27272a]">
          <h2 className="text-lg font-semibold tracking-tight">Settings</h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors min-w-[36px] min-h-[36px] flex items-center justify-center"
            title="Close"
            aria-label="Close settings"
          >
            <X size={18} />
          </button>
        </div>

        {/* Provider tabs */}
        <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5 my-4 p-1 bg-[#18181b] rounded-xl border border-[#27272a]">
          {PROVIDERS.map((p) => {
            const isActive = p.id === activeProviderId;
            const hasKey = Boolean(providerSettings[p.id]?.apiKey);
            return (
              <button
                key={p.id}
                onClick={() => setActiveProviderId(p.id)}
                className={`relative py-1.5 text-[11px] font-medium rounded-lg transition-all text-center truncate px-1 min-h-[32px] ${
                  isActive ? "bg-[#27272a] text-white shadow-sm" : "text-neutral-400 hover:text-neutral-200"
                }`}
                title={p.description}
              >
                {p.name}
                {hasKey && (
                  <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-emerald-400" />
                )}
              </button>
            );
          })}
        </div>

        <p className="text-[11px] text-neutral-500 -mt-2 mb-4">{currentProvider.description}</p>

        <div className="space-y-4 text-xs">
          {/* API key */}
          <div>
            <label className="block font-medium text-neutral-300 mb-1.5">
              API Key{currentProvider.requiresKey ? "" : " (optional)"}
            </label>
            <div className="relative">
              <input
                type={showKey ? "text" : "password"}
                value={currentConfig.apiKey || ""}
                onChange={(e) => updateConfig("apiKey", e.target.value)}
                placeholder={currentProvider.keyPlaceholder}
                autoComplete="off"
                spellCheck="false"
                className={`${inputCls} pr-9`}
              />
              <button
                type="button"
                onClick={() => setShowKey(!showKey)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-500 hover:text-neutral-300"
                aria-label={showKey ? "Hide API key" : "Show API key"}
              >
                {showKey ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
            </div>
            <p className="mt-1 text-[11px] text-neutral-500">
              Stored only in this browser. Sent directly to {currentProvider.name}, never logged.
            </p>
          </div>

          {/* Base URL */}
          <div>
            <label className="block font-medium text-neutral-300 mb-1.5">
              Base URL {activeProviderId === "custom" && <span className="text-neutral-400">(required)</span>}
            </label>
            <input
              type="text"
              value={currentConfig.baseUrl || ""}
              onChange={(e) => updateConfig("baseUrl", e.target.value)}
              placeholder={currentProvider.defaultBaseUrl || "http://localhost:1234/v1"}
              spellCheck="false"
              className={inputCls}
            />
          </div>

          {/* Model */}
          <div>
            <label className="block font-medium text-neutral-300 mb-1.5">Model</label>
            {currentProvider.models && currentProvider.models.length > 0 ? (
              <select
                value={currentConfig.model || currentProvider.defaultModel}
                onChange={(e) => updateConfig("model", e.target.value)}
                className={inputCls}
              >
                {currentProvider.models.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.id})
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                value={currentConfig.model || ""}
                onChange={(e) => updateConfig("model", e.target.value)}
                placeholder="e.g. llama-3.3-70b or local-model"
                spellCheck="false"
                className={inputCls}
              />
            )}
          </div>

          {/* System prompt */}
          <div>
            <label className="block font-medium text-neutral-300 mb-1.5">System Prompt</label>
            <textarea
              rows={3}
              value={currentConfig.systemPrompt || ""}
              onChange={(e) => updateConfig("systemPrompt", e.target.value)}
              placeholder="Instructions for the AI..."
              className={`${inputCls} resize-none p-3`}
            />
          </div>

          {/* Temperature */}
          <div>
            <label className="block font-medium text-neutral-300 mb-1.5">
              Temperature: <span className="text-neutral-400 font-mono">{temperature.toFixed(1)}</span>
            </label>
            <input
              type="range"
              min="0"
              max="2"
              step="0.1"
              value={temperature}
              onChange={(e) => setTemperature(parseFloat(e.target.value))}
              className="w-full accent-white h-2"
              aria-label="Temperature"
            />
            <div className="flex justify-between text-[10px] text-neutral-500 mt-0.5">
              <span>Precise</span>
              <span>Balanced</span>
              <span>Creative</span>
            </div>
          </div>
        </div>

        {/* Data controls */}
        <div className="mt-6 pt-4 border-t border-[#27272a] space-y-2">
          <div className="text-[10px] font-semibold tracking-wider text-neutral-500 uppercase">
            Local Data
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <button
              onClick={onExportData}
              className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 text-[11px] text-neutral-300 border border-[#27272a] bg-[#18181b] hover:bg-[#1f1f23] rounded-xl transition-colors min-h-[38px]"
            >
              <Download size={13} />
              Export chats & settings
            </button>
            <button
              onClick={handleClear}
              className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 text-[11px] text-red-300 border border-red-900/60 bg-red-950/30 hover:bg-red-950/50 rounded-xl transition-colors min-h-[38px]"
            >
              <Trash2 size={13} />
              Delete all data & keys
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 mt-6 pt-4 border-t border-[#27272a]">
          <button
            onClick={onClose}
            className="px-3.5 py-2 text-xs text-neutral-400 hover:text-neutral-200 rounded-lg hover:bg-neutral-800/60 transition-colors min-h-[38px]"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-black bg-white hover:bg-neutral-200 rounded-lg shadow-sm transition-all min-h-[38px]"
          >
            {savedSuccess ? <Check size={14} /> : <Save size={14} />}
            {savedSuccess ? "Saved" : "Save Changes"}
          </button>
        </div>
      </div>
    </div>
  );
}
