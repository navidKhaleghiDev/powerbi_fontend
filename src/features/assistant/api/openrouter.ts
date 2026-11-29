import type { ChatError, ChatMessage } from '../lib/core';

export const SUPPORTED_MODELS = ['openrouter/free', 'openai/gpt-5.2'] as const;

export const requestAnswer = async (
  key: string,
  model: string,
  messages: ChatMessage[],
  signal: AbortSignal,
): Promise<string> => {
  if (!SUPPORTED_MODELS.some((supported) => supported === model)) throw new Error('modelError');
  let response: Response;
  try {
    response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      redirect: 'error',
      credentials: 'omit',
      signal,
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, messages, stream: false, max_tokens: 1500 }),
    });
  } catch {
    throw new Error(signal.aborted ? 'stopped' : 'network');
  }
  if (!response.ok) {
    const code: ChatError =
      response.status === 401 || response.status === 403
        ? 'credentials'
        : response.status === 402
          ? 'credits'
          : response.status === 429
            ? 'rateLimit'
            : response.status === 400 || response.status === 404 || response.status === 422
              ? 'modelError'
              : 'network';
    throw new Error(code);
  }
  try {
    const data = (await response.json()) as {
      choices?: { message?: { content?: unknown } }[];
    } | null;
    const answer = data?.choices?.[0]?.message?.content;
    if (typeof answer !== 'string' || !answer.trim() || answer.length > 24000)
      throw new Error('malformed');
    return answer;
  } catch {
    throw new Error(signal.aborted ? 'stopped' : 'malformed');
  }
};
