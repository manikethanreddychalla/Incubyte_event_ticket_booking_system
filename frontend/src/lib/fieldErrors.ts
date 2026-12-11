/**
 * Splits an API VALIDATION_ERROR message ("price: Too small; code: Required", or a whole-body
 * rule such as "minPrice must not exceed maxPrice") into per-field messages. Parts that name
 * no known field are returned as `other`.
 */
export function fieldErrorsFrom<K extends string>(message: string, fields: readonly K[]) {
  const byField: Partial<Record<K, string>> = {};
  const other: string[] = [];
  for (const part of message.split('; ')) {
    const friendly = part
      .replace(/^minPrice must not exceed maxPrice$/i, "Min price can't be more than max price")
      .replace(/^from must not be after to$/i, "From date can't be after to date");
    const prefixed = /^(\w+): (.+)$/.exec(part);
    const field = (prefixed?.[1] ?? part.split(' ')[0]) as K;
    if (fields.includes(field)) byField[field] = byField[field] ?? (prefixed ? prefixed[2] : friendly);
    else other.push(friendly);
  }
  return { byField, other };
}
