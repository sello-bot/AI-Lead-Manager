export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: 'ADMIN' | 'SALES_MANAGER' | 'SALES_REP' | 'VIEWER';
  isActive: boolean;
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface Lead {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  company?: string;
  jobTitle?: string;
  source: 'WEB_FORM' | 'API' | 'CSV_IMPORT' | 'MANUAL' | 'REFERRAL';
  status: 'NEW' | 'CONTACTED' | 'QUALIFIED' | 'PROPOSAL' | 'NEGOTIATION' | 'WON' | 'LOST' | 'UNQUALIFIED';
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  aiScore?: number;
  aiSummary?: string;
  enrichedData?: any;
  sentiment?: string;
  assignedToId?: string;
  isEnriched: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface Activity {
  id: string;
  leadId: string;
  userId?: string;
  type: string;
  description: string;
  metadata?: any;
  createdAt: Date;
}

export interface ApiResponse<T = any> {
  message?: string;
  data?: T;
  error?: string;
  details?: any;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface TokenPayload {
  userId: string;
  email: string;
  role: string;
}

export interface JWTTokens {
  accessToken: string;
  refreshToken: string;
}