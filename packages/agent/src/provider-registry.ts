/**
 * Named provider registry.
 *
 * The GUI shows one row per provider this build can speak to. OrcaRouter Cyber Inference is a
 * first-class entry with its own id, display name, endpoint and default model — it is not a
 * "custom base URL" affordance for some other provider.
 */

import { resolveLlmConfig, type LlmProviderName } from "./llm-config.js";
import {
  ORCAROUTER_API_BASE,
  ORCAROUTER_CYBER_MODELS_URL,
  ORCAROUTER_CYBER_URL,
  ORCAROUTER_DEFAULT_MODEL,
  ORCAROUTER_DISPLAY_NAME,
  ORCAROUTER_ENV_KEY,
  ORCAROUTER_FALLBACK_MODEL,
  ORCAROUTER_KEYS_URL,
  ORCAROUTER_PROVIDER_ID,
} from "./orcarouter.js";
import {
  CHEAPERINFERENCE_API_BASE,
  CHEAPERINFERENCE_DEFAULT_MODEL,
  CHEAPERINFERENCE_DISPLAY_NAME,
  CHEAPERINFERENCE_DOCS_URL,
  CHEAPERINFERENCE_ENV_KEY,
  CHEAPERINFERENCE_PROVIDER_ID,
} from "./cheaperinference.js";
import {
  NODECODE_API_BASE,
  NODECODE_DEFAULT_MODEL,
  NODECODE_DISPLAY_NAME,
  NODECODE_DOCS_URL,
  NODECODE_ENV_KEY,
  NODECODE_PROVIDER_ID,
} from "./nodecode.js";
import {
  TRUSTEDROUTER_API_BASE,
  TRUSTEDROUTER_DEFAULT_MODEL,
  TRUSTEDROUTER_DISPLAY_NAME,
  TRUSTEDROUTER_DOCS_URL,
  TRUSTEDROUTER_ENV_KEY,
  TRUSTEDROUTER_KEYS_URL,
  TRUSTEDROUTER_PROVIDER_ID,
} from "./trustedrouter.js";
import {
  AIAPI_NETWORK_API_BASE,
  AIAPI_NETWORK_DEFAULT_MODEL,
  AIAPI_NETWORK_DISPLAY_NAME,
  AIAPI_NETWORK_DOCS_URL,
  AIAPI_NETWORK_ENV_KEY,
  AIAPI_NETWORK_KEYS_URL,
  AIAPI_NETWORK_PROVIDER_ID,
} from "./aiapi-network.js";

export interface ProviderEntry {
  id: LlmProviderName;
  name: string;
  endpoint: string;
  defaultModel: string;
  remote: boolean;
  /** Whether a model catalog is available for this provider (drives the dropdown). */
  catalog: boolean;
  /** Short, truthful description shown in the provider panel. */
  description?: string;
  docsUrl?: string;
  modelsUrl?: string;
  keysUrl?: string;
  envKey?: string;
}

const ORCAROUTER_CYBER_MODELS_LABEL =
  "recommended tier for verified workspaces: OrcaCyber Ultra / OrcaCyber Zero";

