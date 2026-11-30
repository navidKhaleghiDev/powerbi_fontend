import { API_USERS_PROFILE } from '@/shared/network/endpoints';
import { http } from '@/shared/network/http/http';

export interface UserProfile {
  id?: number;
  username?: string;
  email?: string;
  first_name?: string;
  last_name?: string;
  [field: string]: unknown;
}

export const getUserProfile = (signal?: AbortSignal): Promise<UserProfile> =>
  http.get<UserProfile>(API_USERS_PROFILE, { signal });
