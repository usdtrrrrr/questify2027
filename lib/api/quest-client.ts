// lib/api/quest-client.ts — Unified API client methods for quest start, update, and submission
export interface StartQuestParams {
  testId: string;
  mode: 'train' | 'test' | 'perfect';
  code?: string | null;
  guestName?: string | null;
  guestSessionId?: string | null;
  preview?: boolean | null;
}

export interface StartQuestResponse {
  success: boolean;
  attemptId: string;
  attempt?: {
    startedAt?: string | Date;
  };
  startedAt?: string | Date;
  error?: string;
  code?: string;
}

export async function startQuestAttempt(params: StartQuestParams): Promise<StartQuestResponse> {
  const { testId, mode, code, guestName, guestSessionId, preview } = params;

  let res: Response | null = null;
  let attempts = 0;
  while (attempts < 2 && !res) {
    try {
      attempts++;
      res = await fetch('/api/quest/start', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          testId,
          levelId: testId,
          mode,
          code: code || null,
          guestName: guestName || null,
          guestSessionId: guestSessionId || null,
          preview: preview || undefined
        })
      });
    } catch (err: any) {
      if (attempts < 2) {
        await new Promise(r => setTimeout(r, 600));
        continue;
      }
      throw err;
    }
  }

  if (!res) {
    throw new Error('Network error: Unable to contact server. Please retry.');
  }

  let data: any = {};
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      data = await res.json();
    } catch {
      data = {};
    }
  } else {
    const text = await res.text();
    const cleanMsg = text && !text.trim().startsWith('<') ? text : `Request failed with status ${res.status}`;
    throw new Error(cleanMsg);
  }

  if (!res.ok || !data.success) {
    const error: any = new Error(data.error || `Server returned status ${res.status}`);
    error.code = data.code;
    throw error;
  }

  return data as StartQuestResponse;
}

export async function patchQuestAttempt(attemptId: string, payload: Record<string, any>): Promise<void> {
  await fetch(`/api/quest/attempts/${encodeURIComponent(attemptId)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
}
