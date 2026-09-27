// lib/answer-hash.ts — Canonical normalization & synchronous SHA-256 hashing for instant client-side grading
import { normalizeQuestionType } from './question-types';

export const ANSWER_SALT = 'questify_salt_2026_v1';

/**
 * Pure TypeScript synchronous SHA-256 implementation for zero-latency cross-platform hashing
 */
function sha256Sync(ascii: string): string {
  function rightRotate(value: number, amount: number): number {
    return (value >>> amount) | (value << (32 - amount));
  }

  const mathPow = Math.pow;
  const maxWord = mathPow(2, 32);
  let lengthProperty = 'length';
  let i = 0;
  let j = 0;

  let result = '';
  const words: number[] = [];
  const asciiBitLength = ascii[lengthProperty as any] * 8;

  const hash: number[] = [];
  const k: number[] = [];
  let primeCounter = 0;

  const isComposite: Record<number, boolean> = {};
  for (let candidate = 2; primeCounter < 64; candidate++) {
    if (!isComposite[candidate]) {
      for (i = 0; i < 300; i += candidate) {
        isComposite[i] = true;
      }
      hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0;
      k[primeCounter++] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
    }
  }

  ascii += '\x80';
  while ((ascii[lengthProperty as any] % 64) - 56) ascii += '\x00';
  for (i = 0; i < ascii[lengthProperty as any]; i++) {
    j = ascii.charCodeAt(i);
    if (j >> 8) return '';
    words[i >> 2] |= j << (((3 - i) % 4) * 8);
  }
  words[words[lengthProperty as any]] = (asciiBitLength / maxWord) | 0;
  words[words[lengthProperty as any]] = asciiBitLength;

  for (j = 0; j < words[lengthProperty as any]; ) {
    const w = words.slice(j, (j += 16));
    const oldHash = hash.slice(0);

    for (i = 0; i < 64; i++) {
      const w15 = w[i - 15];
      const w2 = w[i - 2];

      const s0 = rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3);
      const s1 = rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10);
      w[i] =
        i < 16
          ? w[i]
          : (w[i - 16] + s0 + w[i - 7] + s1) | 0;

      const s1h = rightRotate(hash[4], 6) ^ rightRotate(hash[4], 11) ^ rightRotate(hash[4], 25);
      const ch = (hash[4] & hash[5]) ^ (~hash[4] & hash[6]);
      const temp1 = (hash[7] + s1h + ch + k[i] + w[i]) | 0;
      const s0h = rightRotate(hash[0], 2) ^ rightRotate(hash[0], 13) ^ rightRotate(hash[0], 22);
      const maj = (hash[0] & hash[1]) ^ (hash[0] & hash[2]) ^ (hash[1] & hash[2]);
      const temp2 = (s0h + maj) | 0;

      hash[7] = hash[6];
      hash[6] = hash[5];
      hash[5] = hash[4];
      hash[4] = (hash[3] + temp1) | 0;
      hash[3] = hash[2];
      hash[2] = hash[1];
      hash[1] = hash[0];
      hash[0] = (temp1 + temp2) | 0;
    }

    for (i = 0; i < 8; i++) {
      hash[i] = (hash[i] + oldHash[i]) | 0;
    }
  }

  for (i = 0; i < 8; i++) {
    for (j = 3; j >= 0; j--) {
      const b = (hash[i] >> (8 * j)) & 255;
      result += (b < 16 ? '0' : '') + b.toString(16);
    }
  }
  return result;
}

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
    case 'matrix_choice':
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
 * Computes deterministic SHA-256 hash of the normalized answer combined with server salt
 */
export function computeAnswerHash(questionType: string, answer: unknown): string {
  const normalized = normalizeAnswerForHash(questionType, answer);
  const payload = `${normalized}::${ANSWER_SALT}`;
  return sha256Sync(payload);
}
