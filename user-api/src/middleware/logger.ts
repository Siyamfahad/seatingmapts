import { Request, Response, NextFunction } from 'express';

interface LogEntry {
  timestamp: string;
  method: string;
  url: string;
  statusCode: number;
  responseTime: number;
  userAgent?: string;
  ip: string;
}

export class Logger {
  private logs: LogEntry[] = [];
  private maxLogs: number = 1000;

  middleware() {
    return (req: Request, res: Response, next: NextFunction): void => {
      const startTime = Date.now();
      const originalSend = res.send;
      const logger = this;

      res.send = function(body: any) {
        const responseTime = Date.now() - startTime;
        
        const logEntry: LogEntry = {
          timestamp: new Date().toISOString(),
          method: req.method,
          url: req.url,
          statusCode: res.statusCode,
          responseTime,
          userAgent: req.get('User-Agent'),
          ip: req.ip || req.connection.remoteAddress || 'unknown',
        };

        logger.addLog(logEntry);

        const statusColor = logger.getStatusColor(res.statusCode);
        console.log(
          `${logEntry.timestamp} ${statusColor}${req.method}${logger.resetColor()} ${req.url} ${statusColor}${res.statusCode}${logger.resetColor()} ${responseTime}ms`
        );

        return originalSend.call(this, body);
      };

      next();
    };
  }

  private addLog(entry: LogEntry): void {
    this.logs.push(entry);
    
    if (this.logs.length > this.maxLogs) {
      this.logs.shift();
    }
  }

  private getStatusColor(statusCode: number): string {
    if (statusCode >= 200 && statusCode < 300) return '\x1b[32m';
    if (statusCode >= 300 && statusCode < 400) return '\x1b[33m';
    if (statusCode >= 400 && statusCode < 500) return '\x1b[31m';
    if (statusCode >= 500) return '\x1b[35m';
    return '\x1b[0m';
  }

  private resetColor(): string {
    return '\x1b[0m';
  }

  getLogs(limit?: number): LogEntry[] {
    if (limit) {
      return this.logs.slice(-limit);
    }
    return [...this.logs];
  }

  getStats(): {
    totalRequests: number;
    averageResponseTime: number;
    statusCodeDistribution: Record<string, number>;
    topEndpoints: Array<{ endpoint: string; count: number }>;
  } {
    const totalRequests = this.logs.length;
    
    if (totalRequests === 0) {
      return {
        totalRequests: 0,
        averageResponseTime: 0,
        statusCodeDistribution: {},
        topEndpoints: [],
      };
    }

    const totalResponseTime = this.logs.reduce((sum, log) => sum + log.responseTime, 0);
    const averageResponseTime = totalResponseTime / totalRequests;

    const statusCodeDistribution: Record<string, number> = {};
    this.logs.forEach(log => {
      const statusRange = `${Math.floor(log.statusCode / 100)}xx`;
      statusCodeDistribution[statusRange] = (statusCodeDistribution[statusRange] || 0) + 1;
    });

    const endpointCounts: Record<string, number> = {};
    this.logs.forEach(log => {
      const endpoint = `${log.method} ${log.url}`;
      endpointCounts[endpoint] = (endpointCounts[endpoint] || 0) + 1;
    });

    const topEndpoints = Object.entries(endpointCounts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 10)
      .map(([endpoint, count]) => ({ endpoint, count }));

    return {
      totalRequests,
      averageResponseTime: Math.round(averageResponseTime * 100) / 100,
      statusCodeDistribution,
      topEndpoints,
    };
  }

  clear(): void {
    this.logs = [];
  }
}
