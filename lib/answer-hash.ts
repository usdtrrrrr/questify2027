// lib/answer-hash.ts — Canonical normalization with Node.js crypto (server) and Web Crypto API (client)
import { normalizeQuestionType } from './question-types';

export const ANSWER_SALT = 'questify_salt_2026_v1';

/**
 * Canonically normalizes any answer structure (primitives, arrays, objects) into a stable deterministic string
 */
export function normalizeAnswerForHash(questionType: string, answer: unknown): string {
  if (answer === undefined || answer === null) {
    return '__EMPTY__';
  }

  const normType = normalizeQuestionType(questionType);

  switch (normType) {
    case 'single_choice': {
      if (Array.isArray(answer)) {
        return (answer[0] !== undefined && answer[0] !== null ? String(answer[0]) : '').trim();
      }
      return String(answer).trim();
    }

    case 'multiple_choice':
    case 'matching':
    case 'hotspot': {
      // Order-independent: sort items lexicographically
      if (!Array.isArray(answer)) {
        if (typeof answer === 'object') {
          return Object.keys(answer as any)
            .sort()
            .map(k => `${k}:${String((answer as any)[k]).trim()}`)
            .join(';;');
        }
        return String(answer).trim();
      }
      return answer
        .map(item => String(item).trim())
        .filter(Boolean)
        .sort()
        .join(';;');
    }

    case 'multiple_true_false':
    case 'matrix_choice': {
      if (typeof answer === 'object' && answer !== null && !Array.isArray(answer)) {
        return Object.entries(answer as Record<string, unknown>)
          .map(([k, v]) => `${k.trim()}:${String(v ?? '').trim()}`)
          .sort()
          .join(';;');
      }
      if (Array.isArray(answer)) {
        if (answer.length > 0 && typeof answer[0] === 'string' && answer[0].includes('|')) {
          return answer.map(item => String(item).trim()).sort().join(';;');
        }
        return answer.map(item => String(item).trim()).join(';;');
      }
      return String(answer ?? '').trim();
    }

    case 'ordering': {
      // Order-dependent: maintain exact position
      if (!Array.isArray(answer)) {
        return String(answer).trim();
      }
      return answer.map(item => String(item).trim()).join(';;');
    }

    case 'svg_coloring': {
      if (Array.isArray(answer)) {
        return answer.map(v => String(v).trim()).filter(Boolean).sort().join(';;');
      }
      if (typeof answer === 'object' && answer !== null) {
        const obj = answer as any;
        if (obj.pathColors && typeof obj.pathColors === 'object') {
          return Object.entries(obj.pathColors)
            .filter(([_, col]) => {
              const c = String(col || '').trim().toLowerCase();
              return c && c !== '#ffffff' && c !== 'white' && c !== 'transparent';
            })
            .map(([id, _]) => id.trim())
            .sort()
            .join(';;');
        }
      }
      return String(answer).trim();
    }

    case 'drag_drop_classification': {
      if (typeof answer === 'object' && answer !== null && !Array.isArray(answer)) {
        return Object.entries(answer as Record<string, string>)
          .map(([itemId, zoneId]) => `${itemId.trim()}->${String(zoneId).trim()}`)
          .sort()
          .join(';;');
      }
      if (Array.isArray(answer)) {
        return answer.map(item => String(item).trim()).sort().join(';;');
      }
      return String(answer).trim();
    }

    default: {
      if (Array.isArray(answer)) {
        return answer.map(item => String(item).trim()).sort().join(';;');
      }
      if (typeof answer === 'object' && answer !== null) {
        return Object.entries(answer as Record<string, any>)
          .map(([k, v]) => `${k}:${String(v).trim()}`)
          .sort()
          .join(';;');
      }
      return String(answer).trim();
    }
  }
}

/**
 * Server-side SHA-256 hash calculation using Node.js crypto module (synchronous)
 */
export function computeAnswerHashServer(questionType: string, answer: unknown): string {
  const normalized = normalizeAnswerForHash(questionType, answer);
  const payload = `${normalized}::${ANSWER_SALT}`;

  // Safe runtime access to Node's crypto module in server environments
  let nodeCrypto: any = null;
  if (typeof window === 'undefined') {
    try {
      nodeCrypto = require('crypto');
    } catch {
      nodeCrypto = null;
    }
  }

  if (nodeCrypto && typeof nodeCrypto.createHash === 'function') {
    return nodeCrypto.createHash('sha256').update(payload).digest('hex');
  }

  throw new Error('Node crypto module is not available in the current environment');
}

/**
 * Server-side default alias for computeAnswerHashServer
 */
export const computeAnswerHash = computeAnswerHashServer;

/**
 * Client-side SHA-256 hash calculation using standard Web Crypto API (crypto.subtle.digest)
 */
export async function computeAnswerHashClient(questionType: string, answer: unknown): Promise<string> {
  const normalized = normalizeAnswerForHash(questionType, answer);
  const payload = `${normalized}::${ANSWER_SALT}`;

  const encoder = new TextEncoder();
  const data = encoder.encode(payload);

  const subtle =
    typeof window !== 'undefined' && window.crypto && window.crypto.subtle
      ? window.crypto.subtle
      : globalThis.crypto?.subtle;

  if (!subtle) {
    throw new Error('Web Crypto API (crypto.subtle) is not available in the current environment');
  }

  const hashBuffer = await subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}
