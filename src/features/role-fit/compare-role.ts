import { isEvidence, isRecord, isStringArray } from './evidence';
import {
  consumeFitUiMessageStream,
  FIT_STAGE_COPY,
  type FitStageId,
} from './fit-stream';
import { localReport } from './local-report';
import { reportFromBrief, type Report } from './report';
import { SAMPLE_ROLE_TEXT } from './sample-role';
import type { FitBrief, RoleRequirement } from './types';

export type Comparison = {
  report: Report;
  retryAt?: number;
};
type InputError = { message: string; retryAt?: number };

function isRequirement(value: unknown): value is RoleRequirement {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.label === 'string' &&
    typeof value.sourceExcerpt === 'string' &&
    (value.priority === 'required' ||
      value.priority === 'preferred' ||
      value.priority === 'inferred')
  );
}

function isFitBrief(value: unknown): value is FitBrief {
  if (!isRecord(value) || !isRecord(value.role) || !isRecord(value.meta)) {
    return false;
  }

  const requirements = value.role.requirements;
  const matches = value.matches;
  const unknowns = value.unknowns;
  const interviewQuestions = value.interviewQuestions;

  return (
    (value.role.title === null || typeof value.role.title === 'string') &&
    (value.role.company === null || typeof value.role.company === 'string') &&
    value.role.sourceKind === 'text' &&
    Array.isArray(requirements) &&
    requirements.length >= 2 &&
    requirements.length <= 6 &&
    requirements.every(isRequirement) &&
    typeof value.summary === 'string' &&
    Array.isArray(matches) &&
    matches.length <= 6 &&
    matches.every(
      (match) =>
        isRecord(match) &&
        typeof match.requirementId === 'string' &&
        (match.relationship === 'direct' ||
          match.relationship === 'adjacent') &&
        typeof match.rationale === 'string' &&
        Array.isArray(match.evidence) &&
        match.evidence.length > 0 &&
        match.evidence.every(isEvidence)
    ) &&
    Array.isArray(unknowns) &&
    unknowns.length <= 6 &&
    unknowns.every(
      (unknown) =>
        isRecord(unknown) &&
        typeof unknown.requirementId === 'string' &&
        unknown.reason === 'no-public-evidence' &&
        typeof unknown.explanation === 'string'
    ) &&
    matches.length + unknowns.length === requirements.length &&
    new Set(requirements.map((item) => item.id)).size === requirements.length &&
    requirements.every(({ id }) =>
      [...matches, ...unknowns].some((item) => item.requirementId === id)
    ) &&
    Array.isArray(interviewQuestions) &&
    interviewQuestions.length === 3 &&
    interviewQuestions.every(
      (question) =>
        isRecord(question) &&
        typeof question.question === 'string' &&
        isStringArray(question.resolvesRequirementIds) &&
        isStringArray(question.testsClaimIds)
    ) &&
    typeof value.meta.requestId === 'string' &&
    typeof value.meta.evidenceVersion === 'string' &&
    typeof value.meta.generatedAt === 'string'
  );
}

// The edge can reject the request before the Function adds Retry-After.
// In that case, wait out the documented ten-minute window in this form.
function retryTime(header: string | null) {
  const now = Date.now();
  const target =
    header && /^\d+$/.test(header)
      ? now + Number(header) * 1000
      : Date.parse(header ?? '');
  return Number.isFinite(new Date(target).getTime())
    ? Math.max(now, target)
    : now + 600_000;
}

async function readBrief(
  response: Response,
  signal: AbortSignal,
  onStage: (stage: FitStageId, label: string) => void
): Promise<FitBrief | null> {
  if (
    !response.headers.get('content-type')?.includes('text/event-stream') &&
    response.headers.get('x-vercel-ai-ui-message-stream') !== 'v1'
  ) {
    const payload: unknown = await response.json();
    return isFitBrief(payload) ? payload : null;
  }
  let brief: FitBrief | null = null;
  let failed = false;
  await consumeFitUiMessageStream(
    response,
    (event) => {
      if (event.type === 'stage') onStage(event.stage, event.label);
      if (event.type === 'brief' && isFitBrief(event.brief))
        brief = event.brief;
      if (event.type === 'error') failed = true;
    },
    signal
  );
  return failed ? null : brief;
}

export async function compareRole(
  text: string,
  retryAt: number,
  signal: AbortSignal,
  onStage: (stage: FitStageId, label: string) => void
): Promise<Comparison | InputError> {
  if (signal.aborted) return { message: 'Comparison cancelled.' };
  if (retryAt <= Date.now()) retryAt = 0;
  if (text !== SAMPLE_ROLE_TEXT && !retryAt) {
    onStage(1, FIT_STAGE_COPY[1]);
    const request = new AbortController();
    const abort = () => request.abort();
    signal.addEventListener('abort', abort, { once: true });
    const timer = setTimeout(abort, 25_000);
    try {
      const response = await fetch('/api/fit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'text/event-stream, application/json',
        },
        body: JSON.stringify({ input: { type: 'text', text } }),
        signal: request.signal,
      });
      if (response.status === 429) {
        retryAt = retryTime(response.headers.get('Retry-After'));
      } else if (response.status === 400 || response.status === 413) {
        return {
          message:
            'Check the length and include the responsibilities and requirements.',
        };
      } else if (response.status === 403) {
        return { message: 'Start this comparison from Ahmed’s portfolio.' };
      } else if (response.ok) {
        const brief = await readBrief(response, request.signal, onStage);
        if (brief && !signal.aborted) return { report: reportFromBrief(brief) };
      }
    } catch {
      // Failed fetches and interrupted streams can still use the public corpus.
    } finally {
      clearTimeout(timer);
      signal.removeEventListener('abort', abort);
    }
  }
  if (signal.aborted) return { message: 'Comparison cancelled.' };
  const report = localReport(text);
  return report
    ? { report, retryAt }
    : {
        message:
          'Paste the role responsibilities as sentences or bullet points.',
        retryAt,
      };
}
