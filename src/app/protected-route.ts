import { redirect } from '@tanstack/react-router';

import { hasAccessToken } from '@/features/auth/api/auth-api';

export const requireSession = () => {
  // TanStack Router uses thrown redirects to stop loading a protected route.
  // eslint-disable-next-line @typescript-eslint/only-throw-error
  if (!hasAccessToken()) throw redirect({ to: '/login', replace: true });
};
