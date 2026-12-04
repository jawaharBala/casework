import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, type FieldValues, type Path, type Resolver, type UseFormReturn } from 'react-hook-form';
import type { z } from 'zod';
import { isApiError } from '../api';

export function useEntityForm<S extends z.ZodObject>(
  schema: S,
  values: z.infer<S> | undefined,
): UseFormReturn<z.infer<S> & FieldValues> {
  return useForm<z.infer<S> & FieldValues>({
    resolver: zodResolver(schema as never) as unknown as Resolver<z.infer<S> & FieldValues>,
    values,
    mode: 'onBlur',
  });
}

export function applyServerErrors<T extends FieldValues>(form: UseFormReturn<T>, error: unknown): boolean {
  if (!isApiError(error, 'VALIDATION_FAILED')) return false;
  let applied = false;
  for (const detail of error.details) {
    if (detail.path === '') continue;
    form.setError(detail.path as Path<T>, { type: 'server', message: detail.message });
    applied = true;
  }
  if (!applied) form.setError('root.server' as Path<T>, { type: 'server', message: error.message });
  return true;
}
