import { TextField, type TextFieldProps } from '@mui/material';
import { Controller, type Control, type FieldPath, type FieldValues } from 'react-hook-form';

interface BaseFieldProps<T extends FieldValues> {
  control: Control<T>;
  name: FieldPath<T>;
  label: string;
  readOnly?: boolean;
  required?: boolean;
}

export interface FormTextFieldProps<T extends FieldValues> extends BaseFieldProps<T> {
  multiline?: boolean;
  minRows?: number;
  inputProps?: TextFieldProps['slotProps'];
}

export function FormTextField<T extends FieldValues>({ control, name, label, readOnly, required, multiline, minRows }: FormTextFieldProps<T>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <TextField
          {...field}
          value={field.value ?? ''}
          inputRef={field.ref}
          label={label}
          required={required}
          multiline={multiline}
          minRows={minRows}
          error={fieldState.invalid}
          helperText={fieldState.error?.message}
          slotProps={{ input: { readOnly } }}
        />
      )}
    />
  );
}

export interface SelectOption<V extends string> {
  value: V;
  label: string;
}

export interface FormSelectFieldProps<T extends FieldValues, V extends string> extends BaseFieldProps<T> {
  options: readonly SelectOption<V>[];
}

export function FormSelectField<T extends FieldValues, V extends string>({
  control,
  name,
  label,
  readOnly,
  required,
  options,
}: FormSelectFieldProps<T, V>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <TextField
          {...field}
          select
          inputRef={field.ref}
          label={label}
          required={required}
          disabled={readOnly}
          error={fieldState.invalid}
          helperText={fieldState.error?.message}
          slotProps={{ select: { native: true }, inputLabel: { shrink: true } }}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </TextField>
      )}
    />
  );
}
