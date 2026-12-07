import "server-only";

const requests = new Map<string, { count: number; resetsAt: number }>();

export function isRateLimited(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  for (const [entryKey, value] of requests) {
    if (value.resetsAt <= now) requests.delete(entryKey);
  }

  const current = requests.get(key);
  if (!current || current.resetsAt <= now) {
    if (requests.size >= 10_000) {
      const oldestRequest = requests.keys().next().value;
      if (oldestRequest) requests.delete(oldestRequest);
    }
    requests.set(key, { count: 1, resetsAt: now + windowMs });
    return false;
  }

  current.count += 1;
  return current.count > limit;
}

export function getClientAddress(request: Request) {
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}
