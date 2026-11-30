export interface LoginRequest { email: string; password: string; }
export interface AuthResponse { accessToken: string; refreshToken?: string; expiresIn?: number; }
export interface User { email: string; displayName: string; }
