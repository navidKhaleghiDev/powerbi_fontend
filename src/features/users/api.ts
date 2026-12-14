import { API_USERS, API_USERS_ID } from '@/shared/network/endpoints';
import { http } from '@/shared/network/http/http';

export const KEY_USERS = ['users'] as const;
export interface User {
  id: number;
  username: string;
  is_superuser: boolean;
  is_staff?: boolean;
}
export interface UserPage {
  count: number;
  next: string | null;
  previous: string | null;
  results: User[];
}
export interface UserInput {
  username?: string;
  password?: string;
  is_superuser?: boolean;
}
export function listUsers(page: number, signal?: AbortSignal): Promise<UserPage> {
  return http.get<UserPage>(API_USERS, { params: { page }, signal });
}
export function getUser(id: number, signal?: AbortSignal): Promise<User> {
  return http.get<User>(API_USERS_ID(id), { signal });
}
export function createUser(input: UserInput): Promise<User> {
  return http.post<User>(API_USERS, input);
}
export function updateUser(id: number, input: UserInput): Promise<User> {
  return http.patch<User>(API_USERS_ID(id), input);
}
