import { useQuery } from '@tanstack/react-query';

import { hasAccessToken } from '@/features/auth/api/auth-api';
import { getUserProfile } from '@/features/auth/api/profile-api';

export const userProfileQueryKey = ['user-profile'] as const;

export const useUserProfile = (enabled = true) =>
  useQuery({
    queryKey: userProfileQueryKey,
    queryFn: ({ signal }) => getUserProfile(signal),
    enabled: enabled && hasAccessToken(),
    retry: false,
  });
