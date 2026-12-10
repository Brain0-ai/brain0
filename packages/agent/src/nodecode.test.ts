import { test } from "node:test";
import assert from "node:assert/strict";
import { resolveLlmConfig, resolveEmbedderConfig } from "./llm-config.js";
import {
  NODECODE_API_BASE,
  NODECODE_DEFAULT_MODEL,
  NODECODE_DOCS_URL,
  NODECODE_ENV_KEY,
} from "./nodecode.js";
import { activeProviderId, providerEntry } from "./provider-registry.js";

// A placeholder key. Real keys never appear in tests.
const FAKE_KEY = "sk-nc-test-0000000000000000";

test("Nodecode is a named provider with its own endpoint and default model", () => {
  const c = resolveLlmConfig({ BRAIN0_LLM_PROVIDER: "nodecode" });
  assert.equal(c.provider, "nodecode");
  assert.equal(c.endpoint, NODECODE_API_BASE);
  assert.equal(c.endpoint, "https://api.nodecode.ai/v1");
  assert.equal(c.model, NODECODE_DEFAULT_MODEL);
  assert.equal(c.model, "nodecode-cyber-v1");
  assert.equal(c.remote, true);
});

test("Nodecode reads NODECODE_API_KEY and never auto-selects itself", () => {
  const pinned = resolveLlmConfig({
    BRAIN0_LLM_PROVIDER: "nodecode",
    NODECODE_API_KEY: FAKE_KEY,
  });
  assert.equal(pinned.apiKey, FAKE_KEY);
  assert.equal(activeProviderId({ BRAIN0_LLM_PROVIDER: "Nodecode" }), "nodecode");
  // A key alone must not silently reroute prompts away from the local default.
  assert.equal(resolveLlmConfig({ NODECODE_API_KEY: FAKE_KEY }).provider, "ollama");
  assert.equal(resolveEmbedderConfig({ NODECODE_API_KEY: FAKE_KEY }).provider, "local");
});

test("model and endpoint overrides apply to Nodecode", () => {
  const c = resolveLlmConfig({
    BRAIN0_LLM_PROVIDER: "nodecode",
    BRAIN0_LLM_MODEL: "nodecode-cyber-v1",
    BRAIN0_LLM_ENDPOINT: "https://relay.internal.example/v1",
  });
  assert.equal(c.model, "nodecode-cyber-v1");
  assert.equal(c.endpoint, "https://relay.internal.example/v1");
});

test("the provider registry lists Nodecode as its own entry", () => {
  const entry = providerEntry("nodecode");
  assert.ok(entry, "nodecode must be registered");
  assert.equal(entry?.name, "Nodecode");
  assert.equal(entry?.endpoint, "https://api.nodecode.ai/v1");
  assert.equal(entry?.defaultModel, "nodecode-cyber-v1");
  assert.equal(entry?.remote, true);
  assert.equal(entry?.catalog, false);
  assert.equal(entry?.docsUrl, NODECODE_DOCS_URL);
  assert.equal(entry?.envKey, NODECODE_ENV_KEY);
});
