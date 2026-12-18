import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronRight,
  FileText,
  FileUp,
  LoaderCircle,
  X,
} from 'lucide-react';
import { Link } from '@tanstack/react-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import type {
  ChangeEvent,
  DragEvent,
  FormEvent,
  KeyboardEvent as ReactKeyboardEvent,
} from 'react';
import { publicLinks } from '@/data/portfolio';
import { useTabIndicator } from '@/lib/useTabIndicator';
import { detectPastedUrl } from './pasted-url';
import {
  ACCEPTED_FILE_TYPES,
  MAX_FILE_BYTES,
  MAX_FILES,
  buildRoleInput,
  extractRoleFile,
  getRoleFileKey,
} from './file-extraction';
import type {
  FitApiError,
  FitApiErrorCode,
  FitBrief,
  FitEvidence,
  FitEvidenceSource,
  RoleRequirement,
} from './types';
import {
  consumeFitUiMessageStream,
  FIT_STAGE_COPY,
  FIT_STOPPED_COPY,
  type FitStageId,
} from './fit-stream';
import { WaitPlate } from './WaitPlate';
import {
  isEvidence,
  isRecord,
  isStringArray,
  PROVENANCE_LABELS,
} from './evidence';
import { SAMPLE_ROLE_LABEL, SAMPLE_ROLE_TEXT } from './sample-role';

const INPUT_MODES = [
  { id: 'paste', label: 'Paste' },
  { id: 'url', label: 'URL' },
  { id: 'file', label: 'File' },
] as const;
type InputMode = (typeof INPUT_MODES)[number]['id'];

const MATCH_SECTIONS = [
  {
    relationship: 'direct',
    title: 'Direct matches',
    empty: 'No direct matches found.',
  },
  {
    relationship: 'adjacent',
    title: 'Related work',
    empty: 'No related work found.',
  },
] as const;

const MIN_ROLE_LENGTH = 250;
const MAX_ROLE_LENGTH = 12_000;
const URL_IMPORT_TIMEOUT_MS = 20_000;
const FIT_REQUEST_TIMEOUT_MS = 35_000;
const DATE_FORMATTER = new Intl.DateTimeFormat('en-CA', {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
});

const PRIORITY_LABELS: Record<RoleRequirement['priority'], string> = {
  required: 'Required',
  preferred: 'Preferred',
  inferred: 'Inferred priority',
};

const API_ERROR_MESSAGES: Partial<Record<FitApiErrorCode, string>> = {
  'invalid-input':
    'Include the responsibilities and requirements, then try again.',
  'forbidden-origin':
    'This comparison can only be started from Ahmed’s portfolio.',
  'rate-limited': 'Too many requests right now. Try again in a few minutes.',
  'generation-failed':
    'The comparison service could not complete right now. Try again shortly.',
  'provider-timeout': 'The comparison timed out. Try again.',
};

type UrlState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'loaded'; label: string }
  | { status: 'error'; message: string };

type RoleSourcePayload = {
  text: string;
  title: string | null;
  company: string | null;
  sourceUrl: string;
  via: 'greenhouse' | 'page';
};

type RequestState =
  | { status: 'idle' }
  | { status: 'loading'; stage: FitStageId; label: string }
  | { status: 'success'; brief: FitBrief }
  | { status: 'error'; message: string };

type RoleFileState = {
  file: File;
  id: string;
  fingerprint: string;
  status: 'reading' | 'ready' | 'error';
  text: string;
  error?: string;
};

function formatFileSize(bytes: number): string {
  if (bytes < 1_000_000) {
    return `${Math.max(1, Math.round(bytes / 1_000))} KB`;
  }

  return `${(bytes / 1_000_000).toFixed(1)} MB`;
}

const MAX_FILE_SIZE_LABEL = `${Math.round(MAX_FILE_BYTES / 1024 / 1024)} MB`;

/** Mac shows ⌘↵; everything else shows Ctrl+Enter. */
function submitShortcutLabel(): string {
  if (typeof navigator === 'undefined') return 'Ctrl+Enter';

  const platform =
    (navigator as Navigator & { userAgentData?: { platform?: string } })
      .userAgentData?.platform ?? navigator.userAgent;

  return /mac|iphone|ipad|ipod/i.test(platform) ? '⌘↵' : 'Ctrl+Enter';
}

const SUBMIT_SHORTCUT = submitShortcutLabel();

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

function getApiError(payload: unknown): FitApiError | null {
  if (
    !isRecord(payload) ||
    !isRecord(payload.error) ||
    typeof payload.error.code !== 'string' ||
    typeof payload.error.message !== 'string'
  ) {
    return null;
  }

  return payload as FitApiError;
}

function isRoleSourcePayload(value: unknown): value is RoleSourcePayload {
  return (
    isRecord(value) &&
    typeof value.text === 'string' &&
    (value.title === null || typeof value.title === 'string') &&
    (value.company === null || typeof value.company === 'string') &&
    typeof value.sourceUrl === 'string'
  );
}

function hostLabel(value: string): string | null {
  try {
    return new URL(value).hostname.replace(/^www\./, '');
  } catch {
    return null;
  }
}

