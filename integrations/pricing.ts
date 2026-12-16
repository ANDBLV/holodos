/**
 * API token pricing table (USD per 1M tokens) and RUB conversion for AI COGS telemetry.
 * Target budget (docs/ARCHITECTURE.md): <= 1.50 RUB per full session.
 */
export interface ModelRate {
  inputPer1M: number;
  cachedInputPer1M: number;
  outputPer1M: number;
}

export const USD_TO_RUB_RATE = Number(process.env.USD_TO_RUB_RATE || "83.3");

export const MODEL_RATES_USD: Record<string, ModelRate> = {
  // OpenAI GPT-6 lineup (DEC-012)
  "gpt-6.1-terra": { inputPer1M: 1.0, cachedInputPer1M: 0.05, outputPer1M: 5.0 },
  "gpt-6-luna": { inputPer1M: 0.1, cachedInputPer1M: 0.01, outputPer1M: 0.5 },
  "gpt-6.2-sol": { inputPer1M: 2.0, cachedInputPer1M: 0.1, outputPer1M: 10.0 },
  "gpt-6.1-sol": { inputPer1M: 2.0, cachedInputPer1M: 0.1, outputPer1M: 10.0 },
  "gpt-6-sol": { inputPer1M: 2.0, cachedInputPer1M: 0.1, outputPer1M: 10.0 },
  "gpt-6.2-astra": { inputPer1M: 8.0, cachedInputPer1M: 0.4, outputPer1M: 40.0 },
  // OpenAI legacy fallbacks
  "gpt-4o": { inputPer1M: 2.5, cachedInputPer1M: 1.25, outputPer1M: 10.0 },
  "gpt-4o-mini": { inputPer1M: 0.15, cachedInputPer1M: 0.075, outputPer1M: 0.6 },
  // Reserve providers (approximate standard rates)
  "gemini-2.5-flash": { inputPer1M: 0.3, cachedInputPer1M: 0.075, outputPer1M: 2.5 },
  "claude-sonnet-4-5": { inputPer1M: 3.0, cachedInputPer1M: 0.3, outputPer1M: 15.0 },
  mock: { inputPer1M: 0, cachedInputPer1M: 0, outputPer1M: 0 },
};

export function estimateCallCost(
  model: string,
  inputTokens: number,
  outputTokens: number,
  cachedInputTokens = 0
): { usd: number; rub: number } {
  const rate = MODEL_RATES_USD[model] ?? MODEL_RATES_USD["gpt-6.1-terra"];
  const uncachedInput = Math.max(0, inputTokens - cachedInputTokens);
  const usd =
    (uncachedInput * rate.inputPer1M +
      cachedInputTokens * rate.cachedInputPer1M +
      outputTokens * rate.outputPer1M) /
    1_000_000;
  const rub = usd * USD_TO_RUB_RATE;
  return {
    usd: Number(usd.toFixed(6)),
    rub: Number(rub.toFixed(4)),
  };
}
