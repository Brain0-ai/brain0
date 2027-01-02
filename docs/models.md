# brain0 — Local models (summarizer + embedder)

Both models run **locally by default** (Ollama), so ingest has **zero egress**. The powerful LLM is used only
at query time, by reference. Both operate **only on redacted text**.

## Defaults

| Role | Default | Profile (the binding requirement) |
|---|---|---|
| Summarizer (`decision_summary`) | `qwen3:4b` (Q4) via Ollama | instruct, non-multimodal, ~2–8B, code-aware, Apache-2.0/MIT |
| Embedder (semantic search) | `qwen3-embedding:0.6b` via Ollama, dim **1024** | local embedding, multilingual + code-aware, Apache-2.0/MIT |
| Embedder low-end fallback | `nomic-embed-text` (v1.5) | runs anywhere |
| Offline fallback (no Ollama) | deterministic feature-hash embedder (dim 256) + deterministic summaries | zero dependency |

> **Pin the profile, not the tag.** The defaults are concrete tags, but the requirement is the
> *profile*: prefer the latest small version that runs natively in the chosen runtime. Changing
> the tag is a config edit, not a code change.

## Configuration (override)

Defaults live in `ModelConfig` (the config layer), overridable by an optional JSON config file
and by environment variables — no recompile, nothing hardcoded in logic:

| Env var | Meaning |
|---|---|
| `BRAIN0_SUMMARIZER_PROVIDER` | `ollama` (default) or `deterministic` |
| `BRAIN0_SUMMARIZER_MODEL` | e.g. `qwen3:4b`, `qwen3:8b` |
| `BRAIN0_SUMMARIZER_ENDPOINT` | runtime endpoint (default `http://localhost:11434`) |
| `BRAIN0_EMBED_PROVIDER` | `ollama` (default) or `local` |
| `BRAIN0_EMBED_MODEL` | e.g. `qwen3-embedding:0.6b`, `nomic-embed-text` |
| `BRAIN0_EMBED_ENDPOINT` | runtime endpoint |
| `BRAIN0_EMBED_DIM` | output dimension (must match the model / store) |

The endpoint can point at any OpenAI-compatible / llama.cpp / LM Studio runtime.

## Runtime behavior (what actually happens)

- **Embedding endpoint**: brain0 calls Ollama's modern `/api/embed` first and falls back to the
  legacy `/api/embeddings` automatically — newer embedding models only serve the former.
- **Embedder fallback chain**: if the configured model fails, brain0 prints the real reason plus
  the fix (`ollama pull <model>`), then tries `nomic-embed-text` (dim 768) before degrading to
  the offline feature-hash embedder. Switching dimensions on an existing store requires
  `brain0 reembed` (the error message says so).
- **Lazy summarizer probe**: the summarizer model is loaded only at the *first uncached turn* —
  a run fully served by the summary cache never touches the model server.
- **Persistent summary cache**: summaries are content-keyed and cached in
  `~/.cache/brain0/summary-cache.db` (override with `BRAIN0_SUMMARY_CACHE=path`, disable with
  `off`). Full index rebuilds — and even interrupted runs — never re-pay model calls for turns
  already summarized, on any repo.
- **Cost controls**: turns with no declared changes and under 240 chars get a deterministic
  summary (no model call); model input is capped at the first 2000 chars of a turn (prefill
  dominates local-GPU latency; the cache key still hashes the full text).
- **Small GPUs (≈4 GB)**: populate the cache with a lighter model first —
  `BRAIN0_SUMMARIZER_MODEL=qwen3:1.7b` — then switch back; cached summaries stay valid.

## Vector dimension & store

- **Fixed dimension per store.** All vectors in a store share one dimension; mixing is rejected.
- The store persists `embedding_model` + `embedding_dim` in its `meta` table; `put_task_embedding`
  refuses a vector whose length disagrees (mismatch detection).
- **Local ↔ remote coherence:** use the same model/dimension on both backends.

### Matryoshka trade-off

`qwen3-embedding` supports adjustable output dimensions. Reducing the dimension (e.g. 1024 → 512
or 256) shrinks storage and speeds search at some precision cost. Declare the reduced dimension
in `BRAIN0_EMBED_DIM`; it is persisted and enforced per store. Choose based on corpus size and
recall needs.

## Changing models (migration)

- **Summarizer:** non-destructive. Cached summaries (content-hashed) stay valid; recompute is
  optional/selective. Changing `BRAIN0_SUMMARIZER_MODEL` does not invalidate anything.
