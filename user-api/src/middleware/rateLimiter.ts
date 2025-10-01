import { Request, Response, NextFunction } from 'express';

interface RateLimitEntry {
  requests: number[];
  burstRequests: number[];
}

interface RateLimitConfig {
  maxRequests: number;
  windowMs: number;
  burstLimit: number;
  burstWindowMs: number;
  message: string;
  statusCode: number;
}

export class RateLimiter {
  private clients: Map<string, RateLimitEntry>;
  private config: RateLimitConfig;
  private cleanupInterval: NodeJS.Timeout;

  constructor(config: Partial<RateLimitConfig> = {}) {
    this.clients = new Map();
    this.config = {
      maxRequests: 10,
      windowMs: 60 * 1000,
      burstLimit: 5,
      burstWindowMs: 10 * 1000,
      message: 'Too many requests, please try again later.',
      statusCode: 429,
      ...config,
    };

    this.cleanupInterval = setInterval(() => {
      this.cleanup();
    }, 60000);
  }

  private getClientKey(req: Request): string {
    return req.ip || req.connection.remoteAddress || 'unknown';
  }

  private cleanup(): void {
    const now = Date.now();
    
    for (const [clientKey, entry] of this.clients.entries()) {
      entry.requests = entry.requests.filter(
        timestamp => now - timestamp < this.config.windowMs
      );
      
      entry.burstRequests = entry.burstRequests.filter(
        timestamp => now - timestamp < this.config.burstWindowMs
      );

      if (entry.requests.length === 0 && entry.burstRequests.length === 0) {
        this.clients.delete(clientKey);
      }
    }
  }

  private isRateLimited(clientKey: string): { limited: boolean; reason?: string } {
    const now = Date.now();
    const entry = this.clients.get(clientKey);

    if (!entry) {
      return { limited: false };
    }

    entry.requests = entry.requests.filter(
      timestamp => now - timestamp < this.config.windowMs
    );
    
    entry.burstRequests = entry.burstRequests.filter(
      timestamp => now - timestamp < this.config.burstWindowMs
    );

    if (entry.burstRequests.length >= this.config.burstLimit) {
      return { 
        limited: true, 
        reason: `Burst limit exceeded: ${this.config.burstLimit} requests in ${this.config.burstWindowMs / 1000} seconds` 
      };
    }

    if (entry.requests.length >= this.config.maxRequests) {
      return { 
        limited: true, 
        reason: `Rate limit exceeded: ${this.config.maxRequests} requests per ${this.config.windowMs / 1000} seconds` 
      };
    }

    return { limited: false };
  }

  private addRequest(clientKey: string): void {
    const now = Date.now();
    
    if (!this.clients.has(clientKey)) {
      this.clients.set(clientKey, {
        requests: [],
        burstRequests: [],
      });
    }

    const entry = this.clients.get(clientKey)!;
    entry.requests.push(now);
    entry.burstRequests.push(now);
  }

  middleware() {
    return (req: Request, res: Response, next: NextFunction): void => {
      const clientKey = this.getClientKey(req);
      const { limited, reason } = this.isRateLimited(clientKey);

      if (limited) {
        res.status(this.config.statusCode).json({
          error: 'Rate limit exceeded',
          message: this.config.message,
          reason,
          retryAfter: Math.ceil(this.config.windowMs / 1000),
        });
        return;
      }

      this.addRequest(clientKey);

      const entry = this.clients.get(clientKey)!;
      const remaining = Math.max(0, this.config.maxRequests - entry.requests.length);
      const resetTime = Math.ceil((Date.now() + this.config.windowMs) / 1000);

      res.setHeader('X-RateLimit-Limit', this.config.maxRequests);
      res.setHeader('X-RateLimit-Remaining', remaining);
      res.setHeader('X-RateLimit-Reset', resetTime);
      res.setHeader('X-RateLimit-Burst-Limit', this.config.burstLimit);
      res.setHeader('X-RateLimit-Burst-Remaining', 
        Math.max(0, this.config.burstLimit - entry.burstRequests.length));

      next();
    };
  }

  getStats(): { totalClients: number; config: RateLimitConfig } {
    return {
      totalClients: this.clients.size,
      config: this.config,
    };
  }

  reset(clientKey?: string): void {
    if (clientKey) {
      this.clients.delete(clientKey);
    } else {
      this.clients.clear();
    }
  }

  destroy(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
    }
    this.clients.clear();
  }
}
