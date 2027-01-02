/**
 * AI API (aiapi.network) — named provider constants.
 *
 * AI API is a hosted, OpenAI-compatible API (`https://api.aiapi.network/v1`) that serves models
 * from several labs with one key. The wire format is OpenAI Chat Completions, so the server uses
 * the shared {@link OpenAICompatProvider}; this module keeps the provider identity in one place for
 * the config layer, the registry and the docs.
 */

/** Stable provider id used in `BRAIN0_LLM_PROVIDER` and in the provider registry. */
export const AIAPI_NETWORK_PROVIDER_ID = "aiapi-network";

/** Display name surfaced in the GUI provider list and the docs. */
export const AIAPI_NETWORK_DISPLAY_NAME = "AI API (aiapi.network)";

/** OpenAI-compatible inference base URL. */
export const AIAPI_NETWORK_API_BASE = "https://api.aiapi.network/v1";

/** Provider docs. */
export const AIAPI_NETWORK_DOCS_URL = "https://docs.aiapi.network/quickstart";

/** Where a user creates a key. */
export const AIAPI_NETWORK_KEYS_URL = "https://aiapi.network/keys";

/** Environment variable that holds the user's key. */
export const AIAPI_NETWORK_ENV_KEY = "AIAPI_NETWORK_API_KEY";

/**
 * Extra request fields. These models think by default and the thinking counts against `max_tokens`,
 * which can cut the findings JSON, so it is turned off for them. Other models may refuse `none`.
 */
export function aiapiNetworkRequestOptions(model: string): Record<string, unknown> {
  const thinkingOff = ["deepseek-v4.1-flash", "glm-5.3-flash", "gpt-6.1-terra"];
  return thinkingOff.includes(model) ? { reasoning_effort: "none" } : {};
}

/** Default model. */
export const AIAPI_NETWORK_DEFAULT_MODEL = "deepseek-v4.1-flash";
