import { useMemo, useState } from "react";
import type { z } from "zod";
import { validateFields, type FieldErrors } from "@/lib/auth-validation";

/** Holds form values and shows a field's error once it was left or the form was submitted. */
export function useValidatedForm<K extends string>(schema: z.ZodType, initial: Record<K, string>) {
  const [values, setValues] = useState(initial);
  const [touched, setTouched] = useState<Partial<Record<K, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);
  const allErrors = useMemo(() => validateFields<K>(schema, values), [schema, values]);
  const visible: FieldErrors<K> = {};
  for (const key of Object.keys(values) as K[]) {
    if ((submitted || touched[key]) && allErrors[key]) visible[key] = allErrors[key];
  }
  return {
    values,
    errors: visible,
    field: (key: K) => ({
      name: key,
      value: values[key],
      error: visible[key],
      onChange: (e: React.ChangeEvent<HTMLInputElement>) => setValues((v) => ({ ...v, [key]: e.target.value })),
      onBlur: () => setTouched((t) => ({ ...t, [key]: true })),
    }),
    /** Marks the form as submitted; returns true when every field is valid. */
    check: () => {
      setSubmitted(true);
      return Object.keys(allErrors).length === 0;
    },
    touch: (key: K) => setTouched((t) => ({ ...t, [key]: true })),
    firstError: () => (Object.keys(values) as K[]).find((k) => allErrors[k]),
  };
}
