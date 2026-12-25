import { test } from "node:test";
import assert from "node:assert/strict";
import { resolveLlmConfig, resolveEmbedderConfig } from "./llm-config.js";
import {
  TRUSTEDROUTER_API_BASE,
  TRUSTEDROUTER_DEFAULT_MODEL,
  TRUSTEDROUTER_DOCS_URL,
  TRUSTEDROUTER_ENV_KEY,
  TRUSTEDROUTER_KEYS_URL,
} from "./trustedrouter.js";
import { OpenAICompatProvider, TrustedRouterProvider } from "./llm.js";
import { activeProviderId, providerEntry } from "./provider-registry.js";

// A placeholder key. Real keys never appear in tests.
const FAKE_KEY = "test-key-0000";

test("TrustedRouter is a named provider with its own endpoint and default model", () => {
  const c = resolveLlmConfig({ BRAIN0_LLM_PROVIDER: "trustedrouter" });
  assert.equal(c.provider, "trustedrouter");
  assert.equal(c.endpoint, TRUSTEDROUTER_API_BASE);
  assert.equal(c.endpoint, "https://api.trustedrouter.com/v1");
  assert.equal(c.model, TRUSTEDROUTER_DEFAULT_MODEL);
  assert.equal(c.model, "deepseek/deepseek-v4-flash");
  assert.equal(c.remote, true);
});

test("TrustedRouter reads TRUSTEDROUTER_API_KEY and never auto-selects itself", () => {
  const pinned = resolveLlmConfig({
    BRAIN0_LLM_PROVIDER: "trustedrouter",
    TRUSTEDROUTER_API_KEY: FAKE_KEY,
  });
  assert.equal(pinned.apiKey, FAKE_KEY);
  assert.equal(activeProviderId({ BRAIN0_LLM_PROVIDER: "TrustedRouter" }), "trustedrouter");
  // A key alone must not silently reroute prompts away from the local default.
  assert.equal(resolveLlmConfig({ TRUSTEDROUTER_API_KEY: FAKE_KEY }).provider, "ollama");
  assert.equal(resolveEmbedderConfig({ TRUSTEDROUTER_API_KEY: FAKE_KEY }).provider, "local");
});

test("model and endpoint overrides apply to TrustedRouter", () => {
  const c = resolveLlmConfig({
    BRAIN0_LLM_PROVIDER: "trustedrouter",
    BRAIN0_LLM_MODEL: "anthropic/claude-sonnet-5.6",
    BRAIN0_LLM_ENDPOINT: "https://relay.internal.example/v1",
  });
  assert.equal(c.model, "anthropic/claude-sonnet-5.6");
  assert.equal(c.endpoint, "https://relay.internal.example/v1");
});

test("the provider registry lists TrustedRouter as its own entry", () => {
  const entry = providerEntry("trustedrouter");
  assert.ok(entry, "trustedrouter must be registered");
  assert.equal(entry?.name, "TrustedRouter");
  assert.equal(entry?.endpoint, "https://api.trustedrouter.com/v1");
  assert.equal(entry?.defaultModel, "deepseek/deepseek-v4-flash");
  assert.equal(entry?.remote, true);
  assert.equal(entry?.catalog, false);
  assert.equal(entry?.docsUrl, TRUSTEDROUTER_DOCS_URL);
  assert.equal(entry?.keysUrl, TRUSTEDROUTER_KEYS_URL);
  assert.equal(entry?.envKey, TRUSTEDROUTER_ENV_KEY);
});

test("X-Title names brain0 on TrustedRouter requests only", async () => {
  const seen: Array<{ url: string; headers: Headers; body: { model?: string } }> = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = (async (input: unknown, init?: RequestInit) => {
    seen.push({
      url: String(input),
      headers: new Headers(init?.headers),
      body: JSON.parse(String(init?.body)) as { model?: string },
    });
    return new Response(JSON.stringify({ choices: [{ message: { content: "ok" } }] }));
  }) as typeof fetch;
  try {
    const messages = [{ role: "user" as const, content: "hi" }];
    const model = TRUSTEDROUTER_DEFAULT_MODEL;
    const direct = new TrustedRouterProvider(FAKE_KEY, model, TRUSTEDROUTER_API_BASE);
    assert.equal(await direct.complete(messages), "ok");
    await new TrustedRouterProvider(FAKE_KEY, model, "https://relay.internal.example/v1").complete(messages);
    await new OpenAICompatProvider(FAKE_KEY).complete(messages);
    assert.equal(direct.descriptor.name, "trustedrouter");
    assert.equal(direct.descriptor.remote, true);
  } finally {
    globalThis.fetch = realFetch;
  }
  assert.equal(seen[0]?.url, "https://api.trustedrouter.com/v1/chat/completions");
  assert.equal(seen[0]?.headers.get("authorization"), `Bearer ${FAKE_KEY}`);
  assert.equal(seen[0]?.body.model, "deepseek/deepseek-v4-flash");
  assert.deepEqual(
    seen.map((r) => r.headers.get("x-title")),
    ["brain0", null, null],
  );
});
