# How does Ahmed fit this role?

Last reviewed on 2026-12-18

## Product decision

The first public AI feature is a one-shot role comparison, not a chatbot.

Visitors can paste a job description, import a link or attach a file. A comparison includes

1. up to six important requirements found in the description;
2. matches to claims and links Ahmed has published for each supported
   requirement;
3. the requirements this site cannot answer; and
4. exactly three questions that help an interviewer verify the comparison.

The result never recommends hiring Ahmed, produces a fit score, or treats
missing public information as proof that Ahmed lacks experience.

## Why v1 was text-only

Pasted text proved the useful product loop with the smallest privacy and abuse
surface. Job links now work too, without Exa — see Job links below. The public corpus is
also small enough to fit in one model context, so v1 does not need embeddings, a
vector database, or a retrieval service.

This is still a small form of retrieval-augmented generation:

- the server loads every checked-in public claim;
- the model pairs each requirement excerpt with a classification and claim IDs;
- the server rejects unknown IDs; and
- the browser displays only the approved claim wording, caveats, and sources.

## Shipped architecture

```text
Visitor
  |
  | paste 250–12,000 characters
  v
React role-fit form
  |
  | POST /api/fit
  v
Vercel WAF rate limit + validate + normalize + same-origin check
  |
  v
Load all checked-in public claims
  |
  v
One schema-constrained OpenAI generation
  |  returns one row per excerpt with a relationship and claim IDs
  v
Validate exact excerpts + IDs + complete requirement coverage
  |
  v
Server composes visible prose and hydrates canonical claims and links
  |
  v
Typed evidence brief in React
```

This is a fixed pipeline. The model has no tools, cannot browse, and cannot
choose another data source.

## Sample and local comparison

The sample opens a prepared brief in the browser without a request to
`/api/fit`. Its six excerpts come from the sample posting and its citations
resolve against the checked-in public claims. Viewing the example preserves
the visitor’s draft and attachments.

For custom roles the browser requests a live brief. If the network, provider
or stream fails, the browser selects up to six excerpts and looks for
capability terms in the public corpus. A shared term can suggest related work
only. Unmatched excerpts become questions. The local label describes the
method. A failed live request may already have sent the text to OpenAI.
Cancellation, invalid input and origin rejection never trigger a local brief.

An HTTP 429 switches the mounted form to local comparisons through
`Retry-After` (seconds or HTTP date). If the edge omits the header, the form
uses the documented ten-minute window. A new submission after the deadline
can use AI again. There is no automatic resubmission or persistent storage.

## Main files

- `content/approved-claims.json` — versioned claims Ahmed has chosen to publish
- `server/role-fit/evidence.ts` — corpus schema and lookup
- `server/role-fit/model-contract.ts` — provider selections and the validated internal brief
- `server/role-fit/hydration.ts` — validation and server-authored visible prose
- `server/role-fit/validation.ts` — request limits and text normalization
- `server/role-fit/rate-limit.ts` — best-effort anonymous demo limit
- `server/role-fit/handler.ts` — HTTP boundary, safe errors, and privacy-safe
  diagnostics
- `api/fit.ts` — Vercel Function entry point
- `src/features/role-fit/RoleFit.tsx` — browser experience
- `src/features/role-fit/compare-role.ts` — live stream, cancellation and fallback
- `src/features/role-fit/local-report.ts` — local excerpts and evidence matching
- `src/features/role-fit/FitReport.tsx` — filters, sources and interview questions
- `tests/role-fit/` — deterministic corpus, validation, and hydration tests

## Evidence and provenance

Each public claim has a stable ID, a status, capabilities, sources, and
caveats. The current provenance labels distinguish:

- **Ahmed's own account** — a role, ownership, skill, education, language, or
  location claim Ahmed has published;
- **Public artifact** — a product, package, repository, or document that can be
  opened publicly;
- **Public contribution record** — a specific merged contribution attributed
  to Ahmed's public account; and
- **Public authorship record** — public package or repository authorship.

A live product link proves that the product exists. It does not independently
prove Ahmed's ownership. The UI shows both facts instead of blending them.