/** Providers surfaced in the dashboard's provider panel, in display order. */
export const PROVIDER_REGISTRY: readonly ProviderEntry[] = [
  {
    id: "ollama",
    name: "Ollama (local)",
    endpoint: "http://localhost:11434/v1",
    defaultModel: "qwen3:4b",
    remote: false,
    catalog: false,
    description: "Local runtime used by default; zero egress.",
  },
  {
    id: "anthropic",
    name: "Anthropic",
    endpoint: "https://api.anthropic.com/v1",
    defaultModel: "claude-sonnet-4-6",
    remote: true,
    catalog: false,
    envKey: "ANTHROPIC_API_KEY",
  },
  {
    id: "openai",
    name: "OpenAI",
    endpoint: "https://api.openai.com/v1",
    defaultModel: "gpt-4o-mini",
    remote: true,
    catalog: false,
    envKey: "OPENAI_API_KEY",
  },
  {
    id: ORCAROUTER_PROVIDER_ID,
    name: ORCAROUTER_DISPLAY_NAME,
    endpoint: ORCAROUTER_API_BASE,
    defaultModel: ORCAROUTER_DEFAULT_MODEL,
    remote: true,
    catalog: true,
    description:
      "Named reasoning provider for security teams running authorized, scoped work: red teams get " +
      "the OrcaCyber models, blue teams keep the same endpoint's gateway controls. Default " +
      `orcarouter/auto; ${ORCAROUTER_CYBER_MODELS_LABEL}; general fallback ${ORCAROUTER_FALLBACK_MODEL}.`,
    docsUrl: ORCAROUTER_CYBER_URL,
    modelsUrl: ORCAROUTER_CYBER_MODELS_URL,
    keysUrl: ORCAROUTER_KEYS_URL,
    envKey: ORCAROUTER_ENV_KEY,
  },
  {
    id: CHEAPERINFERENCE_PROVIDER_ID,
    name: CHEAPERINFERENCE_DISPLAY_NAME,
    endpoint: CHEAPERINFERENCE_API_BASE,
    defaultModel: CHEAPERINFERENCE_DEFAULT_MODEL,
    remote: true,
    catalog: false,
    description:
      "OpenAI-compatible gateway; one key for models from several labs. Opt-in via " +
      "BRAIN0_LLM_PROVIDER=cheaperinference.",
    docsUrl: CHEAPERINFERENCE_DOCS_URL,
    envKey: CHEAPERINFERENCE_ENV_KEY,
  },
  {
    id: NODECODE_PROVIDER_ID,
    name: NODECODE_DISPLAY_NAME,
    endpoint: NODECODE_API_BASE,
    defaultModel: NODECODE_DEFAULT_MODEL,
    remote: true,
    catalog: false,
    description:
      "OpenAI-compatible endpoint for Cyber v1 with memory-only zero data retention. Opt-in via " +
      "BRAIN0_LLM_PROVIDER=nodecode.",
    docsUrl: NODECODE_DOCS_URL,
    envKey: NODECODE_ENV_KEY,
  },
  {
    id: TRUSTEDROUTER_PROVIDER_ID,
    name: TRUSTEDROUTER_DISPLAY_NAME,
    endpoint: TRUSTEDROUTER_API_BASE,
    defaultModel: TRUSTEDROUTER_DEFAULT_MODEL,
    remote: true,
    catalog: false,
    description:
      "OpenAI-compatible router; one key for models from many labs. Opt-in via " +
      "BRAIN0_LLM_PROVIDER=trustedrouter.",
    docsUrl: TRUSTEDROUTER_DOCS_URL,
    keysUrl: TRUSTEDROUTER_KEYS_URL,
    envKey: TRUSTEDROUTER_ENV_KEY,
  },
  {
    id: AIAPI_NETWORK_PROVIDER_ID,
    name: AIAPI_NETWORK_DISPLAY_NAME,
    endpoint: AIAPI_NETWORK_API_BASE,
    defaultModel: AIAPI_NETWORK_DEFAULT_MODEL,
    remote: true,
    catalog: false,
    description:
      "Hosted OpenAI-compatible API; one key for models from several labs. Opt-in via " +
      "BRAIN0_LLM_PROVIDER=aiapi-network.",
    docsUrl: AIAPI_NETWORK_DOCS_URL,
    keysUrl: AIAPI_NETWORK_KEYS_URL,
    envKey: AIAPI_NETWORK_ENV_KEY,
  },
  {
    id: "echo",
    name: "Echo (tests only)",
    endpoint: "",
    defaultModel: "",
    remote: false,
    catalog: false,
    description: "Deterministic offline provider, only via BRAIN0_LLM_PROVIDER=echo.",
  },
];

/** The provider the next request would use, given the current environment. */
export function activeProviderId(env: Record<string, string | undefined>): LlmProviderName {
  return resolveLlmConfig(env).provider;
}

/** Look up one registry entry. */
export function providerEntry(id: string): ProviderEntry | undefined {
  return PROVIDER_REGISTRY.find((p) => p.id === id);
}
