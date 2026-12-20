// !! Prices are USD per 1M tokens and are UNVERIFIED starter values. Check each against
// the official URL in PRICING_SOURCES.md and update before submitting.
export type Provider = 'openai' | 'anthropic' | 'google' | 'mistral' | 'deepseek' | 'groq';
export interface ModelInfo { id: string; provider: Provider; name: string; size: 'flagship' | 'mid' | 'small'; tier: 1 | 2 | 3; inPrice: number; outPrice: number }
// cacheRead/cacheWrite: multiplier on input price. batch: discount fraction for async batch.
export interface ProviderInfo { cacheRead: number; cacheWrite: number; batch: number }
export const PROVIDERS: Record<Provider, ProviderInfo> = {
  openai: { cacheRead: 0.1, cacheWrite: 1, batch: 0.5 },
  anthropic: { cacheRead: 0.1, cacheWrite: 1.25, batch: 0.5 },
  google: { cacheRead: 0.1, cacheWrite: 1, batch: 0.5 },
  mistral: { cacheRead: 1, cacheWrite: 1, batch: 0.5 }, // no cache discount assumed
  deepseek: { cacheRead: 0.1, cacheWrite: 1, batch: 0 }, // no batch API assumed
  groq: { cacheRead: 1, cacheWrite: 1, batch: 0.5 },
};
const m = (id: string, provider: Provider, name: string, size: ModelInfo['size'], tier: 1 | 2 | 3, inPrice: number, outPrice: number): ModelInfo => ({ id, provider, name, size, tier, inPrice, outPrice });
export const CATALOG: ModelInfo[] = [
  m('gpt-5', 'openai', 'GPT-5', 'flagship', 1, 1.25, 10),
  m('gpt-5-mini', 'openai', 'GPT-5 mini', 'mid', 2, 0.25, 2),
  m('gpt-5-nano', 'openai', 'GPT-5 nano', 'small', 3, 0.05, 0.4),
  m('claude-opus', 'anthropic', 'Claude Opus', 'flagship', 1, 5, 25),
  m('claude-sonnet', 'anthropic', 'Claude Sonnet', 'mid', 2, 3, 15),
  m('claude-haiku', 'anthropic', 'Claude Haiku', 'small', 2, 1, 5),
  m('gemini-2.5-pro', 'google', 'Gemini 2.5 Pro', 'flagship', 1, 1.25, 10),
  m('gemini-2.5-flash', 'google', 'Gemini 2.5 Flash', 'mid', 2, 0.3, 2.5),
  m('gemini-2.5-flash-lite', 'google', 'Gemini 2.5 Flash-Lite', 'small', 3, 0.1, 0.4),
  m('mistral-large', 'mistral', 'Mistral Large', 'flagship', 1, 2, 6),
  m('mistral-medium', 'mistral', 'Mistral Medium', 'mid', 2, 0.4, 2),
  m('mistral-small', 'mistral', 'Mistral Small', 'small', 3, 0.1, 0.3),
  m('deepseek-reasoner', 'deepseek', 'DeepSeek Reasoner', 'flagship', 1, 0.28, 0.42), // DeepSeek has no small tier
  m('deepseek-chat', 'deepseek', 'DeepSeek Chat', 'mid', 2, 0.28, 0.42),
  m('llama-3.3-70b', 'groq', 'Llama 3.3 70B (Groq)', 'flagship', 2, 0.59, 0.79),
  m('llama-4-scout', 'groq', 'Llama 4 Scout (Groq)', 'mid', 3, 0.11, 0.34),
  m('llama-3.1-8b', 'groq', 'Llama 3.1 8B (Groq)', 'small', 3, 0.05, 0.08),
];
export const getModel = (id: string) => CATALOG.find((x) => x.id === id);
