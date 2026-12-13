import { useMutation } from '@tanstack/react-query';

import { TOKEN_CONFIG } from '@/shared/network/config';
import { API_LOGIN } from '@/shared/network/endpoints';
import { http } from '@/shared/network/http/http';

import type { LoginCredentials, LoginTokens } from './types';

function saveTokens(tokens: LoginTokens): void {
  localStorage.setItem(TOKEN_CONFIG.refreshTokenKey, tokens.refresh);
  localStorage.setItem(TOKEN_CONFIG.accessTokenKey, tokens.access);
  window.dispatchEvent(new Event('control-center:session-change'));
}

export function usePostLogin() {
  return useMutation({
    mutationFn: (credentials: LoginCredentials) =>
      http.post<LoginTokens>(API_LOGIN, credentials, { skipAuthRefresh: true }),
    onSuccess: (tokens) => saveTokens(tokens),
  });
}
