export interface FieldMetaLike {
  isTouched: boolean;
  errors?: unknown[];
}

/** First visible field error. Errors appear after the field is touched or the form is submitted. */
export function fieldError(meta: FieldMetaLike, submitted = false): string | undefined {
  const [first] = meta.errors ?? [];
  if ((!meta.isTouched && !submitted) || !first) return undefined;
  if (typeof first === "string") return first;
  return (first as { message?: string })?.message ?? "Invalid value";
}
