import { useQuery } from '@tanstack/react-query';

import { TOKEN_CONFIG } from '@/shared/network/config';
import { API_USERS_PROFILE } from '@/shared/network/endpoints';
import { http } from '@/shared/network/http/http';

import type { UserProfile } from './types';

export const KEY_USER_PROFILE = ['user-profile'] as const;

export function getUserProfile(signal?: AbortSignal): Promise<UserProfile> {
  return http.get<UserProfile>(API_USERS_PROFILE, { signal });
}

export function useGetUserProfile(enabled = true) {
  return useQuery({
    queryKey: KEY_USER_PROFILE,
    queryFn: ({ signal }) => getUserProfile(signal),
    enabled: enabled && Boolean(localStorage.getItem(TOKEN_CONFIG.accessTokenKey)),
    retry: false,
  });
}
