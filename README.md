# paprikaf.com

Personal portfolio, public evidence corpus, role-comparison pipeline, and stateless MCP server for **Ahmed Felfel** (Montréal, Canada).

- **Live site:** [paprikaf.com](https://paprikaf.com)
- **Public evidence:** [paprikaf.com/evidence.md](https://paprikaf.com/evidence.md) · [paprikaf.com/llms.txt](https://paprikaf.com/llms.txt)
- **MCP endpoint:** `https://paprikaf.com/api/mcp` ([documentation](docs/MCP_SERVER.md))

---

## Architecture

A Vite + React 19 + TanStack Router SPA backed by Vercel Functions (`api/`), serving both visitors and AI clients from one checked-in public claim bundle (`content/approved-claims.json`).

### 1. Stateless Streamable HTTP MCP Server (`server/mcp/`)

- Implements Streamable HTTP JSON-RPC (`2024-11-05`, `2025-03-26`, `2025-06-18`) with no Next.js dependency.
- Exposes read-only tools (`get_profile`, `search_work`, `get_project`, `compare_role`, plus OpenAI `search`/`fetch` compatibility), prompts (`overview`, `check_fit`), and `paprikaf://evidence/claims`.
- Enforces browser `Origin` allowlisting (while permitting origin-less CLI/desktop MCP clients), incremental streaming body caps (`MAX_REQUEST_BODY_BYTES`), protocol-aware batch rejection (`2025-06-18`), and an independent per-IP rate limiter for `compare_role`.

```bash
claude mcp add -s user -t http paprikaf https://paprikaf.com/api/mcp
```

Full client setup (Claude, ChatGPT, Codex, Cursor, VS Code, Gemini CLI): [docs/MCP_SERVER.md](docs/MCP_SERVER.md).

### 2. Evidence-Backed Role Comparison (`server/role-fit/`)

- Accepts pasted text, uploaded documents (parsed client-side), or public job-board URLs (with a native Greenhouse Boards API adapter).
- **Deterministic server hydration (`hydration.ts`):** The model pairs each verbatim excerpt with a priority, relationship and approved claim IDs. Server code verifies every excerpt and ID fail-closed and composes the visible brief and links.
- **Browser comparison** opens a prepared sample without spending quota. If a live comparison is unavailable, it matches posting terms to published capabilities and labels the results as related work or open questions.
- **SSRF risk mitigation (`url-guard.ts`, `url-source.ts`):** Enforces HTTPS-only, rejects embedded credentials and internal hostnames, classifies IPv4 and canonical/hex IPv6 literals (including IPv4-mapped, NAT64, 6to4, Teredo, CGNAT, loopback, and metadata ranges), re-validates every redirect hop manually, cancels unused response bodies, and enforces an overall fetch deadline and 2 MB cap. _(Note: DNS resolution precedes `fetch`, so connection-time IP pinning remains a documented limitation.)_

Full system design: [ROLE_FIT_SYSTEM.md](ROLE_FIT_SYSTEM.md).

---

## Development

Requires **Node.js 20+** and **pnpm 9+**.

```bash
pnpm install --frozen-lockfile
pnpm dev          # local Vite SPA (http://localhost:5173)
pnpm test         # Vitest unit & contract test suite
pnpm lint         # ESLint + Prettier checks
pnpm build        # tsc -b && vite build
```

Optional live semantic evals (makes 3 paid OpenAI calls):

```bash
RUN_ROLE_FIT_EVALS=1 pnpm test -- tests/role-fit/live-semantic-evals.test.ts
```

## Documentation

- [docs/MCP_SERVER.md](docs/MCP_SERVER.md) — MCP transport, tools, client setup, and safety boundaries
- [ROLE_FIT_SYSTEM.md](ROLE_FIT_SYSTEM.md) — Role-comparison pipeline, hydration contract, and abuse controls
- [PORTFOLIO_CONTENT.md](PORTFOLIO_CONTENT.md) — Public editorial and ownership rules
- [docs/UX_CRAFT_LIBRARY.md](docs/UX_CRAFT_LIBRARY.md) — Design and interaction craft references
