// lib/db/indexes.ts — Database indexes setup and enforcement for Questify
import { Db } from 'mongodb';

export interface IndexCreationResult {
  accessCodeIndex: boolean;
  passcodeIndex: boolean;
  duplicateWarning?: string;
  error?: string;
}

/**
 * Ensures unique partial indexes on accessCode and passcode fields in the tests collection.
 * Documents with empty string, null, or missing passcode/accessCode are omitted from the unique constraint.
 */
export async function ensureTestIndexes(db: Db): Promise<IndexCreationResult> {
  const result: IndexCreationResult = {
    accessCodeIndex: false,
    passcodeIndex: false
  };

  try {
    // 1. Unique index on `accessCode` (partial: only documents where accessCode is a non-empty string)
    try {
      await db.collection('tests').createIndex(
        { accessCode: 1 },
        {
          unique: true,
          name: 'unique_access_code_idx',
          partialFilterExpression: {
            accessCode: { $type: 'string', $gt: '' }
          }
        }
      );
      result.accessCodeIndex = true;
    } catch (idxErr: any) {
      if (idxErr.code === 11000 || idxErr.codeName === 'DuplicateKey') {
        const warning = `[MongoDB] Unique index on accessCode could not be built because duplicate keys exist in collection 'tests'. Please resolve duplicates to enable index enforcement.`;
        result.duplicateWarning = warning;
      } else {
        console.warn('[MongoDB] Notice creating accessCode index:', idxErr.message);
      }
    }

    // 2. Unique index on `passcode` (partial: only documents where passcode is a non-empty string)
    try {
      await db.collection('tests').createIndex(
        { passcode: 1 },
        {
          unique: true,
          name: 'unique_passcode_idx',
          partialFilterExpression: {
            passcode: { $type: 'string', $gt: '' }
          }
        }
      );
      result.passcodeIndex = true;
    } catch (idxErr: any) {
      if (idxErr.code === 11000 || idxErr.codeName === 'DuplicateKey') {
        const warning = `[MongoDB] Unique index on passcode could not be built because duplicate keys exist in collection 'tests'.`;
        result.duplicateWarning = (result.duplicateWarning ? result.duplicateWarning + ' ' : '') + warning;
      }
    }
  } catch (error: any) {
    result.error = error?.message || 'Error configuring database indexes';
  }

  return result;
}
