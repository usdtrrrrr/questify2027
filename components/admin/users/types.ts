export type UserStatus = 'active' | 'suspended' | 'inactive';

export interface UserItem {
  _id: string;
  email: string;
  username?: string;
  role: 'admin' | 'educator' | 'user';
  status?: UserStatus;
  displayName?: string;
  avatarInitials?: string;
  schoolName?: string;
  gradeLevel?: string;
  subjectSpecialty?: string;
  bio?: string;
  createdAt?: string | Date;
}