Only this checked-in corpus ships with the Function. Private Slack, Granola,
customer, repository, and meeting context is excluded.

## API contract

### Request

```http
POST /api/fit
Content-Type: application/json
Origin: https://paprikaf.com
```

```ts
type FitRequest = {
  input: {
    type: 'text';
    text: string;
  };
};
```

The server accepts 250–12,000 normalized characters and a request body large
enough for the worst-case UTF-8 representation of that text.

### Response

The Function returns a UI message event stream. The `data-stage` events
report progress, `data-brief` carries the result below, and `data-error`
signals a generation failure after streaming has begun. Pre-stream errors
use HTTP status codes. The browser also accepts a complete JSON brief.

```ts
type FitBrief = {
  role: {
    title: string | null;
    company: string | null;
    sourceKind: 'text';
    requirements: Array<{
      id: string;
      label: string;
      sourceExcerpt: string;
      priority: 'required' | 'preferred' | 'inferred';
    }>;
  };
  summary: string;
  matches: Array<{
    requirementId: string;
    relationship: 'direct' | 'adjacent';
    rationale: string;
    evidence: FitEvidence[];
  }>;
  unknowns: Array<{
    requirementId: string;
    reason: 'no-public-evidence';
    explanation: string;
  }>;
  interviewQuestions: Array<{
    question: string;
    resolvesRequirementIds: string[];
    testsClaimIds: string[];
  }>;
  meta: {
    requestId: string;
    evidenceVersion: string;
    generatedAt: string;
  };
};
```

The model does not author visible claims, rationale, summaries, gap
explanations, questions, citations, or URLs. The server composes those fields
after validation from the role requirements and the canonical corpus.

## Job links

A visitor can paste a job posting URL instead of the description. The server
loads the page at `POST /api/role-source`, reduces it to text, and the client
puts that text in the textarea — visible and editable — rather than comparing it
straight away. The person sees what was pulled before it is used.

Two paths:

- **Greenhouse** publishes every posting through an open JSON API, so a
  `greenhouse.io/{board}/jobs/{id}` URL is read through
  `boards-api.greenhouse.io`, which returns the description with no page chrome.
- **Everything else** is fetched and stripped of markup. This works on
  server-rendered postings and returns nothing useful on client-rendered ones.

Extraction that yields less than the 250-character floor is reported as a
failure telling the person to paste instead. That matters more than the happy
path: handing the model an empty shell or a page of navigation chrome produces a
confident, wrong brief. Known dead ends are client-rendered boards (Ashby,
Workday) and anything behind a login (LinkedIn). Lever's public postings API no
longer responds, so there is no adapter for it.

Exa was not needed. A direct fetch costs nothing, adds no third-party
dependency, and keeps the failure modes legible.

### Fetching a visitor-supplied URL safely

Server-side fetching of a caller-chosen URL is server-side request forgery by
default, so `server/role-fit/url-guard.ts` gates every request:

- https only, and no credentials in the URL;
- the hostname is resolved first, and every returned address is checked against
  the private, loopback, link-local, carrier-grade-NAT, multicast, and reserved
  ranges, which is what keeps `169.254.169.254` out of reach;
- literal IP hosts are checked directly, since they skip DNS, including
  IPv4-mapped IPv6;
- redirects are followed by hand, at most three hops, re-validating each one, so
  a permitted host cannot redirect the request into a private address;
- a shared 9-second deadline covers initial DNS resolution, redirects, and
  response reads. Only HTML, plain text, and JSON are accepted, up to 2 MB.

The endpoint is same-origin only, so it is not a public URL fetcher wearing this
deployment's address, and it has its own rate limiter separate from the
comparison budget.

## Generation boundary

