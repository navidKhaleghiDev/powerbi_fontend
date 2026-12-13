export interface UserProfile {
  id?: number;
  username?: string;
  email?: string;
  first_name?: string;
  last_name?: string;
  [field: string]: unknown;
}

export interface LoginCredentials {
  username: string;
  password: string;
}

export interface LoginTokens {
  access: string;
  refresh: string;
}