function formatGeneratedAt(value: string): string | null {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return DATE_FORMATTER.format(date);
}

function formatEvidenceReviewedAt(version: string): string | null {
  const datePart = version.match(/^(\d{4}-\d{2}-\d{2})\./)?.[1];
  return datePart ? formatGeneratedAt(`${datePart}T12:00:00Z`) : null;
}

function SourceReference({ source }: { source: FitEvidenceSource }) {
  const content = (
    <>
      <span className="role-fit__source-label">
        {source.label}
        {source.url && <ArrowUpRight aria-hidden="true" />}
      </span>
      <span className="role-fit__provenance">
        {PROVENANCE_LABELS[source.provenance]}
      </span>
    </>
  );

  if (!source.url) {
    return <span className="role-fit__source">{content}</span>;
  }

  return (
    <a
      className="role-fit__source"
      href={source.url}
      target="_blank"
      rel="noreferrer"
    >
      {content}
    </a>
  );
}

function EvidenceRecord({ evidence }: { evidence: FitEvidence }) {
  return (
    <div className="role-fit__evidence-record">
      <div className="role-fit__evidence-heading">
        <h6>{evidence.title}</h6>
        <span>{evidence.organization}</span>
      </div>
      <p>{evidence.claim}</p>

      <div className="role-fit__sources" aria-label="Evidence sources">
        {evidence.sources.map((source) => (
          <SourceReference
            key={`${evidence.id}-${source.id}`}
            source={source}
          />
        ))}
      </div>

      {evidence.caveats.length > 0 ? (
        <ul className="role-fit__caveats" aria-label="Evidence context">
          {evidence.caveats.map((caveat) => (
            <li key={caveat}>{caveat}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function FitBriefView({ brief }: { brief: FitBrief }) {
  const roleName = [brief.role.title, brief.role.company]
    .filter(Boolean)
    .join(' · ');
  const requirementById = new Map(
    brief.role.requirements.map((requirement) => [requirement.id, requirement])
  );
  const generatedAt = formatGeneratedAt(brief.meta.generatedAt);
  const evidenceReviewedAt = formatEvidenceReviewedAt(
    brief.meta.evidenceVersion
  );

  return (
    <article className="role-fit__desk" aria-labelledby="fit-brief-title">
      <header className="role-fit__desk-header">
        <div>
          <p className="role-fit__desk-label">Role fit brief</p>
          <h3 id="fit-brief-title">{roleName || 'Your role'}</h3>
        </div>
        <p className="role-fit__summary">{brief.summary}</p>
      </header>

      <details className="role-fit__priorities">
        <summary>
          <ChevronRight aria-hidden="true" />
          Role requirements ({brief.role.requirements.length})
        </summary>
        <ul className="role-fit__requirements">
          {brief.role.requirements.map((requirement) => (
            <li key={requirement.id}>
              <span>{PRIORITY_LABELS[requirement.priority]}</span>
              {requirement.label}
            </li>
          ))}
        </ul>
      </details>

      {MATCH_SECTIONS.map(({ relationship, title, empty }) => {
        const matches = brief.matches.filter(
          (match) => match.relationship === relationship
        );
        return (
          <section
            key={relationship}
            className="role-fit__desk-section"
            aria-labelledby={`fit-${relationship}-title`}
          >
            <h4 id={`fit-${relationship}-title`}>{title}</h4>
            <div className="role-fit__matches">
              {matches.length === 0 && (
                <p className="role-fit__empty-result">{empty}</p>
              )}
              {matches.map((match) => {
                const requirement = requirementById.get(match.requirementId);
                return (
                  <article
                    key={match.requirementId}
                    className="role-fit__match"
                  >
                    <h5>{requirement?.label ?? 'Role requirement'}</h5>
                    {requirement?.sourceExcerpt &&
                      requirement.sourceExcerpt !== requirement.label && (
                        <blockquote>“{requirement.sourceExcerpt}”</blockquote>
                      )}
                    <p className="role-fit__rationale">{match.rationale}</p>
                    {match.evidence.map((evidence) => (
                      <EvidenceRecord key={evidence.id} evidence={evidence} />
                    ))}
                  </article>
                );
              })}
            </div>
          </section>
        );
      })}

      <section
        className="role-fit__desk-section"
        aria-labelledby="fit-unknowns-title"
      >
        <h4 id="fit-unknowns-title">Not covered here</h4>
        <div className="role-fit__unknowns">
          {brief.unknowns.length === 0 && (
            <p className="role-fit__empty-result">
              Each requirement has a match.
            </p>
          )}
          {brief.unknowns.map((unknown) => (
            <article key={unknown.requirementId}>
              <h5>
                {requirementById.get(unknown.requirementId)?.label ??
                  'Role requirement'}
              </h5>
              <p>{unknown.explanation}</p>
            </article>
          ))}
        </div>
      </section>

      <section
        className="role-fit__desk-section"
        aria-labelledby="fit-questions-title"
      >
        <h4 id="fit-questions-title">Questions to ask Ahmed</h4>
        <ol className="role-fit__questions">
          {brief.interviewQuestions.map((question) => (
            <li key={question.question}>{question.question}</li>
          ))}
        </ol>
      </section>

      <footer className="role-fit__disclosure">
        <div>
          <p className="role-fit__desk-label">About this brief</p>
          <p>
            Sources distinguish Ahmed’s account from public records.{' '}
            <a href="#ask-your-ai">Connect your AI in “For agents”</a>.
          </p>
          <p className="role-fit__meta">
            {evidenceReviewedAt
              ? `Sources reviewed ${evidenceReviewedAt}`
              : 'Published sources'}
            {generatedAt ? ` · Compared ${generatedAt}` : null}
          </p>
        </div>
        <div className="role-fit__brief-links">
          <a href={publicLinks.calendar}>
            Book a call <ArrowUpRight aria-hidden="true" />
          </a>
          <a href={publicLinks.email}>Email Ahmed</a>
          <Link to="/resume">
            View résumé <ArrowUpRight aria-hidden="true" />
          </Link>
        </div>
      </footer>
    </article>
  );
}

export function RoleFit() {
  const [inputMode, setInputMode] = useState<InputMode>('paste');
  const [runningSample, setRunningSample] = useState(false);
  const [roleText, setRoleText] = useState('');
  const [roleFiles, setRoleFiles] = useState<RoleFileState[]>([]);
  const [roleUrl, setRoleUrl] = useState('');
  const [urlState, setUrlState] = useState<UrlState>({ status: 'idle' });
  const [isDragActive, setIsDragActive] = useState(false);
  const [requestState, setRequestState] = useState<RequestState>({
    status: 'idle',
  });
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const urlControllerRef = useRef<AbortController | null>(null);
  const fileReadSequenceRef = useRef(0);
  const fileReadersRef = useRef(new Map<string, AbortController>());
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const resultRef = useRef<HTMLDivElement | null>(null);
  const errorRef = useRef<HTMLDivElement | null>(null);
  const roleFilesRef = useRef<RoleFileState[]>(roleFiles);
  roleFilesRef.current = roleFiles;
  const readyFiles = useMemo(
    () =>
      roleFiles.reduce<Array<{ name: string; text: string }>>(
        (files, roleFile) => {
          if (roleFile.status === 'ready') {
            files.push({ name: roleFile.file.name, text: roleFile.text });
          }

          return files;
        },
        []
      ),
    [roleFiles]
  );
  const roleInput = useMemo(
    () => buildRoleInput(roleText, readyFiles),
    [readyFiles, roleText]
  );
  const roleInputLength = roleInput.trim().length;
  const filesAreReading = roleFiles.some(
    (roleFile) => roleFile.status === 'reading'
  );

  useEffect(() => {
    const fileReaders = fileReadersRef.current;

    return () => {
      abortControllerRef.current?.abort();
      urlControllerRef.current?.abort();
      urlControllerRef.current = null;
      fileReaders.forEach((controller) => controller.abort());
      fileReaders.clear();
    };
  }, []);

  useEffect(() => {
    if (requestState.status === 'success') {
      const frame = window.requestAnimationFrame(() => {
        resultRef.current?.focus();
      });
      return () => window.cancelAnimationFrame(frame);
    }

    if (requestState.status === 'error') {
      const frame = window.requestAnimationFrame(() => {
        errorRef.current?.focus();
      });
      return () => window.cancelAnimationFrame(frame);
    }
  }, [requestState.status]);

  const focusTextarea = (toStart = false) => {
    window.requestAnimationFrame(() => {
      const textarea = textareaRef.current;
      if (!textarea) return;

      textarea.focus();

      if (toStart) {
        textarea.setSelectionRange(0, 0);
        textarea.scrollTop = 0;
      }
    });
  };

  const clearTransientState = () => {
    setFieldError(null);
    setNotice(null);

    if (requestState.status === 'error') {
      setRequestState({ status: 'idle' });
    }
  };

  const addRoleFiles = (incomingFiles: File[]) => {
    if (incomingFiles.length === 0) {
      return;
    }

    clearTransientState();

    const currentFiles = roleFilesRef.current;
    const existingIds = new Set(
      currentFiles.map((roleFile) => roleFile.fingerprint)
    );
    const incomingIds = new Set<string>();
    const uniqueFiles = incomingFiles.filter((file) => {
      const id = getRoleFileKey(file);
      if (existingIds.has(id) || incomingIds.has(id)) return false;

      incomingIds.add(id);
      return true;
    });
    const remainingSlots = Math.max(0, MAX_FILES - currentFiles.length);
    const filesToRead = uniqueFiles.slice(0, remainingSlots);

    if (filesToRead.length === 0) {
      setFieldError(
        uniqueFiles.length === 0
          ? 'File already attached.'
          : `You can add up to ${MAX_FILES} files. Remove one before adding another.`
      );
      return;
    }

    if (uniqueFiles.length > remainingSlots) {
      setNotice(
        `Added ${filesToRead.length} file${filesToRead.length === 1 ? '' : 's'}. You can use up to ${MAX_FILES} at a time.`
      );
    }

    const pendingFiles: RoleFileState[] = filesToRead.map((file) => {
      const fingerprint = getRoleFileKey(file);
      fileReadSequenceRef.current += 1;

      return {
        file,
        id: `role-file-${fileReadSequenceRef.current}`,
        fingerprint,
        status: 'reading',
        text: '',
      };
    });

    const nextFiles = [...currentFiles, ...pendingFiles];
    roleFilesRef.current = nextFiles;
    setRoleFiles(nextFiles);

    pendingFiles.forEach((pendingFile) => {
      const controller = new AbortController();
      fileReadersRef.current.set(pendingFile.id, controller);

      void extractRoleFile(pendingFile.file, controller.signal)
        .then((text) => {
          setRoleFiles((current) =>
            current.map((roleFile) =>
              roleFile.id === pendingFile.id
                ? { ...roleFile, status: 'ready', text }
                : roleFile
            )
          );
        })
        .catch((error: unknown) => {
          if (
            controller.signal.aborted ||
            (error instanceof DOMException && error.name === 'AbortError')
          ) {
            return;
          }
          const message =
            error instanceof Error
              ? error.message
              : 'This file could not be read. Try a different copy.';

          setRoleFiles((current) =>
            current.map((roleFile) =>
              roleFile.id === pendingFile.id
                ? {
                    ...roleFile,
                    status: 'error',
                    text: '',
                    error: message,
                  }
                : roleFile
            )
          );
        })
        .finally(() => {
          fileReadersRef.current.delete(pendingFile.id);
        });
    });
  };

  const handleFileInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    addRoleFiles(Array.from(event.target.files ?? []));
    event.target.value = '';
  };

  const handleDragOver = (event: DragEvent<HTMLElement>) => {
    if (!event.dataTransfer.types.includes('Files')) return;
    event.preventDefault();

    if (!isLoading && roleFiles.length < MAX_FILES) {
      event.dataTransfer.dropEffect = 'copy';
      setIsDragActive(true);
    }
  };

  const handleDragLeave = (event: DragEvent<HTMLElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setIsDragActive(false);
    }
  };

  const handleDrop = (event: DragEvent<HTMLElement>) => {
    if (!event.dataTransfer.types.includes('Files')) return;
    event.preventDefault();
    setIsDragActive(false);

    if (!isLoading) {
      selectMode('file');
      addRoleFiles(Array.from(event.dataTransfer.files));
    }
  };

  const handleRemoveFile = (id: string) => {
    fileReadersRef.current.get(id)?.abort();
    fileReadersRef.current.delete(id);
    setRoleFiles((current) => current.filter((roleFile) => roleFile.id !== id));
    setFieldError(null);
    setNotice('File removed.');
  };

  const openFilePicker = () => {
    if (isLoading || roleFiles.length >= MAX_FILES) {
      setFieldError(
        `You can add up to ${MAX_FILES} files. Remove one before adding another.`
      );
      return;
    }

    fileInputRef.current?.click();
  };

  const handleLoadUrl = async (overrideUrl?: string, replaceText = false) => {
    const value = (overrideUrl ?? roleUrl).trim();

    if (value.length === 0 || isLoading || urlState.status === 'loading') {
      return;
    }

    if (overrideUrl) {
      setRoleUrl(value);
    }

    urlControllerRef.current?.abort();
    const controller = new AbortController();
    urlControllerRef.current = controller;
    let timedOut = false;
    const timeoutId = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, URL_IMPORT_TIMEOUT_MS);

    setUrlState({ status: 'loading' });
    setFieldError(null);
    setNotice(null);

    try {
      const response = await fetch('/api/role-source', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: value }),
        signal: controller.signal,
      });

      const payload: unknown = await response.json().catch(() => null);
      if (urlControllerRef.current !== controller) return;

      if (!response.ok) {
        const apiError = getApiError(payload);
        setUrlState({
          status: 'error',
          message:
            apiError?.error.message ??
            'Couldn’t read that link. Paste the description instead.',
        });
        return;
      }

      if (!isRoleSourcePayload(payload)) {
        setUrlState({
          status: 'error',
          message: 'No job description found. Paste the text instead.',
        });
        return;
      }

      const where =
        hostLabel(payload.sourceUrl) ?? hostLabel(value) ?? 'the link';
      const what =
        [payload.title, payload.company].filter(Boolean).join(' · ') ||
        'the posting';

      // Appending preserves anything already typed, while importing a link
      // pasted straight into the textarea replaces the bare URL cleanly.
      setRoleText((current) =>
        !replaceText && current.trim().length > 0
          ? `${current.trim()}\n\n${payload.text}`
          : payload.text
      );
      setUrlState({
        status: 'loaded',
        label: `Loaded ${what} from ${where}. Check it before comparing.`,
      });
      setInputMode('paste');
      focusTextarea(true);
    } catch {
      if (timedOut) {
        setUrlState({
          status: 'error',
          message: 'Importing timed out. Try again or paste the description.',
        });
        return;
      }
      if (controller.signal.aborted) return;

      setUrlState({
        status: 'error',
        message: 'Couldn’t open that link. Check it or paste the text.',
      });
    } finally {
      window.clearTimeout(timeoutId);
      if (urlControllerRef.current === controller) {
        urlControllerRef.current = null;
      }
    }
  };

  const handleCancelImport = () => {
    urlControllerRef.current?.abort();
    urlControllerRef.current = null;
    setUrlState({ status: 'idle' });
  };

  const compareRole = async (text: string) => {
    if (abortControllerRef.current) return;

    if (text.length < MIN_ROLE_LENGTH) {
      const message = `Add the role’s responsibilities and requirements (${MIN_ROLE_LENGTH} characters minimum).`;
      setFieldError(message);
      setRequestState({ status: 'idle' });
      setNotice(null);
      returnToInput();
      return;
    }

    if (text.length > MAX_ROLE_LENGTH) {
      const message = `Shorten the role description to ${MAX_ROLE_LENGTH.toLocaleString()} characters or fewer.`;
      setFieldError(message);
      setRequestState({ status: 'idle' });
      setNotice(null);
      returnToInput();
      return;
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;
    let clientTimedOut = false;
    const timeoutId = window.setTimeout(() => {
      clientTimedOut = true;
      controller.abort();
    }, FIT_REQUEST_TIMEOUT_MS);
    setFieldError(null);
    setNotice(null);
    setRequestState({
      status: 'loading',
      stage: 1,
      label: FIT_STAGE_COPY[1],
    });

    try {
      const response = await fetch('/api/fit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'text/event-stream, application/json',
        },
        body: JSON.stringify({ input: { type: 'text', text } }),
        signal: controller.signal,
      });

      if (abortControllerRef.current !== controller) {
        return;
      }

      if (!response.ok) {
        const errorPayload: unknown = await response.json().catch(() => null);
        if (abortControllerRef.current !== controller) return;
        const apiError = getApiError(errorPayload);
        const message =
          response.status === 429
            ? (API_ERROR_MESSAGES['rate-limited'] ??
              'Too many requests right now. Try again in a few minutes.')
            : apiError
              ? (API_ERROR_MESSAGES[apiError.error.code] ??
                apiError.error.message)
              : FIT_STOPPED_COPY;

        setRequestState({ status: 'error', message });
        return;
      }

      const contentType = response.headers.get('content-type') ?? '';
      const isUiMessageStream =
        contentType.includes('text/event-stream') ||
        response.headers.get('x-vercel-ai-ui-message-stream') === 'v1';

      if (!isUiMessageStream) {
        const payload: unknown = await response.json().catch(() => null);

        if (abortControllerRef.current !== controller) return;
        if (!isFitBrief(payload)) {
          setRequestState({
            status: 'error',
            message: FIT_STOPPED_COPY,
          });
          return;
        }

        setRequestState({ status: 'success', brief: payload });
        return;
      }

      let streamBrief: FitBrief | null = null;
      let streamError: string | null = null;

      await consumeFitUiMessageStream(
        response,
        (event) => {
          if (abortControllerRef.current !== controller) {
            return;
          }

          if (event.type === 'stage') {
            setRequestState({
              status: 'loading',
              stage: event.stage,
              label: event.label,
            });
            return;
          }

          if (event.type === 'brief') {
            streamBrief = event.brief;
            return;
          }

          // Keep the first structured stream error so a generic trailing chunk
          // cannot overwrite a more specific code such as `provider-timeout`.
          if (!streamError) {
            streamError =
              API_ERROR_MESSAGES[event.error.code] ??
              (event.error.message !== FIT_STOPPED_COPY
                ? event.error.message
                : API_ERROR_MESSAGES['generation-failed']) ??
              FIT_STOPPED_COPY;
          }
        },
        controller.signal
      );

      if (abortControllerRef.current !== controller) {
        return;
      }

      if (clientTimedOut) {
        setRequestState({
          status: 'error',
          message:
            API_ERROR_MESSAGES['provider-timeout'] ??
            'The comparison timed out. Try again.',
        });
        return;
      }

      if (controller.signal.aborted) {
        setRequestState({ status: 'idle' });
        setNotice(FIT_STOPPED_COPY);
        return;
      }

      if (streamError) {
        setRequestState({ status: 'error', message: streamError });
        return;
      }

      if (!streamBrief || !isFitBrief(streamBrief)) {
        setRequestState({
          status: 'error',
          message: FIT_STOPPED_COPY,
        });
        return;
      }

      setRequestState({ status: 'success', brief: streamBrief });
    } catch (error) {
      if (abortControllerRef.current !== controller) {
        return;
      }

      if (clientTimedOut) {
        setRequestState({
          status: 'error',
          message:
            API_ERROR_MESSAGES['provider-timeout'] ??
            'The comparison timed out. Try again.',
        });
        return;
      }

      if (controller.signal.aborted) {
        setRequestState({ status: 'idle' });
        setNotice(FIT_STOPPED_COPY);
        return;
      }

      setRequestState({
        status: 'error',
        message:
          error instanceof TypeError
            ? 'Check your connection and try again.'
            : FIT_STOPPED_COPY,
      });
    } finally {
      window.clearTimeout(timeoutId);
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
    }
  };

  const returnToInput = () => {
    if (inputMode === 'paste') {
      focusTextarea();
    } else {
      window.requestAnimationFrame(() =>
        tabRefs.current.get(inputMode)?.focus()
      );
    }
  };

  const handleCancel = () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setRunningSample(false);
    setRequestState({ status: 'idle' });
    setNotice(FIT_STOPPED_COPY);
    returnToInput();
  };

  const handleEdit = () => {
    setRequestState({ status: 'idle' });
    setFieldError(null);
    setNotice(null);
    returnToInput();
  };

  const handleReset = () => {
    fileReadersRef.current.forEach((controller) => controller.abort());
    fileReadersRef.current.clear();
    urlControllerRef.current?.abort();
    urlControllerRef.current = null;
    setRunningSample(false);
    setInputMode('paste');
    setRoleText('');
    roleFilesRef.current = [];
    setRoleFiles([]);
    setRoleUrl('');
    setUrlState({ status: 'idle' });
    setIsDragActive(false);
    setRequestState({ status: 'idle' });
    setFieldError(null);
    setNotice('Role cleared.');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    focusTextarea();
  };

  const handleRoleTextChange = (value: string) => {
    urlControllerRef.current?.abort();
    urlControllerRef.current = null;
    if (urlState.status !== 'idle') setUrlState({ status: 'idle' });
    setRoleText(value);
    clearTransientState();
  };

  const isLoading = requestState.status === 'loading';
  const importing = urlState.status === 'loading';
  const showingSample = isLoading && runningSample;
  const visibleMode = showingSample ? 'paste' : inputMode;
  const pastedUrl =
    visibleMode === 'paste' && !showingSample && roleFiles.length === 0
      ? detectPastedUrl(roleText)
      : null;
  const inputLength = showingSample ? SAMPLE_ROLE_TEXT.length : roleInputLength;
  const belowFloor = inputLength < MIN_ROLE_LENGTH;
  const overCeiling = inputLength > MAX_ROLE_LENGTH;
  const submitBlocked = filesAreReading || belowFloor || overCeiling;

  const { tabListRef, tabRefs, indicator } = useTabIndicator<InputMode>(
    visibleMode,
    requestState.status !== 'success'
  );

  const selectMode = (mode: InputMode) => {
    if (mode === inputMode) return;
    if (importing) {
      urlControllerRef.current?.abort();
      urlControllerRef.current = null;
      setUrlState({ status: 'idle' });
    }
    clearTransientState();
    setInputMode(mode);
  };

  const handleTabKey = (
    event: ReactKeyboardEvent<HTMLButtonElement>,
    index: number
  ) => {
    let next: number;
    switch (event.key) {
      case 'ArrowRight':
        next = (index + 1) % INPUT_MODES.length;
        break;
      case 'ArrowLeft':
        next = (index + INPUT_MODES.length - 1) % INPUT_MODES.length;
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = INPUT_MODES.length - 1;
        break;
      default:
        return;
    }
    event.preventDefault();
    const mode = INPUT_MODES[next].id;
    selectMode(mode);
    tabRefs.current.get(mode)?.focus();
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isLoading || importing) return;
    if (inputMode === 'url') {
      void handleLoadUrl();
      return;
    }
    if (pastedUrl) {
      void handleLoadUrl(pastedUrl, true);
      return;
    }
    if (filesAreReading) {
      setFieldError('Wait for the attached files to finish reading.');
      return;
    }
    setRunningSample(false);
    void compareRole(roleInput.trim());
  };

  const handleUseSample = () => {
    if (isLoading || importing || filesAreReading) return;
    if (!roleText && !roleUrl && roleFiles.length === 0) {
      setRoleText(SAMPLE_ROLE_TEXT);
      setInputMode('paste');
    }
    setRunningSample(true);
    void compareRole(SAMPLE_ROLE_TEXT);
  };

  const importingFromPaste = Boolean(pastedUrl);
  const gateHint =
    inputMode === 'url'
      ? 'Review the imported text before comparing.'
      : importingFromPaste
        ? `Job link detected (${hostLabel(pastedUrl!) ?? 'link'}) — import the posting to review before comparing.`
        : filesAreReading
          ? 'Reading files in your browser…'
          : overCeiling
            ? `Remove ${(inputLength - MAX_ROLE_LENGTH).toLocaleString()} characters to compare.`
            : belowFloor
              ? inputLength
                ? `Add ${MIN_ROLE_LENGTH - inputLength} more characters to compare.`
                : inputMode === 'file'
                  ? 'Attach a PDF, DOCX, TXT, or Markdown file.'
                  : `Minimum ${MIN_ROLE_LENGTH} characters`
              : `Submit with ${SUBMIT_SHORTCUT}`;

  return (
    <section
      className="role-fit"
      id="role-fit"
      aria-labelledby="role-fit-title"
    >
      <header className="role-fit__intro">
        <h2 id="role-fit-title">Role fit</h2>
        <p>
          Paste a job description, enter a link, or drop a file to see where my
          published work matches — with source links, caveats, and gaps.
        </p>
      </header>

      {requestState.status !== 'success' ? (
        <div className="role-fit__workbench">
          <div className="role-fit__sheet">
            <form
              className="role-fit__form"
              onSubmit={handleSubmit}
              onDragEnter={handleDragOver}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
                  event.preventDefault();
                  event.currentTarget.requestSubmit();
                }
              }}
              noValidate
            >
              <div className="role-fit__toolbar">
                <div
                  ref={tabListRef}
                  className="role-fit__tabs"
                  role="tablist"
                  aria-label="Role input method"
                  data-ready={Boolean(indicator)}
                  style={indicator}
                >
                  {INPUT_MODES.map(({ id, label }, index) => (
                    <button
                      key={id}
                      id={`role-tab-${id}`}
                      type="button"
                      role="tab"
                      ref={(node) => {
                        if (node) tabRefs.current.set(id, node);
                        else tabRefs.current.delete(id);
                      }}
                      aria-selected={visibleMode === id}
                      aria-controls={`role-panel-${id}`}
                      tabIndex={visibleMode === id ? 0 : -1}
                      onClick={() => selectMode(id)}
                      onKeyDown={(event) => handleTabKey(event, index)}
                      disabled={isLoading}
                    >
                      {label}
                    </button>
                  ))}
                  <span
                    className="role-fit__indicator"
                    aria-hidden="true"
                    data-visible={Boolean(indicator)}
                  />
                </div>
                <button
                  type="button"
                  className="role-fit__button role-fit__sample"
                  title={SAMPLE_ROLE_LABEL}
                  onClick={handleUseSample}
                  disabled={isLoading || importing || filesAreReading}
                  aria-busy={isLoading && runningSample ? true : undefined}
                >
                  {isLoading && runningSample ? (
                    <>
                      <LoaderCircle
                        className="role-fit__spinner"
                        aria-hidden="true"
                      />
                      Running sample…
                    </>
                  ) : (
                    'Run sample'
                  )}
                </button>
              </div>
              <div className="role-fit__editor">
                <div
                  id="role-panel-paste"
                  role="tabpanel"
                  aria-labelledby="role-tab-paste"
                  hidden={visibleMode !== 'paste'}
                >
                  <div className="role-fit__field-head">
                    <label htmlFor="role-fit-input">Role description</label>
                    <span
                      className="role-fit__count"
                      data-over={overCeiling}
                      title="Combined character count, including attachments"
                    >
                      {inputLength.toLocaleString()} /{' '}
                      {MAX_ROLE_LENGTH.toLocaleString()}
                    </span>
                  </div>
                  <textarea
                    ref={textareaRef}
                    id="role-fit-input"
                    name="role-description"
                    value={showingSample ? SAMPLE_ROLE_TEXT : roleText}
                    onChange={(event) =>
                      handleRoleTextChange(event.target.value)
                    }
                    placeholder="Paste the responsibilities and requirements, or drop a job link…"
                    aria-describedby={
                      fieldError
                        ? 'role-fit-input-error'
                        : isLoading
                          ? undefined
                          : 'role-fit-gate'
                    }
                    aria-invalid={fieldError ? true : undefined}
                    maxLength={MAX_ROLE_LENGTH}
                    disabled={isLoading}
                  />
                  {visibleMode === 'paste' && urlState.status === 'error' && (
                    <p className="role-fit__feedback" role="alert">
                      {urlState.message}
                    </p>
                  )}
                </div>
                <div
                  id="role-panel-url"
                  role="tabpanel"
                  aria-labelledby="role-tab-url"
                  hidden={visibleMode !== 'url'}
                >
                  <label htmlFor="role-fit-url">Job posting URL</label>
                  <input
                    id="role-fit-url"
                    type="url"
                    value={roleUrl}
                    inputMode="url"
                    onChange={(event) => {
                      setRoleUrl(event.target.value);
                      setUrlState({ status: 'idle' });
                    }}
                    placeholder="https://…"
                    spellCheck={false}
                    autoComplete="off"
                    aria-invalid={urlState.status === 'error' || undefined}
                    aria-describedby={
                      urlState.status === 'error'
                        ? 'role-fit-url-help role-fit-url-error'
                        : 'role-fit-url-help'
                    }
                    disabled={isLoading || importing}
                  />
                  <p className="role-fit__hint" id="role-fit-url-help">
                    Use a public link that opens without signing in.
                  </p>
                  {urlState.status === 'error' && (
                    <p
                      id="role-fit-url-error"
                      className="role-fit__feedback"
                      role="alert"
                    >
                      {urlState.message}
                    </p>
                  )}
                </div>
                <div
                  id="role-panel-file"
                  role="tabpanel"
                  aria-labelledby="role-tab-file"
                  hidden={visibleMode !== 'file'}
                >
                  <button
                    type="button"
                    className="role-fit__dropzone"
                    onClick={openFilePicker}
                    disabled={isLoading || roleFiles.length >= MAX_FILES}
                  >
                    <FileUp aria-hidden="true" />
                    <span>
                      Choose files{' '}
                      <span className="role-fit__drop-hint">
                        or drop them here
                      </span>
                    </span>
                    <small>
                      PDF, DOCX, TXT, or Markdown
                      <br />
                      Up to {MAX_FILES} files · {MAX_FILE_SIZE_LABEL} each
                    </small>
                  </button>
                </div>
              </div>

              <input
                hidden
                ref={fileInputRef}
                type="file"
                aria-label="Choose job description files"
                accept={ACCEPTED_FILE_TYPES}
                multiple
                onChange={handleFileInputChange}
                disabled={isLoading || roleFiles.length >= MAX_FILES}
              />

              {roleFiles.length > 0 && (
                <ul
                  className="role-fit__file-list"
                  data-draft-hidden={showingSample || undefined}
                  aria-label="Attached files"
                  aria-live="polite"
                >
                  {roleFiles.map((roleFile) => (
                    <li key={roleFile.id} className="role-fit__file-row">
                      {roleFile.status === 'reading' ? (
                        <LoaderCircle
                          className="role-fit__spinner"
                          aria-hidden="true"
                        />
                      ) : roleFile.status === 'ready' ? (
                        <Check aria-hidden="true" />
                      ) : (
                        <FileText aria-hidden="true" />
                      )}
                      <div>
                        <strong>{roleFile.file.name}</strong>
                        <small>
                          {roleFile.status === 'reading'
                            ? 'Reading locally…'
                            : roleFile.status === 'ready'
                              ? `${formatFileSize(roleFile.file.size)} · ${roleFile.text.trim().length.toLocaleString()} characters`
                              : roleFile.error}
                        </small>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveFile(roleFile.id)}
                        disabled={isLoading}
                        aria-label={`Remove ${roleFile.file.name}`}
                      >
                        <X aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {urlState.status === 'loaded' && (
                <p
                  className="role-fit__hint"
                  role="status"
                  data-draft-hidden={showingSample || undefined}
                >
                  {urlState.label}
                </p>
              )}
              {fieldError && (
                <p
                  id="role-fit-input-error"
                  className="role-fit__feedback"
                  role="alert"
                >
                  {fieldError}
                </p>
              )}
              {isDragActive && (
                <div className="role-fit__dropveil" aria-hidden="true">
                  <FileUp />
                  Drop to attach files
                </div>
              )}

              <div className="role-fit__form-footer">
                {requestState.status === 'loading' ? (
                  <WaitPlate
                    stage={requestState.stage}
                    label={requestState.label}
                    onCancel={handleCancel}
                  />
                ) : (
                  <div className="role-fit__submit-row">
                    <button
                      className="role-fit__button role-fit__submit"
                      type="submit"
                      disabled={
                        (inputMode === 'url' &&
                          (importing || !roleUrl.trim())) ||
                        (importingFromPaste && importing)
                      }
                      aria-disabled={
                        inputMode !== 'url' &&
                        !importingFromPaste &&
                        submitBlocked
                          ? true
                          : undefined
                      }
                      aria-busy={importing || filesAreReading || undefined}
                    >
                      {importing || filesAreReading ? (
                        <LoaderCircle
                          className="role-fit__spinner"
                          aria-hidden="true"
                        />
                      ) : null}
                      {inputMode === 'url' || importingFromPaste
                        ? importing
                          ? 'Importing posting…'
                          : 'Import posting'
                        : filesAreReading
                          ? 'Reading files…'
                          : 'Compare role'}
                      {!importing && !filesAreReading ? (
                        <ArrowRight aria-hidden="true" />
                      ) : null}
                    </button>
                    {importing ? (
                      <button
                        type="button"
                        className="role-fit__button wait-plate__cancel"
                        onClick={handleCancelImport}
                      >
                        Cancel
                      </button>
                    ) : null}
                    <p className="role-fit__gate" id="role-fit-gate">
                      {gateHint}
                    </p>
                  </div>
                )}
              </div>
            </form>
            <p className="role-fit__privacy">
              Files stay in your browser. Anthropic receives the role text. This
              site saves neither the text nor the comparison.
            </p>

            {requestState.status === 'error' && (
              <div
                ref={errorRef}
                tabIndex={-1}
                className="role-fit__error"
                role="alert"
              >
                <div>
                  <strong>Comparison incomplete</strong>
                  <p>{requestState.message}</p>
                </div>
                <div className="role-fit__error-actions">
                  <button
                    type="button"
                    className="role-fit__button role-fit__retry"
                    onClick={() =>
                      void compareRole(
                        runningSample ? SAMPLE_ROLE_TEXT : roleInput.trim()
                      )
                    }
                  >
                    Try again
                  </button>
                  <Link to="/resume">
                    Read Ahmed’s résumé <ArrowUpRight aria-hidden="true" />
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div
          ref={resultRef}
          className="role-fit__result"
          tabIndex={-1}
          aria-labelledby="fit-brief-title"
        >
          <div className="role-fit__result-sheet">
            <div className="role-fit__result-actions">
              <button
                className="role-fit__button"
                type="button"
                onClick={handleEdit}
              >
                {runningSample &&
                (roleText !== SAMPLE_ROLE_TEXT || roleFiles.length > 0)
                  ? 'Return to your role'
                  : 'Edit role'}
              </button>
              <button
                className="role-fit__button"
                type="button"
                onClick={handleReset}
              >
                Try another role
              </button>
            </div>
            <FitBriefView brief={requestState.brief} />
          </div>
        </div>
      )}
      {notice && (
        <p className="role-fit__notice" role="status">
          {notice}
        </p>
      )}
    </section>
  );
}
