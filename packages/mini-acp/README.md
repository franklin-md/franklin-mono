# Mini-ACP Design
*Mini-ACP is sometimes aliased to Mu and may change name because of its divergence from ACP (in addition to its simplification)*

## Overview and Philosophy
> Mini-ACP defines a protocol for communication between a Minimal Agent Loop and Application.

This is a bi-directional protocol where both parties engage at different times as both Client and Server to each other. The protocol does not mandate a codec for messages, but JSON-RPC 2.0 is suggested. It requires a transport protocol like websocket or stdio pipes.

The package root exports the functional Mini-ACP surface: client/agent types,
protocol data types, stop-code helpers, stream collection helpers, usage
defaults, and the default Pi agent factory. `getModelContextWindow(config)`
queries that factory's existing resolver metadata without credentials, including
Franklin-local model overrides; unresolved configs return `undefined`. This is
a local metadata query, not a protocol method. Context and usage tracking helpers
live under `@franklin/mini-acp/session`; protocol logging lives under
`@franklin/mini-acp/debug`. JSON-RPC transport binding helpers live under
`@franklin/mini-acp/rpc` so data-protocol plumbing does not become part of the
default protocol API. Scripted test helpers live under
`@franklin/mini-acp/mock`.

`@franklin/mini-acp/models` exposes the built-in Pi backend's `resolveModel`.
It resolves Pi's bundled catalog with Franklin fallbacks, without network or
authentication. The UI uses it for curated picker metadata; it is not a
provider-discovery protocol. Codex resolution has a separate reviewed ID
allowlist, so an upstream catalog addition does not automatically enable it. Metadata and reasoning mappings come
from Pi; local definitions cover only IDs missing from the pinned catalog.
Catalog context sizes are estimates and may differ from effective endpoint,
account or deployment limits.

At a glance:
- **Agents have state but there is no session persistence on the agent's side**:
  - Throughout the protocol, the agent's `Context` changes as it keeps track of:
    - **Explicit Changes through `setContext`**, as would be expected from applications that implement sessions through `fork` and `resume` semantics over model-visible messages, and from applications wishing to change the current `LLMConfig`
    - **Implicit Changes during `prompt` and `continue`**, in which the context grows with the prompted user message, assistant messages, and tool invocations. Continuation never adds a user message.
  - **The Context is empty at the start of the protocol**
- **Externalized Tool Execution**
  - All tool requests must be sent to the application to handle.

## Motivation
Below, we explain the reasons why Mini-ACP was developed, including mention of previous work that inspired its creation.

- [ ] Just as LLMs have converged towards a single interaction flow (the OpenAI completions standard), agents may also benefit from converging towards a single interaction flow. The core loop — prompt, stream, tool call, resume — is shared by virtually every agent framework. Mini-ACP codifies this loop as a wire protocol rather than a library abstraction.

