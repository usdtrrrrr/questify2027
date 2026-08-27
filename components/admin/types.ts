export interface AdminRecentSubmission {
  id: string;
  user: string;
  testTitle: string;
  totalScore: number;
  maxPossibleScore: number;
  scorePct: number;
  isPassed: boolean;
  mode: string;
  submittedAt: Date | string;
}

export interface AdminActivityEvent {
  id: string;
  type: 'submission' | 'test' | 'user';
  title: string;
  subtitle: string;
  timestamp: Date | string;
  badgeText: string;
  badgeColor: string;
}
