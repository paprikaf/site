# Ahmed Felfel — published portfolio record

Last reviewed: 2026-12-18

This file contains the claims used by the public portfolio. It deliberately
excludes private meeting notes, internal metrics, customer information, and
unpublished implementation details.

## Positioning

Ahmed is a Senior Product Engineer in Montréal building AI systems and 0→1 products, currently at Builder.io.

## Role progression

Ahmed owned 0→1 external and internal software across three roles at Builder.io.

- GTM Engineer — Applied AI & Internal Systems (Oct 2025–Now)
- Partnerships Engineer — MCP & Ecosystem Engineering (Dec 2024–Oct 2025)
- Customer Engineer — Product Enablement & Builder Academy (Apr 2023–Dec 2024)

Earlier roles

- Appnovation, Full-Stack Developer, 2021–2023
- Jesta I.S., Web Developer, 2019–2021

## Work and ownership

[Inspect all 11 projects](https://paprikaf.com/work)

### Builder Academy

Ahmed built the self-serve course platform from scratch with React, TypeScript,
Convex, and Builder.io as the CMS. He reports that self-serve lessons and
focused checkpoints roughly cut live onboarding calls in half. A HubSpot CRM
dashboard tracks onboarding progress and flags learners exploring new product
courses so Customer Success can follow up on potential cross-sells.
Enablement and content teammates contributed later. A broader team maintains it.

Public source: https://academy.builder.io

### Builder CMS MCP Server

Ahmed built and launched the first production version in TypeScript and Node.js
over Streamable HTTP with OAuth 2.0 and dynamic client registration. AI clients
could inspect Builder Space schemas and create or update CMS entries through
the Builder API.

Builder’s core team now owns and expands the server. Today’s documentation also
covers asset search, registered custom components, design tokens, templates,
duplication, A/B variations, targeting, scheduling, and reusable Symbols.

Public source: https://www.builder.io/c/docs/mcp-builder-server

### Internal AI GTM Platform

Ahmed built Builder.io’s internal platform for sales and marketing. The team
uses it to research accounts, plan territories, and follow up with leads.

- Reps can generate territories from prompts, customer profiles, or templates.
  Teams use this during quarterly planning and when new reps join.
- The platform combines HubSpot data and product usage with research from
  Exa, Parallel AI, Clay, Similarweb, and Apollo.
- A target account’s first login triggers a contact lookup. Reps can review
  active users and start an email sequence from the dashboard.
- Reps weren’t using the standalone web app. Ahmed moved inbound triage to
  Slack and HubSpot, keeping the CRM as the single source of truth.
- He ran the agent in test mode for several weeks per vertical. Slack feedback
  controls let him compare the agent’s decisions with reps’ manual decisions.
  He adjusted qualification rules and replies before enabling automated
  HubSpot follow-up sequences.
- Ahmed built a self-serve dashboard so RevOps can update product messaging and
  rep calendar links independently of orchestration code and data adapters.
- Ahmed uses TypeScript and chooses models by task, latency, and test results.

Ahmed reports this work himself. He makes no claims about revenue, lead
volume, or time saved.

Public source: https://paprikaf.com/work?project=operational-ai

### Agent Native — Contributor

Merged open-source contributions to Builder’s Agent Native framework covering
organization role UI and member search, OAuth URL detection, approval UI,
meeting capture and history, and Nomad documentation. Ahmed is a contributor,
not the creator or maintainer.

Related: Nomad is built on Builder’s Agent Native (see Nomad below).

Public contribution records:

- https://github.com/BuilderIO/agent-native/pull/4506
- https://github.com/BuilderIO/agent-native/pull/4409
- https://github.com/BuilderIO/agent-native/pull/2887
- https://github.com/BuilderIO/agent-native/pull/2823
- https://github.com/BuilderIO/agent-native/pull/2647
- https://github.com/BuilderIO/agent-native/pull/59

### Portfolio MCP server and role fit

Ahmed built a stateless TypeScript MCP server for searching his published work.
The role comparison checks quoted requirements against the job description and
claim IDs against the approved record. The HTTPS importer supports the
Greenhouse API and checks addresses at each redirect. It unwraps IPv4
addresses embedded in RFC 6052 DNS64/NAT64 IPv6 results and blocks the
RFC 8215 local-use prefix. DNS validation precedes the connection.

Public sources:

- https://github.com/paprikaf/site/blob/main/docs/MCP_SERVER.md
- https://github.com/paprikaf/site/blob/main/ROLE_FIT_SYSTEM.md
- https://github.com/paprikaf/site/blob/main/server/role-fit/url-guard.ts

### 3P Packaging Platform

Ahmed built a bilingual bottle and cap configurator with TanStack Start, React,
TypeScript, and Three.js on Cloudflare Workers. Build-time Zod spec checks
verify bottle and cap dimensions. Content-hashed hydration scripts allow a
strict Content Security Policy (CSP). Ahmed built a separate Convex app for
factory maintenance and production.

Public site: https://3p-packaging.tn

### Numedia E-commerce & Infrastructure

In a separate engagement, Ahmed migrated Numedia’s Next.js 16 and Payload CMS 3 storefront and
PostgreSQL database to Ubuntu Linux with Docker. He closed Docker’s UFW bypass
using a systemd-managed `DOCKER-USER` Cloudflare-only allowlist, configured
Cloudflare Full (strict) origin TLS, put admin access behind SSH port-forwarding
with a forced-command deploy key, and automated encrypted backups.

Public site: https://www.numedia.tn/
Public source: https://paprikaf.com/work?project=numedia

### Nomad

Ahmed is building a travel log on Agent Native. A pure calendar engine
estimates visa and tax days, including Schengen 90/180 and 183-day thresholds.
The map and agent share one ledger. Drizzle uses per-owner `stayOwnerLocks`
to serialize concurrent edits. Signed, read-only requests let Agent Native Mail
find travel records without giving Nomad Gmail credentials. The owner confirms
each import. Estimates are informational only. Consult a qualified professional
for legal or tax advice.

Public sources:

- https://github.com/paprikaf/nomad
- https://www.agent-native.com/apps/community/nomad/

### Crate — Building

Ahmed started Crate, a record library for DJs who sync Discogs collections,
play tracks through YouTube, and share or embed playlists. He is the main
contributor. Another contributor has also committed to the repository.

- A custom `ConvexCredentials` provider binds the Discogs OAuth 1.0a request
  token to a browser nonce. A shared five-state import card estimates time
  remaining from the current pace.
- On first play, the server caches Discogs video or YouTube matches across
  listeners, avoiding repeat API calls. Ahmed sampled MusicBrainz, found low
  coverage, and reused Discogs video durations.
- Crate shipped a stateless MCP server at https://cr8.audio/api/mcp. A
  Cloudflare Worker forwards Streamable HTTP JSON-RPC 2.0 requests to a
  Convex HTTP action. Eight annotated read/write tools and the `curate_set`
  prompt operate within each owner’s collection.
- Crate stores per-user personal access tokens as SHA-256 hashes with `read`
  and `write` scopes. Requests have a 64 KB body cap and a limit of 120 per
  minute per token. Excess requests return 429 with `Retry-After`.
- Ahmed curated “Paprika Selects” from his record collection through the
  MCP server. The homepage plays the live embed.

Public sources:

- https://cr8.audio
- https://github.com/Cr8-audio/app
- https://github.com/Cr8-audio/app/pull/181
- https://cr8.audio/embed/Y07X7dzMOobz

### @cr8.audio/discogs-sdk — Creator and maintainer

Ahmed maintains the zero-dependency v3 TypeScript client for the Discogs API.
It supports OAuth 1.0a, search, collections, and identity. Node-only callbacks
sit outside the Cloudflare Workers-compatible root. The SDK includes rate-limit
helpers, CI bundle checks, and npm provenance publishing.

Public sources:

- https://www.npmjs.com/package/@cr8.audio/discogs-sdk
- https://github.com/Cr8-audio/discogs-sdk

### Galite — Now building (alpha)

Ahmed is building a Mac app that automatically imports selected notes and AI
sessions into a private work profile. Owners control cleanup and sharing through
OAuth-scoped MCP. Galite captures owner turns verbatim, blocks invented numbers,
drops pasted third-party text, and turns conflicts into questions for the owner.
A pure function flags junk facts without changing the record. Only an explicit
Remove action deletes a flagged fact.

Public site: https://galite.ai/

## Engineering practices

- **Product scope** — Test focused first versions against real user tasks and
  cut features that obscure the core path.
- **System architecture** — Define service boundaries, data flows, and failure
  modes around latency, cost, and security constraints.
- **Frontend systems** — Build accessible React interfaces and shared design
  system components that stay legible as workflows grow.
- **Backend & auth** — Model relational and reactive schemas with ownership
  rules, input bounds, and explicit authorization boundaries.
- **AI & MCP engineering** — Route models by task and latency, constrain outputs
  with schemas, require human review, and use MCP for structured tool access.
- **Operations & delivery** — Automate builds, contract tests, encrypted backups,
  and recovery procedures so releases stay reversible and failures diagnosable.

Public source: https://paprikaf.com/resume

## Background

- Education: Bachelor’s in Computer Science · Collège LaSalle, Montréal (2016–2019)
- Languages: fluent English, French, and Arabic; conversational Spanish
- Current location: Montréal, Canada

Ahmed provided these details.

Public source: https://paprikaf.com/resume

## Contact

- Email: ahmed@galite.ai
- Book a call: https://calendar.agent-native.com/book/ahmed-2/chat-with-ahmed
- Résumé: https://paprikaf.com/resume
- GitHub: https://github.com/paprikaf
- LinkedIn: https://www.linkedin.com/in/ahmed-felfel-080895/
