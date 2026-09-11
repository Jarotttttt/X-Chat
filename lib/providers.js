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
    description: 'OpenAI official API (GPT-4o, o1, etc.)'
  },
  {
    id: 'xai',
    name: 'xAI (Grok)',
    defaultBaseUrl: 'https://api.x.ai/v1',
    defaultModel: 'grok-2-latest',
    models: [
      { id: 'grok-2-latest', name: 'Grok 2' },
      { id: 'grok-2-vision-latest', name: 'Grok 2 Vision' },
      { id: 'grok-beta', name: 'Grok Beta' }
    ],
    keyPlaceholder: 'xai-...',
    description: 'xAI official API for Grok models'
  },
  {
    id: 'anthropic',
    name: 'Anthropic (Claude)',
    defaultBaseUrl: 'https://api.anthropic.com/v1',
    defaultModel: 'claude-3-5-sonnet-20241022',
    models: [
      { id: 'claude-3-5-sonnet-20241022', name: 'Claude 3.5 Sonnet' },
      { id: 'claude-3-5-haiku-20241022', name: 'Claude 3.5 Haiku' },
      { id: 'claude-3-opus-20240229', name: 'Claude 3 Opus' }
    ],
    keyPlaceholder: 'sk-ant-...',
    description: 'Anthropic official Claude Messages API'
  },
  {
    id: 'custom',
    name: 'Custom (OpenAI-compatible)',
    defaultBaseUrl: '',
    defaultModel: '',
    models: [],
    keyPlaceholder: 'Custom API Key (optional)',
    description: 'Self-hosted or alternative OpenAI-compatible endpoint (Ollama, vLLM, DeepSeek, etc.)'
  }
];

export function getProvider(id) {
  return PROVIDERS.find((p) => p.id === id) || PROVIDERS[0];
}

export function getDefaultSettings() {
  return {
    provider: 'openai',
    model: 'gpt-4o',
    baseUrl: 'https://api.openai.com/v1',
    apiKey: '',
    systemPrompt: 'You are a helpful, concise, and smart AI assistant.'
  };
}
