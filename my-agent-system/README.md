# my-agent-system

A [Glove Foundry](https://github.com/porkytheblack/glove/tree/main/packages/glove-foundry) application with agents for travel, agronomy, finance, and investing: a travel concierge, **VUNA+**, a first-principles **CFO**, **Brief Capital** for entitlement-aware portfolio reporting, and **Brief Equity** for first-principles venture diligence.

It runs before you configure anything — there is a built-in demo model, so you get real runs and a real event trace with no API key.

## First run, step by step

Use Node.js 22.13+ (recommended); the CLI requires Node 22 or newer. Open a
terminal in this project's directory. If the setup wizard already installed
dependencies, you can skip the install command below.

```bash
cp .env.example .env.local     # optional: add OPENROUTER_API_KEY for real answers
npm install
npm run dev
```

Then open **http://127.0.0.1:4141** and press **Start a run**.

Choose **concierge** and send “Find a flight to Nairobi,” **vuna-plus** to inspect
the agronomy workflow, **brief-cfo** to analyze a financial decision, or
**brief-capital** to draft a portfolio report, or **brief-equity** to analyze a
company's metrics and telemetry for venture diligence. Open the resulting run to follow
its model calls, tool calls and result. Without configured credentials, the
built-in model is a deterministic demo; external MCPs still need their own
servers and installation on an agent instance.

To get live model answers, put your own `OPENROUTER_API_KEY` in `.env.local`, then
restart the dev server. Never commit that file. The wizard does not collect keys.
Setting a model key does not connect a real calendar or messenger by itself.

## VUNA+ integrations

VUNA+ is defined in `agents/vuna-plus/agent.ts`. Its Odoo, M-Pesa, and voice MCP
definitions are allowlisted in code; an instance must install each capability
with the MCP server URL. Configure the server-side secrets in `.env.local`, then
create a VUNA+ instance and install these capabilities from the inspector or the
Foundry installations API:

```bash
curl -X PUT http://127.0.0.1:4141/api/installations \
  -H 'content-type: application/json' \
  -d '{"agentId":"<vuna-instance-id>","kind":"application","id":"farmer-chat","config":{}}'
curl -X PUT http://127.0.0.1:4141/api/installations \
  -H 'content-type: application/json' \
  -d '{"agentId":"<vuna-instance-id>","kind":"tool","id":"calculate-plot-dose","config":{}}'
curl -X PUT http://127.0.0.1:4141/api/installations \
  -H 'content-type: application/json' \
  -d '{"agentId":"<vuna-instance-id>","kind":"mcp","id":"odoo-inventory","config":{"serverUrl":"https://<odoo-mcp-host>/mcp"}}'
curl -X PUT http://127.0.0.1:4141/api/installations \
  -H 'content-type: application/json' \
  -d '{"agentId":"<vuna-instance-id>","kind":"mcp","id":"mpesa-payments","config":{"serverUrl":"https://<mpesa-mcp-host>/mcp"}}'
curl -X PUT http://127.0.0.1:4141/api/installations \
  -H 'content-type: application/json' \
  -d '{"agentId":"<vuna-instance-id>","kind":"mcp","id":"voice","config":{"serverUrl":"https://<voice-mcp-host>/mcp"}}'
```

The Odoo MCP server must expose `search_products`, `get_stock`,
`get_product_label`, and `search_efficacy_evidence`. The payment server must
expose `request_mpesa_stk_push` and `check_mpesa_payment`; VUNA+ only requests a
payment after the farmer explicitly confirms the selected product, quantity,
and total. The voice server must expose `transcribe_audio` and
`synthesize_speech`. MCP bearer tokens are read from the runtime environment,
not stored in instance configuration.

Set `TELEGRAM_BOT_TOKEN` for Telegram, or `WHATSAPP_ACCESS_TOKEN` and
`WHATSAPP_PHONE_NUMBER_ID` for WhatsApp outbound messages. The accounts and
routes are registered by `foundry.application.ts`. Inbound provider webhooks
must be hosted separately: verify Telegram's webhook secret or WhatsApp's
signature, normalize text and media, then call the typed client's
`dispatchInbound` with route `vuna-telegram-inbound` or `vuna-whatsapp-inbound`.
For a media report, preserve the media URL and MIME type in the inbound event;
the upstream adapter is responsible for securely fetching provider media and
giving the voice MCP an accessible audio reference. Do not put bot tokens or
provider download URLs containing credentials into the event.

The plot-dose tool multiplies hectares by a rate verified from the exact
product label; it does not choose a rate. Efficacy comparisons, registration,
stock, price, and safety intervals must come from MCP evidence. Keep a licensed
local agronomist in the loop when evidence or diagnosis is uncertain.

## CFO integration

Brief CFO is defined in `agents/brief-cfo/agent.ts`. Its read-only `finance-data` MCP
provides source statements, ledger queries, cash position, budget-versus-actuals,
forecasts, and transaction search. Configure `CFO_FINANCE_MCP_ACCESS_TOKEN` in
`.env.local`, create a Brief CFO instance, then install the MCP with its server URL:

```bash
curl -X PUT http://127.0.0.1:4141/api/installations \
  -H 'content-type: application/json' \
  -d '{"agentId":"<brief-cfo-instance-id>","kind":"mcp","id":"finance-data","config":{"serverUrl":"https://<finance-mcp-host>/mcp"}}'
```

The finance MCP must expose `get_financial_statements`, `query_general_ledger`,
`get_cash_position`, `get_budget_vs_actuals`, `get_forecast`, and
`search_transactions`. The agent does not move funds, alter accounting records,
or submit filings; its conclusions depend on the coverage and quality of the
installed data source.

## Brief Capital integration

Brief Capital is defined in `agents/brief-capital/agent.ts`. Its read-only
`portfolio-reporting` MCP provides fund and company metrics, financials, risks,
valuations, returns, and capital activity. Before reporting, the agent checks
the authenticated user's audience and data entitlements; the MCP server must
enforce authorization for every request. Configure
`BRIEF_CAPITAL_MCP_ACCESS_TOKEN` in `.env.local`, create an agent instance, and
install the MCP:

```bash
curl -X PUT http://127.0.0.1:4141/api/installations \
  -H 'content-type: application/json' \
  -d '{"agentId":"<brief-capital-instance-id>","kind":"mcp","id":"portfolio-reporting","config":{"serverUrl":"https://<portfolio-mcp-host>/mcp"}}'
```

The MCP must expose `get_reporting_entitlements`, `get_portfolio_company_updates`,
`get_company_kpis`, `get_company_financials`, `get_company_risks`,
`get_valuation_summary`, `get_fund_performance`,
`get_realized_unrealized_returns`, and `get_capital_activity`. Use a scoped,
authenticated MCP identity; do not rely on the agent prompt alone for access
control. External investor reports remain drafts until reviewed by a person.

## Brief Equity integration

Brief Equity is defined in `agents/brief-equity/agent.ts`. Its read-only
`company-telemetry` MCP supplies company profile, metric definitions, operating
metrics, revenue, retention, product usage, unit economics, burn, concentration,
and telemetry quality. The agent analyzes evidence in the context of the
company's stage and business model, calls out uncertainty, and surfaces ranked
follow-up questions; it does not make investment decisions. Configure
`BRIEF_EQUITY_TELEMETRY_MCP_ACCESS_TOKEN` in `.env.local`, create an agent
instance, and install the MCP:

```bash
curl -X PUT http://127.0.0.1:4141/api/installations \
  -H 'content-type: application/json' \
  -d '{"agentId":"<brief-equity-instance-id>","kind":"mcp","id":"company-telemetry","config":{"serverUrl":"https://<company-telemetry-mcp-host>/mcp"}}'
```

The MCP must expose `get_company_profile`, `get_metric_catalog`,
`query_company_metrics`, `get_revenue_breakdown`, `get_retention_cohorts`,
`get_product_usage`, `get_unit_economics`, `get_burn_and_runway`,
`get_customer_concentration`, and `get_telemetry_data_quality`. Use an
authenticated MCP identity with server-enforced company-level authorization.
Provide metric definitions, units, time windows, provenance, and data-quality
context; the agent will not treat missing or ambiguous telemetry as fact.

## If something goes wrong

- Check `node --version` if you get an engine or SQLite error.
- Run `npm install` again if installation was interrupted; project files are retained.
- If port 4141 is occupied, run the local `glove foundry dev --port 4142` command and open that address.
- If a run fails, open its event trace; a provider rate limit is different from a typecheck failure.
- In-memory demo state resets across workers/restarts. Read **Going to production** before storing real user work.

---

## The one idea to understand first

Foundry separates two things that most frameworks merge:

| | What it is | Where it lives | Changes when |
| --- | --- | --- | --- |
| **Definition** | Code. What an agent *can* assemble. | `agents/concierge/agent.ts` | You edit a file |
| **Instance** | Data. One persisted identity, with its own context, installed apps, and conversations. | Your data adapter | You call the API or use the inspector |

One definition serves many instances. Two travellers can run the same concierge with different calendars, budgets, and chat accounts — without a branch in your code.

**The filesystem is the registry.** `agents/concierge/agent.ts` *is* the agent `concierge`. There are no string ids to keep in sync, and renaming a file breaks the import at compile time rather than at 3am.

---

## What is in this project

```
agents/concierge/
  agent.ts                              the agent. start here
  composition.ts                        composeAgent(...) — what it is built from
  tools/find-flights.tool.ts            a shared tool
  apps/calendar.app.ts                  an application an instance installs
  transmissions/messaging.transmission.ts   Telegram/WhatsApp-shaped transport
  events/message-received.event.ts      an inbound event
  events/message-sent.event.ts          an outbound event
  predicates/mentions-trip.predicate.ts routing logic, kept out of the agent
  memory/traveller.memory.ts            ambient context across conversations
  schedules/trip-countdown.ts           recurring work
  layers/trip-context.layer.ts          direct access to the native Glove runtime
  subscribers/usage.subscriber.ts       observation without behaviour change
  workbench.ts                          the agent's VFS + JavaScript REPL
  topology.ts                           accounts and routes (runtime data)

foundry.application.ts                  data adapter, accounts, routes
foundry.config.ts                       port, execution policy
lib/demo-model.ts                       keyless model — delete once you have a key
src/client.ts                           a typed client for these agents
.foundry/routes.d.ts                    generated. do not edit
```

### Conventions

Any file matching these names under an agent folder is discovered automatically. Each one default-exports a single definition, and its **filename becomes its id**. Nested folders nest the id: `tools/calendar/today.tool.ts` is `calendar/today`.

| File | Defines | Helper |
| --- | --- | --- |
| `agent.ts` | The agent | `defineAgent` |
| `tools/*.tool.ts` | A tool any agent can mount | `defineSharedTool` |
| `apps/*.app.ts` | An installable capability bundle | `defineApp` |
| `transmissions/*.transmission.ts` | An external transport shape | `defineTransmission` |
| `events/*.event.ts` | A transmission event | `defineTransmissionEvent` |
| `predicates/*.predicate.ts` | An inbound match rule | `defineTransmissionPredicate` |
| `mcp/*.mcp.ts` | An MCP server entry | `defineMcp` |
| `memory/*.memory.ts` | A memory profile | `defineMemory` |
| `layers/*.layer.ts` | Native Glove setup | `defineLayer` |
| `subscribers/*.subscriber.ts` | An observer | `defineSubscriber` |
| `connections/*.connection.ts` | A long-lived inbound worker | `defineConnection` |
| `actions/*.action.ts` | A playbook action | `definePlaybookAction` |

Assembly fields such as tools, memory, and schedules accept **a value or a function**. A resolver receives the current assembly context, including the message and instance, so one definition can adapt its capabilities to the request.

---

## Things you will want to do

### Add a tool

Create `agents/concierge/tools/weather.tool.ts`, default-export `defineSharedTool({...})`, then add it to `composition.ts`. That is the whole loop — the dev server picks it up and regenerates types.

### Add a second agent

Create `agents/<name>/agent.ts`. It is immediately routable, appears in the inspector, and is added to `FoundryRoutes` for the typed client.

### Give an instance a capability

Applications and MCP servers stay inert until an instance installs one. From the inspector, open the instance and install `calendar`; or over the API:

```bash
curl -X PUT http://127.0.0.1:4141/api/installations \
  -H 'content-type: application/json' \
  -d '{"agentId":"<instance-id>","kind":"application","id":"calendar","config":{"calendarId":"primary"}}'
```

### Connect a real chat app

`transmissions/messaging.transmission.ts` has the shape; only `deliver` needs a real call.

```ts
function deliver(input: { threadId: string; text: string }, provider: string) {
  return Effect.tryPromise(async () => {
    const response = await fetch(
      `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ chat_id: input.threadId, text: input.text }),
      },
    );
    const body = await response.json() as { result: { message_id: number } };
    return { externalMessageId: String(body.result.message_id) };
  });
}
```

For inbound, point the provider's webhook at your own HTTP handler and call `dispatchInbound` with the route id. Foundry stores only the safe metadata on the account — the token stays in your environment, behind `accessRef`.

### Schedule work

Use Foundry's scheduling tools for durable future work instead of `setTimeout`.
Schedules are data, not auto-discovered file routes. This example imports an
ordinary `schedules/trip-countdown.ts` module and returns its value from the agent's
lazy `schedules` field. You can also let the agent create schedules at runtime.
Foundry persists the activation so it can wake the instance later; inspect these
under **Automations**.

### Call agents from your own code

```ts
import { createFoundryClient } from "glove-foundry/client";
import type { FoundryRoutes } from "../.foundry/routes.js";

