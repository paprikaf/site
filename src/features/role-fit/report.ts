import type { FitBrief, FitEvidence, RoleRequirement } from './types';

export type ReportRow = {
  excerpt: string;
  priority: RoleRequirement['priority'];
  relationship: 'direct' | 'adjacent' | 'unknown';
  detail: string;
  evidence: FitEvidence[];
};

export type Report = {
  kind: 'sample' | 'local' | 'ai';
  title: string;
  rows: ReportRow[];
  questions: string[];
  evidenceVersion: string;
};

export function reportFromBrief(brief: FitBrief): Report {
  return {
    kind: 'ai',
    title:
      [brief.role.title, brief.role.company].filter(Boolean).join(' · ') ||
      'Your role',
    rows: brief.role.requirements.map(({ id, sourceExcerpt, priority }) => {
      const match = brief.matches.find((item) => item.requirementId === id);
      return {
        excerpt: sourceExcerpt,
        priority,
        relationship: match?.relationship ?? 'unknown',
        detail:
          match?.rationale ??
          'Ask Ahmed for an example. The published sources leave this open.',
        evidence: match?.evidence ?? [],
      };
    }),
    questions: brief.interviewQuestions.map((item) => item.question),
    evidenceVersion: brief.meta.evidenceVersion,
  };
}
