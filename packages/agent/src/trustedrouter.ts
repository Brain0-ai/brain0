/**
 * TrustedRouter — named provider constants.
 *
 * TrustedRouter is an OpenAI-compatible LLM router (`https://api.trustedrouter.com/v1`). One key
 * gives access to models from many labs. The wire format is OpenAI Chat Completions, so the
 * transport is inherited from {@link OpenAICompatProvider} (see `TrustedRouterProvider` in
 * `llm.ts`); this module keeps the provider's identity in one place for the config layer, the
 * registry and the docs.
 */

/** Stable provider id used in `BRAIN0_LLM_PROVIDER` and in the provider registry. */
export const TRUSTEDROUTER_PROVIDER_ID = "trustedrouter";

/** Display name surfaced in the GUI provider list and the docs. */
export const TRUSTEDROUTER_DISPLAY_NAME = "TrustedRouter";

/** OpenAI-compatible inference base URL. `GET /models` below it is public and lists every model. */
export const TRUSTEDROUTER_API_BASE = "https://api.trustedrouter.com/v1";

/** Provider docs. */
export const TRUSTEDROUTER_DOCS_URL = "https://trustedrouter.com/docs?utm_source=brain0";

/** Where a user creates a key. */
export const TRUSTEDROUTER_KEYS_URL =
  "https://trustedrouter.com/console/api-keys?utm_source=brain0";

/** Environment variable that holds the user's key. */
export const TRUSTEDROUTER_ENV_KEY = "TRUSTEDROUTER_API_KEY";

/** Default model. Model ids on this router carry a vendor prefix. */
export const TRUSTEDROUTER_DEFAULT_MODEL = "deepseek/deepseek-v4-flash";

/** App name TrustedRouter reads from the `X-Title` request header. */
export const TRUSTEDROUTER_APP_TITLE = "brain0";
