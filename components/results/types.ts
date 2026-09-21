'use client';

import { GradeResult } from '@/lib/grading';

export interface ExtendedGradeResult extends GradeResult {
  _id?: string;
  testId?: string;
  submittedAt?: string | Date;
}