The server sends the role description and every current public claim to the
OpenAI model configured by `FIT_MODEL` (default `gpt-5.4-mini`). The
server first looks for `OPENAI_API_KEY` for direct OpenAI access. Vercel AI
Gateway can use `AI_GATEWAY_API_KEY` or, when neither key is set, the
[deployment’s OIDC identity](https://vercel.com/docs/ai-gateway/authentication-and-byok).
The SDK reads credentials at request time. They stay on the server.

The model may return only these fields

- role title and company, retained only when present in the pasted text;
- exact source excerpts and their priorities
- one relationship per excerpt with approved claim IDs, or an empty list for unknowns

The server generates requirement IDs and derives the labels, match records
and unknown reasons from those rows. The public brief and MCP contracts
are unchanged.

Hydration fails closed when:

- an excerpt does not occur in the pasted description;
- a requirement or claim ID is unknown;
- IDs repeat;
- a requirement is omitted from both matches and unknowns;
- a requirement appears in both; or
- the structured output is malformed.

The request has a 20-second model deadline and a 2,000-token output limit.
One repair attempt for invalid selections or malformed model output shares
that deadline. The SDK may retry a transient provider failure once per attempt.
OpenAI calls set `store: false`. Browser cancellation propagates through the Function.

## Privacy and abuse controls

- The page says plainly that the job description is sent to OpenAI.
- The site does not save the description or comparison.
- Responses use `Cache-Control: no-store`.
- Application code does not log request bodies or generated reports. Failure
  diagnostics contain only request ID, error class, HTTP status, and duration.
- The endpoint accepts same-origin JSON POST requests only.
- Vercel WAF limits `/api/fit` to three requests per IP every ten minutes before
  the request reaches the Function or model provider.
- Active markup, control characters, and bidirectional overrides are removed.
- The model receives no tools and the role is delimited as untrusted data.
- A warm Function instance allows five attempts per client address in a 10-minute window.

The in-memory limit is explicitly a second, best-effort layer: serverless
instances do not share it. The project-level WAF rule is the durable public
rate limit. A provider budget remains a useful hard account-level ceiling.

## Browser states

The form validates normalized input, announces progress and supports
cancellation. The result receives focus and distinguishes sample, local and
AI-assisted comparisons. Visitors can filter requirements, inspect each
source and its provenance, copy three interview questions, or edit the draft.
The numbers in the filters count requirements. There is no hiring score.

## Verification

The v1 launch checks are:

- corpus schema and unique IDs;
- public-only records and HTTPS public sources;
- input size, Unicode, sanitization, and exact-origin behavior;
- exact excerpt validation;
- unknown and duplicate ID rejection;
- complete requirement coverage;
- server-side deterministic prose; and
- handler and limiter behavior at the HTTP boundary;
- a live request against the deployed Function.

The opt-in live semantic suite covers strong, partial, and poor overlap. Each
fixture records canonical claim IDs that should appear, claims that must not
appear, and minimum gaps that must remain visible. Run it deliberately with
`RUN_ROLE_FIT_EVALS=1 pnpm test -- tests/role-fit/live-semantic-evals.test.ts`;
the normal test suite skips the three paid provider calls.

## Explicitly deferred

- generic ask-me-anything chat
- follow-up conversations or saved reports
- embeddings, hybrid retrieval, or a vector database
- accounts, email capture, or PDF export
- private Slack, Granola, customer, meeting, or repository evidence
- headless-browser rendering for client-rendered job boards

## Revisit triggers

Add Exa only if pasted descriptions create meaningful friction. Add retrieval
only if the corpus grows beyond roughly 50 atomic claims or evaluations show
that full-corpus context hurts quality. Add durable storage only when content
must change without deployment or visitors need saved comparisons. Add headless
rendering only if client-rendered boards become a common enough dead end to be
worth the cost and the abuse surface.

## References

- [Vite on Vercel](https://vercel.com/docs/frameworks/frontend/vite)
- [Vercel Functions](https://vercel.com/docs/functions)
- [AI SDK structured output](https://ai-sdk.dev/docs/reference/ai-sdk-core/output)
- [OpenAI provider for AI SDK](https://ai-sdk.dev/providers/ai-sdk-providers/openai)
- [Exa Contents API](https://exa.ai/docs/reference/contents-api-guide)
- [Deploying MCP servers to Vercel](https://vercel.com/docs/mcp/deploy-mcp-servers-to-vercel)
