import { z } from 'zod';

export const caseStatuses = ['open', 'pending', 'closed'] as const;
export const casePriorities = ['low', 'medium', 'high'] as const;

export const caseStatusSchema = z.enum(caseStatuses);
export const casePrioritySchema = z.enum(casePriorities);

export const caseIdSchema = z.string().regex(/^CASE-\d{4}$/);

export const caseFieldsSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(120),
  status: caseStatusSchema,
  priority: casePrioritySchema,
  assignee: z.string().trim().min(1, 'Assignee is required').max(60),
  description: z.string().max(2000),
});

export const caseSchema = caseFieldsSchema.extend({
  id: caseIdSchema,
  openedOn: z.iso.date(),
  version: z.number().int().nonnegative(),
});

export const caseListSchema = z.array(caseSchema);

export const createCaseSchema = caseFieldsSchema;

export const updateCaseSchema = caseFieldsSchema.extend({
  version: z.number().int().nonnegative(),
});

export const caseListQuerySchema = z.object({
  status: caseStatusSchema.optional(),
  q: z.string().trim().optional(),
});

export type CaseStatus = z.infer<typeof caseStatusSchema>;
export type CasePriority = z.infer<typeof casePrioritySchema>;
export type CaseFields = z.infer<typeof caseFieldsSchema>;
export type Case = z.infer<typeof caseSchema>;
export type CreateCase = z.infer<typeof createCaseSchema>;
export type UpdateCase = z.infer<typeof updateCaseSchema>;
export type CaseListQuery = z.infer<typeof caseListQuerySchema>;
