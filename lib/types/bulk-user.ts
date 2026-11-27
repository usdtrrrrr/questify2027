// lib/types/bulk-user.ts — Shared type definitions for bulk student creation API and UI

export interface BulkStudentInput {
  id?: string;
  displayName: string;
  username?: string;
  password?: string;
  loginCode?: string;
}

export interface BulkCreateRequest {
  students: BulkStudentInput[];
  groupId?: string | null;
  schoolName?: string;
  gradeLevel?: string;
}

export interface BulkStudentResultItem {
  id?: string;
  _id?: string;
  displayName: string;
  username: string;
  password?: string;
  loginCode?: string;
  email?: string;
  schoolName?: string;
  gradeLevel?: string;
  success: boolean;
  error?: string;
}

export interface BulkCreateResponse {
  success: boolean;
  results: BulkStudentResultItem[];
  createdCount: number;
  errorCount: number;
  error?: string;
}
