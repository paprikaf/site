import { z } from 'zod';
import { readBoundedBody } from './body.js';

import {
  MAX_ROLE_TEXT_LENGTH,
  MIN_ROLE_TEXT_LENGTH,
  sanitizeRoleText,
} from '../../src/features/role-fit/role-text.js';

export {
  htmlTagPattern,
  MAX_ROLE_TEXT_LENGTH,
  MIN_ROLE_TEXT_LENGTH,
  sanitizeRoleText,
  stripHtmlCommentsAndBlocks,
} from '../../src/features/role-fit/role-text.js';

export const MAX_REQUEST_BODY_BYTES = 50_176;

const fitRequestSchema = z.strictObject({
  input: z.strictObject({
    type: z.literal('text'),
    text: z.string(),
  }),
});

export type ValidatedFitRequest = {
  input: {
    type: 'text';
    text: string;
  };
};

export class FitValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'FitValidationError';
  }
}

export function validateFitRequestPayload(
  payload: unknown
): ValidatedFitRequest {
  const parsed = fitRequestSchema.safeParse(payload);
  if (!parsed.success) {
    throw new FitValidationError('Submit a pasted role description as text.');
  }

  const text = sanitizeRoleText(parsed.data.input.text);

  if (text.length < MIN_ROLE_TEXT_LENGTH) {
    throw new FitValidationError(
      `The role description must contain at least ${MIN_ROLE_TEXT_LENGTH} characters.`
    );
  }

  if (text.length > MAX_ROLE_TEXT_LENGTH) {
    throw new FitValidationError(
      `The role description must contain no more than ${MAX_ROLE_TEXT_LENGTH} characters.`
    );
  }

  return { input: { type: 'text', text } };
}

export async function readAndValidateFitRequest(
  request: Request
): Promise<ValidatedFitRequest> {
  const contentType = request.headers.get('content-type')?.toLowerCase() ?? '';
  if (!contentType.startsWith('application/json')) {
    throw new FitValidationError('Use an application/json request body.');
  }

  const body = await readBoundedBody(request, MAX_REQUEST_BODY_BYTES);
  if (body === null) {
    throw new FitValidationError('The request body is too large.');
  }

  let payload: unknown;
  try {
    payload = JSON.parse(body) as unknown;
  } catch {
    throw new FitValidationError('The request body must contain valid JSON.');
  }

  return validateFitRequestPayload(payload);
}

export function isSameOriginRequest(request: Request): boolean {
  const originHeader = request.headers.get('origin');
  if (!originHeader || originHeader === 'null') {
    return false;
  }

  try {
    const parsed = new URL(originHeader);
    return (
      parsed.origin === originHeader &&
      parsed.origin === new URL(request.url).origin
    );
  } catch {
    return false;
  }
}
