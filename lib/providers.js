/**
 * Central provider registry.
 *
 * Adding a new provider = append one entry here. Every entry drives the
 * Settings UI, the header/sidebar selectors and the /api/chat proxy, so no
 * provider-specific logic ever needs to live in a component.
 *
 * Fields:
 *   id             unique key used in settings maps (keys/baseUrls/models)
 *   name           display name
 *   defaultBaseUrl OpenAI-compatible (or Anthropic) API root
 *   defaultModel   model id used when none saved
 *   models         curated fallback list (UI also accepts free-text ids)
 *   keyPlaceholder shown in Settings
 *   requiresKey    false for local servers where a key is optional
 *   api            wire protocol the /api/chat proxy should use
 *   description    one-liner shown in Settings
 */

export const PROVIDERS = [
  {
    id: 'openai',
    name: 'OpenAI',
    defaultBaseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4o',
    models: [
      { id: 'gpt-4o', name: 'GPT-4o' },
      { id: 'gpt-4o-mini', name: 'GPT-4o Mini' },
      { id: 'o1-preview', name: 'o1-preview' },
      { id: 'o1-mini', name: 'o1-mini' }
    ],
    keyPlaceholder: 'sk-...',
    requiresKey: true,
    api: 'openai',
    description: 'OpenAI official API (GPT-4o, o1, etc.)'
  },
  {
    id: 'anthropic',
    name: 'Anthropic',
    defaultBaseUrl: 'https://api.anthropic.com/v1',
    defaultModel: 'claude-3-5-sonnet-20241022',
    models: [
      { id: 'claude-3-5-sonnet-20241022', name: 'Claude 3.5 Sonnet' },
      { id: 'claude-3-5-haiku-20241022', name: 'Claude 3.5 Haiku' },
      { id: 'claude-3-opus-20240229', name: 'Claude 3 Opus' }
    ],
    keyPlaceholder: 'sk-ant-...',
    requiresKey: true,
    api: 'anthropic',
    description: 'Anthropic official Claude Messages API'
  },
  {
    id: 'xai',
    name: 'xAI',
    defaultBaseUrl: 'https://api.x.ai/v1',
    defaultModel: 'grok-2-latest',
    models: [
      { id: 'grok-2-latest', name: 'Grok 2' },
      { id: 'grok-2-vision-latest', name: 'Grok 2 Vision' },
      { id: 'grok-beta', name: 'Grok Beta' }
    ],
    keyPlaceholder: 'xai-...',
    requiresKey: true,
    api: 'openai',
    description: 'xAI official API for Grok models'
  },
  {
    id: 'openrouter',
    name: 'OpenRouter',
    defaultBaseUrl: 'https://openrouter.ai/api/v1',
    defaultModel: 'openai/gpt-4o-mini',
    models: [
      { id: 'openai/gpt-4o-mini', name: 'GPT-4o Mini' },
      { id: 'anthropic/claude-3.5-sonnet', name: 'Claude 3.5 Sonnet' },
      { id: 'meta-llama/llama-3.3-70b-instruct', name: 'Llama 3.3 70B' },
      { id: 'deepseek/deepseek-chat', name: 'DeepSeek Chat' }
    ],
    keyPlaceholder: 'sk-or-...',
    requiresKey: true,
    api: 'openai',
    description: 'One key, hundreds of models via OpenRouter'
  },
  {
    id: 'deepseek',
    name: 'DeepSeek',
    defaultBaseUrl: 'https://api.deepseek.com/v1',
    defaultModel: 'deepseek-chat',
    models: [
      { id: 'deepseek-chat', name: 'DeepSeek Chat (V3)' },
      { id: 'deepseek-reasoner', name: 'DeepSeek Reasoner (R1)' }
    ],
    keyPlaceholder: 'sk-...',
    requiresKey: true,
    api: 'openai',
    description: 'DeepSeek official API'
  },
  {
    id: 'ollama',
    name: 'Ollama',
    defaultBaseUrl: 'http://localhost:11434/v1',
    defaultModel: 'llama3.1',
    models: [
      { id: 'llama3.1', name: 'Llama 3.1' },
      { id: 'qwen2.5', name: 'Qwen 2.5' },
      { id: 'mistral', name: 'Mistral' },
      { id: 'phi4', name: 'Phi 4' }
    ],
    keyPlaceholder: 'not needed for local Ollama',
    requiresKey: false,
    api: 'openai',
    description: 'Local models via Ollama (no key required)'
  },
  {
    id: 'custom',
    name: 'Custom',
    defaultBaseUrl: '',
    defaultModel: '',
    models: [],
    keyPlaceholder: 'API key (optional)',
    requiresKey: false,
    api: 'openai',
    description: 'Any OpenAI-compatible endpoint: LM Studio, vLLM, or other'
  }
];

export const DEFAULT_SYSTEM_PROMPT =
  'You are a helpful, concise, and smart AI assistant.';

export function getProvider(id) {
  return PROVIDERS.find((p) => p.id === id) || PROVIDERS[0];
}

export function getDefaultSettings() {
  return {
    provider: 'openai',
    model: 'gpt-4o',
    baseUrl: 'https://api.openai.com/v1',
    apiKey: '',
    systemPrompt: DEFAULT_SYSTEM_PROMPT,
    temperature: 0.7,
    // Per-provider maps, filled in by SettingsModal:
    keys: {},
    baseUrls: {},
    models: {}
  };
}
