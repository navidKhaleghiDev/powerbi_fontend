const MAX_ERROR_DEPTH = 100;

// Technical depth : what is the use case of this in our application in the network layer

export const messageFromErrorBody = (body: unknown, depth = 0): string | null => {
  if (depth > MAX_ERROR_DEPTH) return null;
  if (typeof body === 'string') {
    const message = body.trim();
    if (/^<(?:!doctype\s+html|html\b)/i.test(message)) return null;
    return message || null;
  }
  if (Array.isArray(body)) {
    const messages = body
      .map((item) => messageFromErrorBody(item, depth + 1))
      .filter((message): message is string => Boolean(message));
    return messages.length ? messages.join(' · ') : null;
  }
  if (!body || typeof body !== 'object') return null;

  const record = body as Record<string, unknown>;
  for (const key of ['detail', 'message', 'error', 'errors', 'msg', 'non_field_errors']) {
    if (key in record) {
      const message = messageFromErrorBody(record[key], depth + 1);
      if (message) return message;
    }
  }

  const fields = Object.entries(record).flatMap(([field, value]) => {
    const message = messageFromErrorBody(value, depth + 1);
    return message ? [`${field}: ${message}`] : [];
  });
  return fields.length ? fields.join(' · ') : null;
};
