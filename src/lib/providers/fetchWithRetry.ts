interface FetchOptions extends RequestInit {
  timeoutMs?: number;
  retries?: number;
  backoffMs?: number;
}

export async function fetchWithRetry(
  url: string,
  options: FetchOptions = {}
): Promise<Response> {
  const {
    timeoutMs = 6000,
    retries = 2,
    backoffMs = 500,
    ...fetchInit
  } = options;

  let attempt = 0;
  let lastError: Error | null = null;

  while (attempt <= retries) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, {
        ...fetchInit,
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      if (response.ok) {
        return response;
      }

      // If server returned 4xx (except 429), don't retry as it's a client error
      if (response.status >= 400 && response.status < 500 && response.status !== 429) {
        const clientErr = new Error(`HTTP Error ${response.status}: ${response.statusText}`);
        throw Object.assign(clientErr, { noRetry: true });
      }

      throw new Error(`HTTP Error ${response.status}: ${response.statusText}`);
    } catch (err: unknown) {
      clearTimeout(timeoutId);
      if (err instanceof Error && 'noRetry' in err) {
        throw err;
      }
      const isAbort = (err as { name?: string })?.name === 'AbortError';
      lastError = isAbort ? new Error(`Request timed out after ${timeoutMs}ms`) : (err as Error);

      if (attempt < retries) {
        // Exponential backoff with jitter
        const delay = backoffMs * Math.pow(2, attempt) + Math.random() * 100;
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
      attempt++;
    }
  }

  throw lastError || new Error(`Failed to fetch from ${url}`);
}
