# Ahmed Felfel — published portfolio record

Last reviewed: 2026-12-16

This file contains the claims used by the public portfolio. It deliberately
excludes private meeting notes, internal metrics, customer information, and
unpublished implementation details.

## Positioning

Ahmed is a product engineer in Montréal and a GTM Engineer at Builder.io.

## Role progression

Ahmed built software in three roles at Builder.io.

- Customer Engineer (Apr 2023–Dec 2024)
- Partnerships Engineer (Dec 2024–Oct 2025)
- GTM Engineer (Oct 2025–Now)

Earlier roles

- Appnovation, Full-Stack Developer, 2021–2023
- Jesta I.S., Web Developer, 2019–2021

## Work and ownership

[Inspect all 11 projects](https://paprikaf.com/work)

### Builder Academy

Ahmed built the self-serve course platform from scratch on React, TypeScript,
and Convex, using Builder.io as the CMS, covering learner progress tracking and
integrations. Moving customers and partners to asynchronous lessons with
checkpoint reviews roughly cut live onboarding calls in half (self-reported)
and freed up Customer Engineering bandwidth. Enablement and content teammates
contributed later. A broader team maintains it.

Public source: https://academy.builder.io

### Builder CMS MCP Server

Ahmed built and launched the first production version using TypeScript, Node.js,
and the Builder API over Streamable HTTP with OAuth 2.0. Documented capabilities
include inspecting model schemas and page hierarchy, searching digital assets,
reading registered custom components, design tokens, and templates, creating or
duplicating content entries and A/B or targeting variations, scheduling updates,
and creating reusable Symbols. A broader Builder.io team owns and continues
expanding the server today.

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
- Reps reviewed the inbound agent’s decisions in Slack. Ahmed used that feedback
  to tune lead triage and wording before automating follow-ups through HubSpot.
- Ahmed uses TypeScript and chooses models by task, latency, and test results.

Ahmed reports this work himself. He makes no claims about revenue, lead
volume, or time saved.

Public source: https://paprikaf.com/work?project=operational-ai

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

### Portfolio MCP server and role fit

Ahmed built a stateless TypeScript MCP server for searching his published work.
The role comparison checks quoted requirements against the job description and
claim IDs against the approved record. The import tool checks each URL and
redirect before fetching a public HTTPS job posting.

Public sources:

- https://github.com/paprikaf/site/blob/main/docs/MCP_SERVER.md
- https://github.com/paprikaf/site/blob/main/ROLE_FIT_SYSTEM.md
- https://github.com/paprikaf/site/blob/main/server/role-fit/url-guard.ts

### 3P Packaging Platform

Ahmed built a bilingual bottle and cap configurator with TanStack Start, React,
TypeScript, and Three.js on Cloudflare Workers. He also built the factory’s
maintenance and production app with Convex.

Public site: https://3p-packaging.tn

### Numedia E-commerce & Infrastructure

In a separate engagement, Ahmed migrated Numedia’s Next.js 16 and Payload CMS 3 storefront and
PostgreSQL database to Ubuntu Linux. He used Docker and Cloudflare and
automated encrypted backups.

Public source: https://paprikaf.com/work?project=numedia

### Nomad

Ahmed is building a travel log that maps stays and estimates days toward visa
and tax residency limits. The Agent Native app and its agent use the same
trip history. The estimates are for information only.

Public sources:

- https://github.com/paprikaf/nomad
- https://www.agent-native.com/apps/community/nomad/

### Crate — Building

Ahmed started Crate, a record library for DJs. Users sign in with Discogs,
search their collection, play tracks through YouTube, and share or embed
playlists. Another developer has also contributed. MCP support is planned.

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

Ahmed is building a Mac app that turns notes and AI sessions into a work
profile. Authorized AI clients can query it through MCP.

Public site: https://galite.ai/

## Engineering practices

- Tests a first version against a specific user task.
- Maps data flows and plans for failures between services.
- Builds accessible components and shared design systems.
- Designs APIs and data models with explicit access rules.
- Tests AI agents against reviewed decisions and selects when to use MCP.
- Automates deployments and sets up logging and recovery procedures.

## Background

- Education: Bachelor’s in Computer Science · Collège LaSalle, Montréal (2016–2019)
- Languages: fluent English, French, and Arabic; conversational Spanish
- Current location: Montréal, Canada

Ahmed provided these details.

Public source: https://paprikaf.com/resume
