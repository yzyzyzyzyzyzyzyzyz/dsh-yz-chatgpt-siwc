## Sign in with ChatGPT

This plugin adds a **siwc-dsh-core** model provider (configurable via `provider`) that draws on your own ChatGPT plan through OpenAI's official Sign in with ChatGPT flow and the public Responses API.

1. Open this plugin's card and choose **Sign in with ChatGPT**.
2. Approve the app and **ChatGPT plan** access in the browser.
3. Return here: the card shows *Connected*, displays your cached model catalog and local cache hit rate, and the model picker lists ChatGPT models.

**Multiple workspaces (local build).** Add and authorize each workspace separately. In chat, select a model by its account badge to pin a workspace. Only **Default** entries follow the shared default. Start a new chat to avoid resending history and attachments across workspaces. No automatic failover or pooling.

You can configure `serviceTier` (`default` omits `service_tier`; `priority` requests Fast tier when disclosed by the model and may consume plan usage faster), `contextBudget` (clamped to each model's catalog context window), `includeHiddenModels`, and per-model `modelOverrides` directly on the card.

Your sign-in stays on this computer (an owner-only file in the Harness home). Tokens are sent only to `api.openai.com`. Requests count toward your ChatGPT plan limits; review or disconnect the app any time in ChatGPT settings.

If sign-in stops, the card shows the step it stopped at. `dsh-chatgpt-siwc doctor` and `dsh-chatgpt-siwc discover` print token-free diagnostics (and when DSH's `tools` service is mounted, the `siwc_discover` tool exposes the same token-free status and model catalog).

**Recovery.** If reconnecting fails, confirm **Remove from device** on the old record, then add it again. If none remain, sign in. This does not revoke OpenAI access or delete the remote workspace. Removing the selection never switches accounts automatically.

**Network proxy.** `proxyMode` defaults to `system`: the current Windows user's enabled manual proxy, or `HTTPS_PROXY` / `HTTP_PROXY` elsewhere. No proxy means a direct connection. PAC scripts are not supported. Choose `direct` to bypass proxies, or `http` / `socks5` with `proxyAddress` set to `host:port` only, e.g. `127.0.0.1:7890` (no credentials). Only this DSH plugin is affected, not the system or CLI. **Test connection** sends no credentials to `https://api.openai.com/v1/models`. HTTP `401` also confirms reachability, not available quota.

**Model and reasoning updates.** Each account's catalog refresh discovers eligible new models and valid fixed efforts (`supported_reasoning_levels` → `reasoning.effort`). Select new efforts beside the model in chat. Global defaults still use the built-in list. Updates are not live pushes; failed refreshes retain the last usable cache.

**Older chats.** New request formats or special tools need separate support. SIWC rejected the hosted `clock` tool, so GPT-6.3 Astra's **Persistent** mode is unavailable. If previously selected, switch to a listed fixed effort such as `max`.

**Attachments.** Vision models receive user and tool images. Other files use DSH read-only paths and require local tools to interpret them.

Measured live DSH sessions reach a **96.8–98%** prompt-cache hit rate (98% at 10,353,568 tokens; 96.8% at 17,641,483 tokens, i.e. 17,071,616 cached of 17,641,483), while switching `serviceTier` or `model` mid-session incurs a cold cache on the switched turn. Live Ultra inference has not been tested. Not affiliated with or endorsed by OpenAI or DeepSeek.
