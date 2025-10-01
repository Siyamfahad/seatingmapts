export interface User {
  id: number;
  name: string;
  email: string;
}

export interface CreateUserRequest {
  name: string;
  email: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface CacheStatsResponse {
  cacheStats: {
    hits: number;
    misses: number;
    currentSize: number;
    maxSize: number;
    averageResponseTime: number;
  };
  queueStats: {
    pending: number;
    processing: number;
    completed: number;
    failed: number;
    averageProcessingTime: number;
  };
  rateLimitStats: {
    totalClients: number;
    config: {
      maxRequests: number;
      windowMs: number;
      burstLimit: number;
      burstWindowMs: number;
    };
  };
}