- **Embedder / dimension:** destructive for vectors. Run the migration:
  ```bash
  BRAIN0_EMBED_MODEL=<new> BRAIN0_EMBED_DIM=<dim> brain0 reembed
  ```
  `reembed` clears the old vectors, records the new `(model, dim)`, and re-embeds the whole
  corpus from the already-redacted payload, then reports a consistency summary. The same
  invalidation pipeline is shared with purge/crypto-shred.

## Remote reasoning provider: OrcaRouter Cyber Inference

The dashboard's smart chat (debug / audit over the index) can run against OrcaRouter Cyber
Inference, a named OpenAI-compatible provider aimed at **security teams doing authorized, scoped
work**: red teams get the OrcaCyber models, blue teams keep gateway controls on the same endpoint,
and generic gateways that refuse or silently downgrade that class of request are not in the path.
See [OrcaRouter](https://www.orcarouter.ai), the
[cyber provider page](https://www.orcarouter.ai/cyber) and the
[cyber model catalog](https://www.orcarouter.ai/models?tier=cyber).

It is opt-in — brain0 stays local by default — and it is not a "custom base URL": the provider has
its own id, key variable, endpoint and model policy.

| Setting | Value |
|---|---|
| Provider id | `orcarouter` |
| Display name | `OrcaRouter Cyber Inference` |
| Inference / catalog base | `https://api.orcarouter.ai/v1` |
| Key variable | `ORCAROUTER_API_KEY` (`sk-orca-…`) |
| Default model | `orcarouter/auto` — automatic routing, works with any key |
| Recommended (verified workspaces) | OrcaCyber Ultra (`orca/orcacyber-ultra-1.0`) and OrcaCyber Zero (`orca/orcacyber-zero-1.5`) |
| General fallback | `orcarouter/fusion` |
| Endpoint override | `BRAIN0_ORCAROUTER_ENDPOINT` |

```bash
BRAIN0_LLM_PROVIDER=orcarouter ORCAROUTER_API_KEY=sk-orca-… npx brain0 up
```

**Model list.** The providers drawer fetches `GET /v1/models` server-side with your key and builds
the model selector from it; the browser only receives metadata. Only chat-capable routes are
offered (`supported_endpoint_types` containing `openai` / `openai-response` / `anthropic` /
`gemini`, excluding image-generation, video, rerank and embedding routes), and a request that
needs image input narrows the list to models that explicitly declare it. If discovery fails, a
small verified fallback catalog is shown and the panel says it is degraded — never a free-text
model field.

**Credentials.** Paste a key into the providers drawer (held by the server for that session only,
masked in the UI, never written to disk or sent to the browser) or export `ORCAROUTER_API_KEY` to
keep it across restarts. brain0 has no browser-login framework, so OrcaRouter's OAuth 2.0 + PKCE
flow is not implemented here; the pasted key is the native path. A `401`/`403` from the gateway is
terminal: the credential is marked as needing reconnection rather than retried, because an
OrcaRouter key is durable and there is no refresh grant.

Redaction is unchanged: the smart chat redacts free text and structural payload before a remote
provider sees it, and the panel continues to report the egress state truthfully.

## Remote reasoning provider: Cheaper Inference

The dashboard's smart chat can also run against [Cheaper Inference](https://cheaperinference.com),
an OpenAI-compatible LLM gateway. One API key gives access to models from several labs. See the
[Cheaper Inference docs](https://cheaperinference.com/docs).

It is opt-in — brain0 stays local by default. The provider has its own id, key variable, endpoint
and default model, and it uses the same OpenAI Chat Completions transport as the `openai` provider.

| Setting | Value |
|---|---|
| Provider id | `cheaperinference` |
| Display name | `Cheaper Inference` |
| Inference base | `https://api.cheaperinference.com/v1` |
| Key variable | `CHEAPER_INFERENCE_API_KEY` |
| Default model | `gpt-5.4-mini` |
| Model override | `BRAIN0_LLM_MODEL` (bare ids, e.g. `claude-sonnet-5`, `deepseek-v4-flash`) |
| Endpoint override | `BRAIN0_LLM_ENDPOINT` |

```bash
BRAIN0_LLM_PROVIDER=cheaperinference CHEAPER_INFERENCE_API_KEY=… npx brain0 up
```

The key is read from the environment only. The providers drawer lists the provider; the key entry
and the live model list in the drawer stay OrcaRouter-specific.

## Remote reasoning provider: Nodecode

The dashboard's smart chat can also run against [Nodecode](https://nodecode.ai/docs/cyber),
an OpenAI-compatible inference endpoint for Cyber v1 operated by Foresight Labs with memory-only
zero data retention. See the [Nodecode Cyber v1 docs](https://nodecode.ai/docs/cyber).

It is opt-in - brain0 stays local by default. The provider has its own id, key variable, endpoint,
and default model, and uses the same OpenAI Chat Completions transport as the `openai` provider.

| Setting | Value |
|---|---|
| Provider id | `nodecode` |
| Display name | `Nodecode` |
| Inference base | `https://api.nodecode.ai/v1` |
| Key variable | `NODECODE_API_KEY` (`sk-nc-...`) |
| Default model | `nodecode-cyber-v1` |
| Model override | `BRAIN0_LLM_MODEL` |
| Endpoint override | `BRAIN0_LLM_ENDPOINT` |

```bash
BRAIN0_LLM_PROVIDER=nodecode NODECODE_API_KEY=sk-nc-... npx brain0 up
```

The key is read from the environment only. The providers drawer lists the provider; the key entry
and the live model list in the drawer stay OrcaRouter-specific.

## Remote reasoning provider: TrustedRouter

The dashboard's smart chat can also run against
[TrustedRouter](https://trustedrouter.com?utm_source=brain0), an OpenAI-compatible LLM router. One
API key gives access to models from many labs. See the
[TrustedRouter docs](https://trustedrouter.com/docs?utm_source=brain0), and create a key in the
[console](https://trustedrouter.com/console/api-keys?utm_source=brain0).

It is opt-in — brain0 stays local by default. The provider has its own id, key variable, endpoint
and default model, and it uses the same OpenAI Chat Completions transport as the `openai` provider.

| Setting | Value |
|---|---|
| Provider id | `trustedrouter` |
| Display name | `TrustedRouter` |
| Inference base | `https://api.trustedrouter.com/v1` |
| Key variable | `TRUSTEDROUTER_API_KEY` |
| Default model | `deepseek/deepseek-v4-flash` |
| Model override | `BRAIN0_LLM_MODEL`: any chat model id from the [public model list](https://api.trustedrouter.com/v1/models), e.g. `anthropic/claude-sonnet-5.6` |
| Endpoint override | `BRAIN0_LLM_ENDPOINT` |

```bash
BRAIN0_LLM_PROVIDER=trustedrouter TRUSTEDROUTER_API_KEY=… npx brain0 up
```

Requests to TrustedRouter carry an `X-Title: brain0` header that names the calling app; it holds no
user or repository data. The key is read from the environment only. The providers drawer lists the
provider; the key entry and the live model list in the drawer stay OrcaRouter-specific.

## Remote reasoning provider: AI API (aiapi.network)

The dashboard's smart chat can also run against [AI API (aiapi.network)](https://aiapi.network), a
hosted OpenAI-compatible API. One API key gives access to models from several labs. See the
[AI API docs](https://docs.aiapi.network/quickstart), and create a key on the
[keys page](https://aiapi.network/keys).

It is opt-in — brain0 stays local by default. The provider has its own id, key variable, endpoint
and default model, and it uses the same OpenAI Chat Completions transport as the `openai` provider.

| Setting | Value |
|---|---|
| Provider id | `aiapi-network` |
| Display name | `AI API (aiapi.network)` |
| Inference base | `https://api.aiapi.network/v1` |
| Key variable | `AIAPI_NETWORK_API_KEY` |
| Default model | `deepseek-v4.1-flash` |
| Model override | `BRAIN0_LLM_MODEL` (bare ids, e.g. `glm-5.3-flash`, `gpt-6.1-terra`) |
| Endpoint override | `BRAIN0_LLM_ENDPOINT` |

```bash
BRAIN0_LLM_PROVIDER=aiapi-network AIAPI_NETWORK_API_KEY=… npx brain0 up
```

The key is read from the environment only. The providers drawer lists the provider; the key entry
and the live model list in the drawer stay OrcaRouter-specific.

## Fail-safe

If the model runtime is unavailable, brain0 never blocks: the summarizer falls back to a
deterministic summary and the embedder falls back to the local feature-hash embedder (with a
warning). Tasks are still ingested and can be re-embedded later.
