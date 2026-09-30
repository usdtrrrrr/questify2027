'use client';

import { GradeResult } from '@/lib/grading';

export interface ExtendedGradeResult extends GradeResult {
  _id?: string;
  testId?: string;
  testTitle?: string;
  userName?: string;
  startedAt?: string | Date | null;
  submittedAt?: string | Date | null;
  totalTimeSeconds?: number;
  mode?: 'test' | 'train' | 'perfect' | string;
}
