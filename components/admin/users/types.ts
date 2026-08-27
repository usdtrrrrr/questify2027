export interface UserItem {
  _id: string;
  email: string;
  role: 'admin' | 'educator' | 'user';
  createdAt?: string | Date;
}
