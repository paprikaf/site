# Ahmed Felfel — published portfolio record

Last reviewed: 2026-12-16

This file contains the claims used by the public portfolio. It deliberately
excludes private meeting notes, internal metrics, customer information, and
unpublished implementation details.

## Positioning

Ahmed is a product engineer and the current GTM Engineer at Builder.io. He has
built learning products, developer tooling, and internal AI systems.

## Role progression

- Builder.io, 2023—present
- Role progression: Customer Engineer → Partner Enablement Engineer → GTM
  Engineer
- Ahmed built software in each role.
- Appnovation, Full-Stack Developer, 2021—2023
- Jesta I.S., Web Developer, 2019—2021

## Work and ownership

### Builder Academy — Built from the start

Ahmed built Builder Academy and owned its application engineering from the
start, including learner progress and integrations. Enablement and content
teammates contributed later. A broader team maintains the live product now.

Public source: https://academy.builder.io

### Builder CMS MCP Server — Built and launched initial production implementation

Built the first production implementation. It let AI clients inspect Builder
models and create or update CMS content. A broader team owns the product now.

Public source: https://www.builder.io/c/docs/mcp-builder-server

### AI GTM platform — Built from scratch

Ahmed built Builder.io's internal AI GTM platform from scratch. All sales reps
use it daily; SDRs and marketing also use it to research accounts, find leads,
prioritize work, and act on findings.

- An agent generates sales territories from prompts, configurable ICP criteria,
  or existing templates, enriches companies, and finds contacts matching target
  personas. Teams run it quarterly or when new reps join.
- HubSpot and product analytics help teams refine ICP criteria with multi-model
  agent workflows. Signals include Builder platform engagement and product usage
  patterns.
- Enrichment integrates Exa, Parallel AI, Clay, Similarweb, and Apollo.
- Rep dashboards surface assigned accounts and prioritized signals. A first
  login from a target account triggers contact enrichment; champions, power
  users, and executives inform priority. Reps can initiate email or sequencing
  from a signal with one click.
- An automated inbound triage agent within the platform operates in Slack,
  enriches incoming leads, and triages them for qualification, recycling,
  nurturing, bot filtering, or partnerships. After extensive tuning of its
  triage and wording, it automatically sends emails through HubSpot sequences.
- Ahmed routes agent workflows across multiple LLM models based on task, latency,
  and evaluation results, and uses AI coding assistants daily to build and
  iterate on internal tools.

These are Ahmed's own published account. Adoption is self-reported; no lead
counts, revenue impact, or time savings are claimed. Customer data and private
implementation details remain excluded.

Public source: https://paprikaf.com/resume#resume-work-title

### Agent Native — Contributor

Six merged contributions covering organization role UI and member search, OAuth
URL detection, approval UI, meeting capture and history, and Nomad
documentation. Ahmed is a contributor, not the creator or maintainer.

Related: Nomad is built on Builder’s Agent Native (see Nomad below).

Public contribution records:

- https://github.com/BuilderIO/agent-native/pull/4506
- https://github.com/BuilderIO/agent-native/pull/4409
- https://github.com/BuilderIO/agent-native/pull/2887
- https://github.com/BuilderIO/agent-native/pull/2823
- https://github.com/BuilderIO/agent-native/pull/2647
- https://github.com/BuilderIO/agent-native/pull/59

### paprikaf.com MCP Server & Role-Fit Pipeline — Creator and maintainer

Stateless TypeScript Streamable HTTP MCP server exposing published portfolio
evidence (`get_profile`, `search_work`, `get_project`, `compare_role`, plus
OpenAI `search`/`fetch`) with browser Origin allowlisting and streaming body
caps, paired with an LLM role-comparison pipeline that validates source excerpts
and approved claim IDs on the server and imports HTTPS job postings with
IPv4/IPv6 SSRF mitigation and manual redirect-hop revalidation.

Public sources:

- https://github.com/paprikaf/site/blob/main/docs/MCP_SERVER.md
- https://github.com/paprikaf/site/blob/main/ROLE_FIT_SYSTEM.md
- https://github.com/paprikaf/site/blob/main/server/role-fit/url-guard.ts

### 3P Packaging Platform — Built

Fixed-scope technical advisory work:

- Shipped 3P’s bilingual prerendered TanStack Start site with a Three.js 3D
  bottle and cap configurator on Cloudflare Workers (strict CSP) alongside a
  private Convex-backed internal CMMS/MES factory app.
  Public site: https://3p-packaging.tn

### Hybrid Infrastructure Migration (Private Client) — Built

Separate fixed-scope technical advisory engagement (client identity and host
details remain private):

- Migrated a production Next.js and PostgreSQL platform to an Ubuntu VM behind
  Cloudflare Full (strict) TLS and R2, added persistent `DOCKER-USER` iptables
  filtering, restricted CI SSH deploys, and automated `age`-encrypted off-host
  backups.

### Nomad — Building

I’m building Nomad for people who live across borders — travel history against
visa and tax-day clocks (including Schengen 90/180 and 183-day thresholds), with
an agent on the same record. Built on Agent Native. Not legal or tax advice.

Public sources:

- https://github.com/paprikaf/nomad
- https://www.agent-native.com/apps/community/nomad/

### Crate — Building

Ahmed started Crate and is building it: a record room for DJs. Sign in with
Discogs, then search your collection, play tracks through YouTube, and build
playlists you can share by link or embed on another site. It is moving toward
an MCP server so the same tools work from any AI client; that server is the
direction, not a shipped feature. Another contributor has also committed to the
repository.

Public sources:

- https://cr8.audio
- https://github.com/Cr8-audio/app

### @cr8.audio/discogs-sdk — Creator and maintainer

Published v3 TypeScript client for the Discogs API with OAuth 1.0a, search,
collection, and identity support, separating Node-only OAuth callbacks from the
Cloudflare Workers-compatible package root with rate-limit helpers and CI bundle
checks.

Public sources:

- https://www.npmjs.com/package/@cr8.audio/discogs-sdk
- https://github.com/Cr8-audio/discogs-sdk

### Galite — Now building (alpha)

Desktop alpha (Tauri + Convex) organizing selected work context for authorized
AI clients via OAuth MCP.

Public site: https://galite.ai/

## Published areas of ownership

- Product and UX: turns ambiguous problems into focused products by defining
  the core workflow, cutting scope, and testing the first useful version
- System architecture: sets system boundaries, data flows, and failure modes
  around real constraints, balancing speed, cost, reliability, and room to
  evolve
- Frontend systems: builds polished, accessible interfaces and design systems
  that keep complex workflows clear as products and teams grow
- Backend and cloud systems: designs APIs, data models, and cloud services with
  secure boundaries and clear ownership, balancing reliability, cost, and scale
- AI system design: designs production AI systems around agent orchestration,
  authoritative context, evaluations, human review, and recovery, using MCP
  when it is the right interface
- Delivery and operations: designs the path to production with CI/CD,
  infrastructure as code, observability, and recovery so teams can ship safely
  and diagnose failures quickly
- Education: Bachelor’s in Computer Science, Collège LaSalle, 2016–2019
- Languages: fluent English, French, and Arabic; conversational Spanish
- Current location: Montréal, Canada

These are Ahmed’s own published account, not independent verification.

Public source: https://paprikaf.com/resume
