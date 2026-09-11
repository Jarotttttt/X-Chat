"use client";

import { useState, useEffect } from "react";
import { X, Eye, EyeOff, Save, Check } from "lucide-react";
import { PROVIDERS } from "../lib/providers.js";

export default function SettingsModal({ isOpen, onClose, settings, onSave }) {
  const [activeProviderId, setActiveProviderId] = useState(settings?.provider || "openai");
  const [providerSettings, setProviderSettings] = useState({});
  const [showKey, setShowKey] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    if (settings) {
      setActiveProviderId(settings.provider || "openai");
      const initialMap = {};
      PROVIDERS.forEach((p) => {
        initialMap[p.id] = {
          apiKey: settings.keys?.[p.id] || (settings.provider === p.id ? settings.apiKey || "" : ""),
          baseUrl: settings.baseUrls?.[p.id] || (settings.provider === p.id ? settings.baseUrl || p.defaultBaseUrl : p.defaultBaseUrl),
          model: settings.models?.[p.id] || (settings.provider === p.id ? settings.model || p.defaultModel : p.defaultModel),
          systemPrompt: settings.systemPrompt || "You are a helpful, concise, and smart AI assistant."
        };
      });
      setProviderSettings(initialMap);
    }
  }, [settings, isOpen]);

  if (!isOpen) return null;

  const currentProvider = PROVIDERS.find((p) => p.id === activeProviderId) || PROVIDERS[0];
  const currentConfig = providerSettings[activeProviderId] || {
    apiKey: "",
    baseUrl: currentProvider.defaultBaseUrl,
    model: currentProvider.defaultModel,
    systemPrompt: "You are a helpful, concise, and smart AI assistant."
  };

  const updateConfig = (field, value) => {
    setProviderSettings((prev) => ({
      ...prev,
      [activeProviderId]: {
        ...prev[activeProviderId],
        [field]: value
      }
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

    const payload = {
      ...settings,
      provider: activeProviderId,
      apiKey: activeCfg.apiKey || "",
      baseUrl: activeCfg.baseUrl || currentProvider.defaultBaseUrl,
      model: activeCfg.model || currentProvider.defaultModel,
      systemPrompt: activeCfg.systemPrompt || "You are a helpful, concise, and smart AI assistant.",
      keys,
      baseUrls,
      models
    };

    onSave(payload);
    setSavedSuccess(true);
    setTimeout(() => {
      setSavedSuccess(false);
      onClose();
    }, 400);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-lg bg-[#121214] border border-[#27272a] rounded-2xl shadow-2xl p-6 text-[#ededed]">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-[#27272a]">
          <h2 className="text-lg font-semibold tracking-tight">API Settings</h2>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors"
            title="Close"
          >
            <X size={18} />
          </button>
        </div>

        {/* Provider Tabs */}
        <div className="grid grid-cols-4 gap-1.5 my-4 p-1 bg-[#18181b] rounded-xl border border-[#27272a]">
          {PROVIDERS.map((p) => {
            const isActive = p.id === activeProviderId;
            return (
              <button
                key={p.id}
                onClick={() => setActiveProviderId(p.id)}
                className={`py-1.5 text-xs font-medium rounded-lg transition-all text-center truncate px-1 ${
                  isActive
                    ? "bg-[#27272a] text-white shadow-sm"
                    : "text-neutral-400 hover:text-neutral-200"
                }`}
              >
                {p.name.split(" ")[0]}
              </button>
            );
          })}
        </div>

        <div className="space-y-4 text-xs">
          {/* API Key */}
          <div>
            <label className="block font-medium text-neutral-300 mb-1.5">
              API Key ({currentProvider.name})
            </label>
            <div className="relative">
              <input
                type={showKey ? "text" : "password"}
                value={currentConfig.apiKey || ""}
                onChange={(e) => updateConfig("apiKey", e.target.value)}
                placeholder={currentProvider.keyPlaceholder}
                className="w-full bg-[#18181b] border border-[#27272a] focus:border-neutral-400 rounded-xl px-3 py-2 pr-9 text-xs outline-none transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowKey(!showKey)}
                className="absolute right-2.5 top-2.5 text-neutral-500 hover:text-neutral-300"
              >
                {showKey ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
            </div>
            <p className="mt-1 text-[11px] text-neutral-500">Stored locally in your browser. Never sent to our servers.</p>
          </div>

          {/* Base URL */}
          <div>
            <label className="block font-medium text-neutral-300 mb-1.5">
              Base URL {activeProviderId === "custom" && <span className="text-neutral-400">(Required)</span>}
            </label>
            <input
              type="text"
              value={currentConfig.baseUrl || ""}
              onChange={(e) => updateConfig("baseUrl", e.target.value)}
              placeholder={currentProvider.defaultBaseUrl || "https://api.openai.com/v1"}
              className="w-full bg-[#18181b] border border-[#27272a] focus:border-neutral-400 rounded-xl px-3 py-2 text-xs outline-none transition-colors"
            />
          </div>

          {/* Model Selection */}
          <div>
            <label className="block font-medium text-neutral-300 mb-1.5">
              Model
            </label>
            {currentProvider.models && currentProvider.models.length > 0 ? (
              <select
                value={currentConfig.model || currentProvider.defaultModel}
                onChange={(e) => updateConfig("model", e.target.value)}
                className="w-full bg-[#18181b] border border-[#27272a] focus:border-neutral-400 rounded-xl px-3 py-2 text-xs outline-none transition-colors"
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
                placeholder="e.g. llama-3.3-70b-versatile or mistral-large"
                className="w-full bg-[#18181b] border border-[#27272a] focus:border-neutral-400 rounded-xl px-3 py-2 text-xs outline-none transition-colors"
              />
            )}
          </div>

          {/* System Prompt */}
          <div>
            <label className="block font-medium text-neutral-300 mb-1.5">
              System Prompt
            </label>
            <textarea
              rows={3}
              value={currentConfig.systemPrompt || ""}
              onChange={(e) => updateConfig("systemPrompt", e.target.value)}
              placeholder="Instructions for the AI..."
              className="w-full bg-[#18181b] border border-[#27272a] focus:border-neutral-400 rounded-xl p-3 text-xs outline-none resize-none transition-colors"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 mt-6 pt-4 border-t border-[#27272a]">
          <button
            onClick={onClose}
            className="px-3.5 py-1.5 text-xs text-neutral-400 hover:text-neutral-200 rounded-lg hover:bg-neutral-800/60 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="flex items-center gap-1.5 px-4 py-1.5 text-xs font-medium text-black bg-white hover:bg-neutral-200 rounded-lg shadow-sm transition-all"
          >
            {savedSuccess ? <Check size={14} /> : <Save size={14} />}
            {savedSuccess ? "Saved" : "Save Changes"}
          </button>
        </div>
      </div>
    </div>
  );
}