const foundry = createFoundryClient<FoundryRoutes>({ baseUrl: "http://127.0.0.1:4141" });
const agent = await foundry.agent("concierge").create({ workspaceId: "demo" });
const conversation = await foundry.createConversation(agent.id);
const run = await foundry.send(agent.id, conversation.id, "Find me a flight to Nairobi");
console.log((await run.wait()).output);
```

`src/client.ts` is a runnable version of this.

---

## The inspector

`npm run dev` serves a runtime inspector at **http://127.0.0.1:4141**.

| Page | Answers |
| --- | --- |
| Overview | Is the runtime healthy, what is running, what needs attention |
| Agents | Which definitions exist and which instances were provisioned |
| Runs | Every invocation, with status, duration, and source |
| Run detail | The phase spine and the full observable event trace |
| Automations | Schedules, sleeping runs, playbook listeners, inbound workers |
| Integrations | Transmissions, accounts, routes, and bindings |
| Workspaces | Shared entries, inbox, tasks, and non-secret environment values |

Filters live in the URL, so `/runs?status=failed` is a link you can send. Press `⌘K` to search, `j`/`k` to move through a list, `c` to start a run.

---

## Going to production

1. **Persist each store.** `MemoryFoundryDataAdapter` in `foundry.application.ts` is disposable. Use `FileFoundryDataAdapter` for single-host runtime data or a transactional database adapter for multiple hosts. Also replace the agent's `MemoryStore` with a durable conversation store, provide durable native memory adapters (such as `glove-memory/sqlite` on Node 22.13+), and persist the working-environment VFS. Persisting one does not persist the others.
2. **Delete `lib/demo-model.ts`** and the fallback in `agent.ts` once `OPENROUTER_API_KEY` is set.
3. **Own your credentials.** Foundry stores account *references*, never secrets. Keep tokens in your own adapter or secret manager.
4. **Run `npm run start`** rather than `dev` — no file watching, no restart-on-change.
5. **Keep the ESLint preset.** `glove-foundry/eslint` rejects patterns that break file routing, such as a hand-written `id` on a file-routed definition.
6. **Protect the control plane.** A non-loopback bind requires an application-owned `requestAuthorization` adapter. Put TLS and network/rate policy in front of it.

---

## The Glove packages

| Package | What it gives you |
| --- | --- |
| [`glove-foundry`](https://www.npmjs.com/package/glove-foundry) | This framework: routing, runtime, inspector, client |
| [`glove-core`](https://www.npmjs.com/package/glove-core) | The agent runtime, model adapters, stores, tools |
| [`glove-js`](https://www.npmjs.com/package/glove-js) | The JavaScript REPL session used in `workbench.ts` |
| [`glove-python`](https://www.npmjs.com/package/glove-python) | A Python REPL, same shape |
| [`glove-lisp`](https://www.npmjs.com/package/glove-lisp) | A Lisp REPL, same shape |
| [`glove-working-environment`](https://www.npmjs.com/package/glove-working-environment) | The sandboxed VFS behind `defineWorkingEnvironment` |
| [`glove-memory`](https://www.npmjs.com/package/glove-memory) | Memory schemas and adapters |
| [`glove-mcp`](https://www.npmjs.com/package/glove-mcp) | MCP client and server support |
| [`glove-mesh`](https://www.npmjs.com/package/glove-mesh) | Multi-agent messaging |

Add an environment package when you need it — `glove-env-documents`, `glove-env-spreadsheets`, `glove-env-images`, `glove-env-slides`, `glove-env-render`, `glove-env-ocr`, `glove-env-media`, `glove-env-email`, `glove-env-zip`, `glove-env-motion` — and mount it in `workbench.ts`.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Discover agents, generate routes, serve the runtime and inspector |
| `npm run start` | Run without file watching |
| `npm run lint` | Lint, including the Foundry file-routing rules |
| `npm run typecheck` | `tsc --noEmit` |

## Documentation

- [Building with Foundry](https://github.com/porkytheblack/glove/blob/main/packages/glove-foundry/docs/building-with-foundry.md)
- [Architecture](https://github.com/porkytheblack/glove/blob/main/packages/glove-foundry/docs/architecture.md)
- [The inspector](https://github.com/porkytheblack/glove/blob/main/packages/glove-foundry/docs/inspector.md)
