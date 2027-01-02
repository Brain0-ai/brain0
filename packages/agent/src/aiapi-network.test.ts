import { test } from "node:test";
import assert from "node:assert/strict";
import { resolveLlmConfig, resolveEmbedderConfig } from "./llm-config.js";
import {
  AIAPI_NETWORK_API_BASE,
  AIAPI_NETWORK_DEFAULT_MODEL,
  AIAPI_NETWORK_DOCS_URL,
  AIAPI_NETWORK_ENV_KEY,
  AIAPI_NETWORK_KEYS_URL,
  aiapiNetworkRequestOptions,
} from "./aiapi-network.js";
import { OpenAICompatProvider } from "./llm.js";
import { activeProviderId, providerEntry } from "./provider-registry.js";

// A placeholder key. Real keys never appear in tests.
const FAKE_KEY = "test-key-0000";

test("AI API is a named provider with its own endpoint and default model", () => {
  const c = resolveLlmConfig({ BRAIN0_LLM_PROVIDER: "aiapi-network" });
  assert.equal(c.provider, "aiapi-network");
  assert.equal(c.endpoint, AIAPI_NETWORK_API_BASE);
  assert.equal(c.endpoint, "https://api.aiapi.network/v1");
  assert.equal(c.model, AIAPI_NETWORK_DEFAULT_MODEL);
  assert.equal(c.model, "deepseek-v4.1-flash");
  assert.equal(c.remote, true);
});

test("AI API reads AIAPI_NETWORK_API_KEY and never auto-selects itself", () => {
  const pinned = resolveLlmConfig({
    BRAIN0_LLM_PROVIDER: "aiapi-network",
    AIAPI_NETWORK_API_KEY: FAKE_KEY,
  });
  assert.equal(pinned.apiKey, FAKE_KEY);
  assert.equal(activeProviderId({ BRAIN0_LLM_PROVIDER: "AIAPI-Network" }), "aiapi-network");
  // A key alone must not silently reroute prompts away from the local default.
  assert.equal(resolveLlmConfig({ AIAPI_NETWORK_API_KEY: FAKE_KEY }).provider, "ollama");
  assert.equal(resolveEmbedderConfig({ AIAPI_NETWORK_API_KEY: FAKE_KEY }).provider, "local");
});

test("model and endpoint overrides apply to AI API", () => {
  const c = resolveLlmConfig({
    BRAIN0_LLM_PROVIDER: "aiapi-network",
    BRAIN0_LLM_MODEL: "glm-5.3-flash",
    BRAIN0_LLM_ENDPOINT: "https://relay.internal.example/v1",
  });
  assert.equal(c.model, "glm-5.3-flash");
  assert.equal(c.endpoint, "https://relay.internal.example/v1");
});

test("the provider registry lists AI API as its own entry", () => {
  const entry = providerEntry("aiapi-network");
  assert.ok(entry, "aiapi-network must be registered");
  assert.equal(entry?.name, "AI API (aiapi.network)");
  assert.equal(entry?.endpoint, "https://api.aiapi.network/v1");
  assert.equal(entry?.defaultModel, "deepseek-v4.1-flash");
  assert.equal(entry?.remote, true);
  assert.equal(entry?.catalog, false);
  assert.equal(entry?.docsUrl, AIAPI_NETWORK_DOCS_URL);
  assert.equal(entry?.keysUrl, AIAPI_NETWORK_KEYS_URL);
  assert.equal(entry?.envKey, AIAPI_NETWORK_ENV_KEY);
});

test("requests turn thinking off for the documented AI API models only", async (t) => {
  const bodies: Array<Record<string, unknown>> = [];
  t.mock.method(globalThis, "fetch", async (_url: string, init: RequestInit) => {
    bodies.push(JSON.parse(String(init.body)) as Record<string, unknown>);
    return new Response(JSON.stringify({ choices: [{ message: { content: "{}" } }] }));
  });
  for (const model of ["deepseek-v4.1-flash", "glm-5.3-flash", "gpt-6.1-terra", "another-model"]) {
    const llm = new OpenAICompatProvider(FAKE_KEY, model, AIAPI_NETWORK_API_BASE, undefined, undefined, aiapiNetworkRequestOptions(model));
    await llm.completeStructured([{ role: "user", content: "hi" }], {});
  }
  await new OpenAICompatProvider(FAKE_KEY, "deepseek-v4.1-flash").complete([{ role: "user", content: "hi" }]);
  assert.deepEqual(bodies.map((b) => b.reasoning_effort), ["none", "none", "none", undefined, undefined]);
  assert.ok(bodies.every((b) => b.max_tokens === 4096));
});
