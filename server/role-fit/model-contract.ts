import { z } from 'zod';

const modelIdSchema = z
  .string()
  .min(1)
  .max(100)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

const priority = z.enum(['required', 'preferred', 'inferred']);

// The provider selects evidence on the same row as its excerpt. It never
// has to invent a key and repeat it across multiple lists.
export function selectionSchema(approvedClaimIds: string[]) {
  return z.strictObject({
    title: z.string().nullable(),
    company: z.string().nullable(),
    requirements: z
      .array(
        z.strictObject({
          sourceExcerpt: z.string(),
          priority,
          relationship: z.enum(['direct', 'adjacent', 'unknown']),
          claimIds: z.array(z.enum(approvedClaimIds)).max(3),
        })
      )
      .min(2)
      .max(6),
  });
}

export type FitSelection = z.infer<ReturnType<typeof selectionSchema>>;

export const modelFitBriefSchema = z.strictObject({
  role: z.strictObject({
    title: z.string().trim().min(1).max(160).nullable(),
    company: z.string().trim().min(1).max(160).nullable(),
    requirements: z
      .array(
        z.strictObject({
          id: modelIdSchema,
          sourceExcerpt: z.string().trim().min(8).max(280),
          priority,
        })
      )
      .min(2)
      .max(6),
  }),
  matches: z
    .array(
      z.strictObject({
        requirementId: modelIdSchema,
        relationship: z.enum(['direct', 'adjacent']),
        claimIds: z.array(modelIdSchema).min(1).max(3),
      })
    )
    .max(6),
  unknowns: z
    .array(
      z.strictObject({
        requirementId: modelIdSchema,
        reason: z.literal('no-public-evidence'),
      })
    )
    .max(6),
});

export type ModelFitBrief = z.infer<typeof modelFitBriefSchema>;
