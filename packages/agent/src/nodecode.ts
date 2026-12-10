/**
 * Nodecode - named provider constants.
 *
 * Nodecode provides an OpenAI-compatible inference endpoint (`https://api.nodecode.ai/v1`)
 * for Cyber v1 (`nodecode-cyber-v1`) operated by Foresight Labs with memory-only zero data
 * retention. The wire format is OpenAI Chat Completions, so the server uses the shared
 * {@link OpenAICompatProvider}; this module keeps the provider identity in one place for the
 * config layer, the registry, and the docs.
 */

/** Stable provider id used in `BRAIN0_LLM_PROVIDER` and in the provider registry. */
export const NODECODE_PROVIDER_ID = "nodecode";

/** Display name surfaced in the GUI provider list and the docs. */
export const NODECODE_DISPLAY_NAME = "Nodecode";

/** OpenAI-compatible inference base URL. */
export const NODECODE_API_BASE = "https://api.nodecode.ai/v1";

/** Provider docs for Cyber v1. */
export const NODECODE_DOCS_URL = "https://nodecode.ai/docs/cyber";

/** Environment variable that holds the user's API key (`sk-nc-...`). */
export const NODECODE_ENV_KEY = "NODECODE_API_KEY";

/** Default model id served by the Nodecode endpoint. */
export const NODECODE_DEFAULT_MODEL = "nodecode-cyber-v1";
