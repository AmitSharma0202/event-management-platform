export interface OrganizationProfile {
  id: number;
  name: string;
  email: string;
  phone: string;
  logoUrl?: string | null;
  description?: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  organization: OrganizationProfile;
}

export interface LoginRequest {
  email: string;
  password: string;
}
