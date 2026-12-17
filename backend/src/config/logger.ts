const formatMeta = (meta: unknown): unknown => {
  if (meta instanceof Error) {
    return { message: meta.message, stack: meta.stack };
  }
  return meta;
};

export const logger = {
  info: (message: string, meta?: unknown) => {
    const timestamp = new Date().toISOString();
    if (meta !== undefined) {
      console.log(`[${timestamp}] INFO: ${message}`, formatMeta(meta));
    } else {
      console.log(`[${timestamp}] INFO: ${message}`);
    }
  },
  warn: (message: string, meta?: unknown) => {
    const timestamp = new Date().toISOString();
    if (meta !== undefined) {
      console.warn(`[${timestamp}] WARN: ${message}`, formatMeta(meta));
    } else {
      console.warn(`[${timestamp}] WARN: ${message}`);
    }
  },
  error: (message: string, meta?: unknown) => {
    const timestamp = new Date().toISOString();
    if (meta !== undefined) {
      console.error(`[${timestamp}] ERROR: ${message}`, formatMeta(meta));
    } else {
      console.error(`[${timestamp}] ERROR: ${message}`);
    }
  },
};
