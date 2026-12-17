import type {
  EvidenceProvenance,
  FitEvidence,
  FitEvidenceSource,
} from './types';

export const PROVENANCE_LABELS: Record<EvidenceProvenance, string> = {
  'ahmed-published-claim': 'Ahmed’s own account',
  'public-artifact': 'Public artifact',
  'public-contribution-record': 'Public contribution record',
  'public-authorship-record': 'Public authorship record',
};

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export function isStringArray(value: unknown): value is string[] {
  return (
    Array.isArray(value) && value.every((item) => typeof item === 'string')
  );
}

function isProvenance(value: unknown): value is EvidenceProvenance {
  return typeof value === 'string' && Object.hasOwn(PROVENANCE_LABELS, value);
}

function isHttpsUrl(value: unknown): value is string {
  if (typeof value !== 'string') {
    return false;
  }

  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

function isEvidenceSource(value: unknown): value is FitEvidenceSource {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.label === 'string' &&
    (value.url === undefined || isHttpsUrl(value.url)) &&
    isProvenance(value.provenance)
  );
}

export function isEvidence(value: unknown): value is FitEvidence {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.title === 'string' &&
    typeof value.organization === 'string' &&
    typeof value.claim === 'string' &&
    isStringArray(value.caveats) &&
    Array.isArray(value.sources) &&
    value.sources.every(isEvidenceSource)
  );
}
