export const sanitizeInput = <T>(value: T): T => {
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeInput(item)) as unknown as T;
  }

  if (value !== null && typeof value === 'object' && !(value instanceof Date)) {
    const cleanObj: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      cleanObj[key] = sanitizeInput(val);
    }
    return cleanObj as T;
  }

  if (typeof value === 'string') {
    return value.replace(/\0/g, '') as unknown as T;
  }

  return value;
};