### Protocolization
- Cross-boundary communication (remote, local, in-process, in separate process, etc.)
- Agnostic of agent implementation (although less of a reason because agents are so minimal there aren't many degrees of freedom), but could be useful when some LLMs are run locally (the agent is in charge of the lifecycle of the LLM too)


### Minimal Agent
- [ ] The domains of definition (the SDK for implementing apps that talk with agents looks like an ACP-compliant agent, but the entire state and behaviour is within the developer's control and can be programmatically queried and mutated)
  - [ ] Why session persistence is not an agent responsibility: Because the agent receives its full context via `setContext`, it is a pure function of `(Context, prompt | continue) → Step Stream`. Any process can restore a session by replaying the context — no agent-side state machine, no lock-in to a particular storage model. The application owns persistence, and the agent is none the wiser.
  - [ ] Why tool execution is better served in application code: The agent holds only tool schemas, never implementations. When it needs a tool, it calls back to the application via reverse RPC (`toolExecute`). This means: the application controls what the agent can do; tools have access to platform resources (filesystem, network, UI) that an isolated agent process cannot; new tools can be added without restarting or redeploying the agent; and different sessions can wire different tool implementations to the same agent.
    - [ ] Developments in common coding agent workflows should not require a change to the protocol. For example, file editing, todo tracking, agent spawning, and filesystem search are all implemented as application-side extensions that register tools and observe the stream — none required new protocol methods or message types.
    - [ ] Makes no assumption on capabilities of agent environment (the application advertises its own capabilities), unlike the contract of `clientCapabilities` in ACP:
      - [ ] https://agentclientprotocol.com/protocol/file-system
      - [ ] https://agentclientprotocol.com/protocol/terminals
      - [ ] https://agentclientprotocol.com/protocol/slash-commands
      - [ ] https://agentclientprotocol.com/protocol/agent-plan
  - [ ] That Context Management and Tool Control are all that is needed to extend an agent. The full extension surface reduces to: intercepting/mutating context before it reaches the agent (`setContext`, `prompt`), registering tools that execute locally and whose schemas are injected into context, and observing the stream as side effects. There is no other extension point.
- Problem Agnostic
- [ ] Secure by design (the application is in charge of the security model)


## Protocol at a Glance

### State Machine

```
[Uninitialized] -- initialize() --> [Initialized] -- setContext() --> [Ready]
                                                                       |
                                                                 prompt(user)
                                                                       v
[Ready] <---------------- turnEnd ------------------------------- [Executing]
                                                                       |
                                                                    stepEnd
                                                                       v
                                                                   [Paused]
                                                                       |
                                                                   continue()
                                                                       |
                                                                       +--> [Executing]
```

- `prompt(userMessage)` starts a logical user turn and executes exactly one
  model response (reasoning/text plus tool calls) and its entire tool batch.
- `continue()` executes one further iteration using the existing context,
  without synthesizing or appending a user message. A response using tool
  results belongs to this following iteration.
- Each executed drive has exactly one terminal: `stepEnd` when more execution
  is needed, or `turnEnd` when finished, failed or cancelled. There is no
  `stepEnd` followed by `turnEnd` in the same drive. Classification uses the
  response and completed batch; it never requires another provider request.
- Both terminals guarantee **idle**: all execution, tool work and adapter state
  have settled before the event is published. A client receiving a terminal
  can immediately call `setContext`, or `continue` when paused, without waiting
  for stream closure. Pi's `agent_end` alone is not this guarantee.
- The barrier is the idle period after `stepEnd` and before the next client
  `continue`. Clients may apply ordinary `setContext` patches there. There is
  no reverse acknowledgement or context-preparation callback.
- At most one `prompt` or `continue` stream executes at a time; overlapping
  drives are rejected as busy. At a paused boundary, a new `prompt` is rejected:
  finish with `continue`, or cancel and drain the cancelled turn with `continue`
  before starting another prompt.
- `continue` after `turnEnd` (or before any prompt) is an empty stream, with no
  provider request or new message. `setContext` does not reopen a finished turn.

### Phase 1: Initialization

Once a transport has been established between the two parties, the client sends `initialize`.

```
Client ──── initialize({}) ────► Agent
Client ◄──────── {} ────────── Agent
```

The agent MUST respond with an empty result. After initialization, the agent's context is empty.

Currently, `InitializeParams` and `InitializeResult` are both empty objects. Future versions of the protocol MAY use this exchange for version negotiation and capability advertisement between the two parties.


### Phase 2: Context Setup

Before the first prompt (and whenever the application needs to change the agent's context), the client sends `setContext` with a partial `Context`.

```
Client ──── setContext(contextPatch) ────► Agent
Client ◄──────────────── {} ───────────── Agent
```

The `Context` type represents the full state needed to drive an agent turn:

```
Context {
  systemPrompt: string
  messages:     Message[]
  tools:        ToolDefinition[]
  config:       LLMConfig
}
```

`Context` is always fully present on the agent. Immediately after `initialize`,
`systemPrompt` is an empty string, `messages` and `tools` are empty, and
`config` is an empty object; `setContext` fills them in. Partial updates are
expressed at the `setContext` boundary via `ContextPatch` (below), not by
making top-level fields optional on `Context` itself.

**`systemPrompt`** — the system-level instruction.

**`messages`** — the ordered, model-visible message head for the next turn.
Applications may derive this list from a larger application-owned session
history, including compacted segments or other checkpoint records, but Mini-ACP
only receives the current message list it should send to the model.

**`ToolDefinition`** — a tool the agent may invoke:
```
ToolDefinition {
  name:        string      // Unique tool identifier
  description: string      // Human-readable purpose
  inputSchema: JsonObject  // JSON Schema object for arguments
}
```

**`LLMConfig`** — model configuration. Individual fields are optional so that
`setContext` can fill them in incrementally; a drive will fail at execution time
if required fields (provider, model, apiKey) are still unset.
```
LLMConfig {
  model?:     string         // Model identifier
  provider?:  string         // Provider identifier
  reasoning?: ThinkingLevel  // off | low | medium | high | xhigh | max
  apiKey?:    string         // Provider API key (resolved by auth layer)
}
```

The supported thinking levels are `THINKING_LEVELS`: `off`, `low`, `medium`,
`high`, `xhigh` and `max`. The built-in Pi adapter uses Pi's per-model reasoning
mappings and clamps unsupported levels. `xhigh` and `max` remain distinct when
the model supports both.
See [Pi's thinking-level schema](https://github.com/earendil-works/pi/blob/v1.6.0/packages/ai/src/providers/model-schema.ts).

`setContext` accepts a `ContextPatch` and applies it to the agent's current `Context`.
Top-level fields omitted from the patch are left unchanged. When a top-level
field is present, update behavior depends on that field:

- `systemPrompt` replaces the current system prompt when present.
- `messages` replaces the current message list wholesale when present. There
  are no append/splice semantics at this boundary.
- `tools` replaces the current tool list wholesale.
- `config` merges by property. Each subfield replaces the current value only
  when present in the patch; omitted subfields are preserved.

For example, sending `{ systemPrompt: '...' }` updates only the system prompt
and preserves the current `messages`. Sending `{ messages: [...] }` replaces
only the message list. Similarly, `{ config: { reasoning: 'high' } }` updates
only `reasoning` and preserves the current `model`, `provider`, and `apiKey`.

#### `setContext` During Execution

All context fields can be changed while idle, including the paused boundary.
While executing, the built-in Pi adapter accepts tools-only patches. They
replace the adapter's tool list for the **next explicit drive**, without
changing the executing batch. Patches containing `systemPrompt`, `messages` or
`config` are rejected while executing, even if they also contain `tools`.

### Phase 3: Prompt and Continue

A logical turn begins with `prompt(UserMessage)`. Each drive returns a stream
for one response and tool batch:

```
Client -- prompt(UserMessage) --> Agent
Client <-- turnStart, chunk*, update*, stepEnd | turnEnd -- Agent

// Only if stepEnd was received:
Client -- setContext(patch) --> Agent  // optional, ordinary idle synchronization
Client -- continue() ------> Agent
Client <-- chunk*, update*, stepEnd | turnEnd -- Agent
```

`turnStart` occurs once, at the start of `prompt`. Continuation streams do not
emit it. Every nonempty drive ends with one terminal and then closes; no events
or tool executions from that drive can follow its terminal. Empty no-op
continuations have no terminal because they execute no step.

Each call returns a separate step stream. To record the whole logical turn,
consume `prompt()` and every subsequent `continue()` stream, together with the
reverse-RPC tool calls and results. The `prompt()` stream alone ends at its
first terminal. Franklin's core controller combines these streams internally,
so its `runtime.prompt()` consumers still receive one logical turn.

#### Why Mini-ACP keeps one stream per step

A caller that collects one response can finish reading as soon as the response
and its tool batch settle, even if the logical turn stays paused indefinitely.
For example, the [compaction summarizer](../agent/src/modules/core/compaction/summarizers/chunked/summarize-chunk.ts)
collects one response and treats an unexpected `stepEnd` as a failed summary.

We considered keeping the original `prompt()` stream open and making
`continue(): Promise<void>` acknowledge a request to resume. That would let
the controller read one stream throughout the turn. Cancelling at a pause
would deliver `turnEnd(Cancelled)` to the original reader. Today the caller
must consume one more `continue()` stream to receive that final event.

Revisit this choice if an audit shows most direct Mini-ACP callers need a
whole-turn stream. Before switching, verify that single-response callers can
finish on an unexpected pause and that disconnecting a client releases a paused
turn while the [RPC server](../lib/src/transport/jsonrpc/binding/runtime/server/runtime.ts)
is waiting for the next event.

#### Messages

Three message roles exist, each constrained to specific content types:

| Role       | text | thinking | image | toolCall |
| ---------- | ---- | -------- | ----- | -------- |
| user       | ✓    |          | ✓     |          |
| assistant  | ✓    | ✓        | ✓     | ✓        |
| toolResult | ✓    |          | ✓     |          |

Content block types:
- **`TextContent`** — `{ type: "text", text: string }`
- **`ThinkingContent`** — `{ type: "thinking", text: string }` — model reasoning, typically hidden from the user
- **`ImageContent`** — `{ type: "image", data: string, mimeType: string }`
- **`ToolCallContent`** — `{ type: "toolCall", id: string, name: string, arguments: JsonObject }`

#### Stream Events

Prompt and continuation streams emit `StreamEvent` values. There are five event types:

**`TurnStart`** — signals the turn has begun. This is always the first event emitted after a `prompt`:
```
TurnStart {
  type: "turnStart"
}
```

**`Chunk`** — a streaming delta, emitted as tokens arrive from the LLM:
```
Chunk {
  type:      "chunk"
  messageId: string        // Groups chunks belonging to the same message
  role:      MessageRole   // The role of the message being streamed
  content:   Content       // A single content delta (text or thinking)
}
```

**`Update`** — a complete assistant message, emitted when a logical message is finished. This is the authoritative form — it represents the full message that the preceding chunks were building towards. The `messageId` ties the update to its chunks: if chunks were emitted for this `messageId`, the message content MUST be the concatenation of those chunk deltas (grouped by content type). Streamed updates carry assistant text/thinking/image content only; tool calls and tool results do not appear as stream events.
```
Update {
  type:      "update"
  messageId: string        // Must match the messageId of any preceding chunks
  message:   Message       // The complete assistant message
}
```

**`StepEnd`** — the response and its tool batch have settled; another iteration
is needed. The client decides when to continue:
```
StepEnd {
  type:       "stepEnd"
  stepUsage: Usage       // This drive only
}
```

**`TurnEnd`** — signals the turn is complete:
```
TurnEnd {
  type:         "turnEnd"
  stopCode:     StopCode      // Integer code indicating why the turn ended
  stopMessage?: string        // Optional human-readable detail
  stepUsage:    Usage         // This drive only, including the final step
  usage:        Usage         // Cumulative usage for the logical turn
}
```

`stepUsage` is the delta for this drive, on either terminal. `turnEnd.usage`
is the sum of all steps since `prompt`, including the final step. To accumulate
session usage at each idle boundary, add only `stepUsage`; alternatively, add
only the final `turnEnd.usage` once. Never add both. Tracking helpers accumulate
the required `stepUsage` on either terminal, without a cumulative-usage fallback.

Both terminals MUST include `stepUsage`, and `turnEnd` MUST also include `usage`.
Pre-provider failures and paused cancellation report zero step usage, retaining
any previous steps in cumulative usage. A new prompt resets turn usage;
replacing context messages does not reset usage.

**`Usage`** — token counts and cost for a completed turn. The two buckets
share numeric component field names; cost has an optional best available total:
```
Usage {
  tokens: {
    input:      number   // Prompt/input tokens
    output:     number   // Completion/output tokens
    cacheRead:  number   // Prompt-cache hit tokens (0 if provider has no cache)
    cacheWrite: number   // Prompt-cache write tokens (0 if provider has no cache)
    total:      number   // Sum of all four
  }
  cost: {
    input:      number   // USD cost for input tokens
    output:     number   // USD cost for output tokens
    cacheRead:  number   // USD cost for cache reads
    cacheWrite: number   // USD cost for cache writes
    total?:     number   // Best available total in USD
  }
}
```

The Pi adapter sums usage across all provider calls in a prompt's tool loop.
`cost.total` uses provider-reported billing when available, otherwise a catalog
estimate. We intentionally don't distinguish these sources in the protocol or
footer, including for historical totals. The component costs remain catalog
estimates and may not sum to the total. Empty accumulators start at zero;
an unknown contribution makes the aggregate total unknown.

Token counts are raw integers. `cost.*` values are in USD and are supplied
by the provider adapter; unknown catalog prices are 0. An absent total means
the cost is unavailable.

A typical stream for a simple text response:
```
TurnStart { "turnStart" }
Chunk { "chunk", messageId: "m1", role: "assistant", content: { type: "text", text: "Hello" } }
Chunk { "chunk", messageId: "m1", role: "assistant", content: { type: "text", text: " world" } }
Update { "update", messageId: "m1", message: { role: "assistant", content: [{ type: "text", text: "Hello world" }] } }
TurnEnd { "turnEnd", stopCode: 1000, stepUsage: responseUsage, usage: responseUsage }
```

Here `responseUsage` contains 12 input tokens, 2 output tokens, no cache usage,
and a total cost of USD 0.000066. With only one step, step and turn usage match.

The `Update` message text `"Hello world"` is exactly the concatenation of the two chunk deltas `"Hello"` + `" world"`. Every chunk's `messageId` (`"m1"`) matches the update's `messageId`, and no chunks for `"m1"` appear after the update.

#### Tool Execution

When the LLM decides to invoke a tool, the agent initiates a reverse RPC call to the client:

```
Agent ──── toolExecute({ call: ToolCall }) ────► Client
Agent ◄──── ToolResult ────────────────────────── Client
```

Where:
```
ToolCall {
  type:      "toolCall"
  id:        string      // Correlation ID for matching result to call
  name:      string      // The tool name (from ToolDefinition)
  arguments: JsonObject  // Arguments matching the tool's inputSchema
}

ToolResult {
  toolCallId: string                             // Must match the ToolCall.id
  content:    Array<TextContent | ImageContent>   // The tool's output
  isError?:   boolean                            // Whether the tool execution failed
}
```

A response may request multiple tools. The whole associated batch settles
before `stepEnd`; the adapter does not request a model response using those
results until `continue`. Tool calls/results flow through reverse RPC rather
than the drive's stream.

##### Tool Error Semantics

An in-band `isError: true` result lets the following iteration inspect the
failure. The built-in Pi loop also converts thrown tool-handler exceptions to
error tool results. Tool failures do not themselves require another provider
request to classify the step: a normally completed tool batch pauses with
`stepEnd`, then the client may continue. Clients SHOULD return descriptive
in-band errors instead of throwing across the protocol.

#### Turn End

The turn ends when the agent emits a `TurnEnd` event and closes the stream. The `stopCode` is an integer indicating why:

| Code | Name                   | Category  | Meaning                                           |
| ---- | ---------------------- | --------- | ------------------------------------------------- |
| 1000 | `Finished`             | finished  | The agent completed its response normally         |
| 1001 | `Cancelled`            | finished  | The client requested cancellation                 |
| 2000 | `LlmError`             | llm_error | Generic / unclassified LLM error                  |
| 2100 | `ProviderNotSpecified` | llm_error | No provider in LLMConfig                          |
| 2101 | `ProviderNotFound`     | llm_error | Provider string does not match any known provider |
| 2102 | `ModelNotSpecified`    | llm_error | No model in LLMConfig                             |
| 2103 | `ModelNotFound`        | llm_error | Model not available for the given provider        |
| 2104 | `AuthKeyNotSpecified`  | llm_error | No auth key in LLMConfig                          |
| 2105 | `AuthKeyInvalid`       | llm_error | Auth key present but rejected by provider         |
| 2200 | `ProviderError`        | llm_error | Provider runtime error (rate limit, ban, etc.)    |
| 2300 | `MaxTokens`            | llm_error | The LLM's token limit was reached                 |

Codes are grouped by range: 1xxx = `finished` (the turn completed), 2xxx = `llm_error` (the turn could not complete). Sub-ranges (21xx, 22xx, 23xx) group related error types. The category is derived from the code, never stored separately.

After each terminal, the agent's context includes all messages produced so far (the user message, assistant messages, tool calls and tool results). A client may keep a turn paused indefinitely; it must drive or cancel/drain the turn to obtain `turnEnd`.

#### Cancellation

`cancel()` is a notification and may be sent while executing or paused. While
executing, it requests abort; the active stream emits a single
`turnEnd(Cancelled)` after the provider and any in-flight tools settle. The
reverse tool protocol does not carry an abort signal, so cancellation waits
for already-running application tools. Cancellation never manufactures a clean
step boundary or starts follow-up inference.

At the paused boundary, `cancel` marks the logical turn cancelled. The already
closed step stream stays closed. The next `continue` emits only
`turnEnd(Cancelled)`, with zero step usage and cumulative turn usage, without a
provider request. The client must drain that continuation before a new prompt.
After completion, cancellation is a no-op, and further continuations are empty.

The paused cancellation sequence is:

```text
prompt(user) → … → stepEnd       // This step stream ends
cancel()                        // Mark the paused turn cancelled
continue() → turnEnd(Cancelled)  // No provider request or new user message
continue() → (empty)
```

Receiving `stepEnd` does not complete the logical turn. After cancellation at
that boundary, the client MUST consume the next `continue()` stream to receive
the cancelled `turnEnd`; `cancel()` does not emit another terminal on the
previous step's stream.

The Pi adapter uses the pinned 1.6.0 public `runAgentLoop` /
`runAgentLoopContinue` exports and `finishTurn: () => ({ action: 'end' })`. The adapter
awaits runner settlement before publishing either terminal; it does not forward
Pi's earlier `agent_end`. See the [Pi public loop source](https://github.com/earendil-works/pi/blob/v1.6.0/packages/agent/src/agent-loop.ts).

#### Shutdown

There is no explicit shutdown phase in the protocol. Session teardown is
delegated to the underlying transport. Closing it releases transport resources;
already-running application tools still follow their application's lifecycle.

## Scripted Mocks

`createMockMiniACP` preserves a descriptor across explicit drives. A nonempty
`toolCalls([...])` batch pauses with `stepEnd`; subsequent descriptor actions
run only on `continue`. `derive` receives the current context, including idle
patches, and the original prompt. `toolCalls(calls, { stepUsage })` supplies the
batch's usage delta; `turnEnd({ usage })` supplies the final step delta, which
the mock exposes as `stepUsage` and includes in cumulative `turnEnd.usage`.
An internal Pi-compatible streaming test fixture supplies recorded requests and
fixed responses for adapter tests; it never falls through to a real provider.

Mocks reject active drives, support paused cancellation and return empty streams
on continuation after completion. Recordings count executed `continues`.
When cancelled while streaming text or thinking, the mock emits an authoritative
`update` for the chunks already delivered before its cancelled `turnEnd`, and
skips subsequent descriptor actions.

## Spec Table

Each row is a testable assertion over a protocol transcript. IDs are semantic so new points can be added without reordering.

### Initialization

| ID                    | Description                                 | Level |
| --------------------- | ------------------------------------------- | ----- |
| `init-send-exists`    | `initialize` send must exist                | MUST  |
| `init-receive-exists` | Agent must respond to `initialize`          | MUST  |
| `init-is-first`       | `initialize` must be the first message sent | MUST  |
| `init-exactly-once`   | `initialize` must be sent exactly once      | MUST  |

### Context Setup

| ID                               | Description                                                                                                                              | Level |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ----- |
| `context-before-first-prompt`        | `setContext` must precede the first `prompt`                                                                                             | MUST  |
| `context-receive-exists`             | Agent must respond to each `setContext`                                                                                                  | MUST  |
| `context-after-init`                 | `setContext` must not be sent before `initialize` completes                                                                              | MUST  |
| `context-prompt-fields-top-level`    | `setContext` prompt fields are top-level `systemPrompt` and `messages` fields; nested `history` is not part of the protocol           | MUST  |
| `context-tools-replaces-wholesale`   | When `tools` is present in a patch, it replaces the current tool list wholesale (including when set to `[]`, which clears all tools)     | MUST  |
| `context-config-merges-by-property`  | When `config` is present in a patch, each subfield replaces only when set; omitted subfields are preserved                               | MUST  |
| `context-during-turn-documented`     | Implementations that accept `setContext` during execution must document field-level effect timing                                      | MUST  |

### Turn Lifecycle

| ID                            | Description                                                        | Level |
| ----------------------------- | ------------------------------------------------------------------ | ----- |
| `turn-starts-with-turn-start` | The first stream event after every `prompt` must be a `turnStart`  | MUST  |
| `turn-ends-with-turn-end`     | Every turn driven to completion must end with `turnEnd`          | MUST  |
| `no-overlapping-prompts`      | `prompt` and `continue` must not overlap an executing drive                   | MUST  |
| `prompt-after-init`           | `prompt` must not be sent before `initialize` completes            | MUST  |
| `turn-end-is-terminal`        | No stream or tool events after either terminal within a drive | MUST  |

### Stream Events

| ID                              | Description                                                                          | Level |
| ------------------------------- | ------------------------------------------------------------------------------------ | ----- |
| `one-terminal-per-step`       | Every executed drive has exactly one `stepEnd` or `turnEnd`                         | MUST  |
| `continue-after-step-end`      | Continuation runs after `stepEnd`; after `turnEnd` it is empty                       | MUST  |
| `terminal-usage-present`       | Both terminals report `stepUsage`; `turnEnd` also reports cumulative `usage`       | MUST  |
| `one-turn-end-per-turn`         | Every turn has exactly one `turnEnd`                                                 | MUST  |
| `stop-code-valid`               | `turnEnd.stopCode` must be a valid `StopCode` enum value                             | MUST  |
| `chunk-has-message-id`          | Every `chunk` has a `messageId` and `role`                                           | MUST  |
| `update-has-message-id`         | Every `update` has a non-empty `messageId`                                           | MUST  |
| `update-has-message`            | Every `update` contains a complete `message`                                         | MUST  |
| `chunk-has-matching-update`     | Every chunk `messageId` must have a corresponding `update` with the same `messageId` | MUST  |
| `chunks-precede-update`         | All `chunk`s for a `messageId` precede the corresponding `update`                    | MUST  |
| `update-message-matches-chunks` | If chunks exist for a `messageId`, the update message content is their concatenation | MUST  |

### Tool Execution

| ID                            | Description                                                                | Level |
| ----------------------------- | -------------------------------------------------------------------------- | ----- |
| `tool-result-follows-execute` | Every `toolExecute` receive is followed by a `toolResult` send             | MUST  |
| `tool-batch-before-terminal` | Every started tool has returned before either terminal                    | MUST  |
| `tool-result-id-matches`      | `toolResult.toolCallId` must match the preceding `toolExecute`'s `call.id` | MUST  |
| `tool-execute-during-turn`    | `toolExecute` only occurs during an active turn                            | MUST  |
| `tool-name-in-context`        | Invoked tool name must exist in a prior `setContext` tools array           | MUST  |

### Message Content

| ID                          | Description                                                                  | Level |
| --------------------------- | ---------------------------------------------------------------------------- | ----- |
| `user-content-types`        | User messages may only contain `text` and `image` content blocks             | MUST  |
| `assistant-content-types`   | Assistant stream updates may only contain `text`, `thinking`, `image` blocks | MUST  |
| `tool-result-content-types` | `toolResult` messages may only contain `text` and `image` content blocks     | MUST  |

### Cancellation

| ID                          | Description                                                           | Level  |
| --------------------------- | --------------------------------------------------------------------- | ------ |
| `cancel-during-active-turn` | `cancel` may be sent during execution or at a paused boundary                      | MUST   |
| `cancel-stop-code`          | After `cancel`, the turn should end with `stopCode: Cancelled (1001)` | SHOULD |


## Support for other Standards
The ecosystem has slowly converged on a series of standards for agent subsystems, such as MCP. This section discusses **how such capabilities may be reimplemented on top of this protocol**.

### Session Management

Because the agent is stateless — it receives its full context on every interaction — session management is an application-level concern built entirely on top of `setContext`.

#### Persistence
An application persists a session by snapshotting the current `Context` (plus any application-side state such as extension stores). Restoring a session is simply: `initialize` → `setContext(savedContext)` → ready for the next `prompt`. No special protocol support is needed.

- https://agentclientprotocol.com/rfds/session-delete
- https://agentclientprotocol.com/rfds/session-resume
- https://agentclientprotocol.com/rfds/session-list

#### Forking
Forking a session is creating a new agent connection and calling `setContext` with a copy of the parent's context (potentially with modifications). The agent has no concept of lineage — it just receives a context.

- https://agentclientprotocol.com/rfds/session-fork


### MCP
- [ ] How MCP tool servers can be bridged: the application connects to MCP servers, translates their tool schemas into `ToolDefinition[]` for `setContext`, and routes `toolExecute` calls back through the MCP client.

### Skills
- [x] How application-defined skills (compound actions, slash commands) can be implemented as tools or as prompt-layer middleware without protocol changes.
  - Model-invoked skills need no protocol change: the application lists skills in the system prompt and exposes a `skill` tool through ordinary `setContext` tool definitions and `toolExecute`. See the skills section of the [`@franklin/agent` README](../agent/README.md#skills).
- [ ] User-invoked skills (slash commands) as prompt-layer middleware.

### AGENTS.md
- [ ] How agent metadata and discovery could be layered on top of initialization or as an out-of-band mechanism.

### Mutliple Agents

### Shared Context

## Potential Problems and Todos
- [ ] Is it expensive to send the full message head on fork?
- [x] Execution-time `setContext` timing and explicit idle boundaries are documented for Pi
- [x] Error semantics spelled out (StopCode integer enum with categories; see Tool Error Semantics)
- [ ] Spell out authentication model, but feels like apikey can really be enough
- [ ] 
