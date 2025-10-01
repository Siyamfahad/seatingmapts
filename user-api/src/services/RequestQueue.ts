interface QueueItem<T> {
  id: string;
  resolve: (value: T) => void;
  reject: (error: Error) => void;
  timestamp: number;
}

interface QueueStats {
  pending: number;
  processing: number;
  completed: number;
  failed: number;
  averageProcessingTime: number;
}

export class RequestQueue<T> {
  protected queue: QueueItem<T>[];
  protected processing: Set<string>;
  protected stats: QueueStats;
  private processingTimes: number[];
  private maxConcurrent: number;

  constructor(maxConcurrent: number = 5) {
    this.queue = [];
    this.processing = new Set();
    this.maxConcurrent = maxConcurrent;
    this.stats = {
      pending: 0,
      processing: 0,
      completed: 0,
      failed: 0,
      averageProcessingTime: 0,
    };
    this.processingTimes = [];
  }

  protected generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;
  }

  private updateProcessingTime(time: number): void {
    this.processingTimes.push(time);
    
    if (this.processingTimes.length > 100) {
      this.processingTimes.shift();
    }

    this.stats.averageProcessingTime = 
      this.processingTimes.reduce((sum, t) => sum + t, 0) / this.processingTimes.length;
  }

  protected processNext(): void {
    if (this.queue.length === 0 || this.processing.size >= this.maxConcurrent) {
      return;
    }

    const item = this.queue.shift();
    if (!item) return;

    this.processing.add(item.id);
    this.stats.pending--;
    this.stats.processing++;

    this.processItem(item);
  }

  protected async processItem(_item: QueueItem<T>): Promise<void> {
    throw new Error('processItem method must be implemented');
  }

  protected async completeItem(
    item: QueueItem<T>, 
    result: T, 
    processingTime: number
  ): Promise<void> {
    this.processing.delete(item.id);
    this.stats.processing--;
    this.stats.completed++;
    this.updateProcessingTime(processingTime);

    item.resolve(result);
    this.processNext();
  }

  protected async failItem(
    item: QueueItem<T>, 
    error: Error, 
    processingTime: number
  ): Promise<void> {
    this.processing.delete(item.id);
    this.stats.processing--;
    this.stats.failed++;
    this.updateProcessingTime(processingTime);

    item.reject(error);
    this.processNext();
  }

  enqueue(): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      const item: QueueItem<T> = {
        id: this.generateId(),
        resolve,
        reject,
        timestamp: Date.now(),
      };

      this.queue.push(item);
      this.stats.pending++;
      this.processNext();
    });
  }

  getStats(): QueueStats {
    return { ...this.stats };
  }

  size(): number {
    return this.queue.length;
  }

  clear(): void {
    for (const item of this.queue) {
      item.reject(new Error('Queue cleared'));
    }
    
    this.queue = [];
    this.stats.pending = 0;
  }
}

export class DatabaseRequestQueue extends RequestQueue<any> {
  private mockDatabase: Map<string, any>;

  constructor(maxConcurrent: number = 5) {
    super(maxConcurrent);
    this.mockDatabase = new Map([
      ['1', { id: 1, name: 'John Doe', email: 'john@example.com' }],
      ['2', { id: 2, name: 'Jane Smith', email: 'jane@example.com' }],
      ['3', { id: 3, name: 'Alice Johnson', email: 'alice@example.com' }],
    ]);
  }

  protected async processItem(item: QueueItem<any>): Promise<void> {
    const startTime = Date.now();
    
    try {
      await new Promise(resolve => setTimeout(resolve, 200));
      
      const userId = (item as any).userId;
      const user = this.mockDatabase.get(userId);
      
      const processingTime = Date.now() - startTime;
      
      if (user) {
        await this.completeItem(item, user, processingTime);
      } else {
        await this.failItem(
          item, 
          new Error(`User with ID ${userId} not found`), 
          processingTime
        );
      }
    } catch (error) {
      const processingTime = Date.now() - startTime;
      await this.failItem(
        item, 
        error instanceof Error ? error : new Error('Unknown error'), 
        processingTime
      );
    }
  }

  async getUserById(userId: string): Promise<any> {
    return new Promise<any>((resolve, reject) => {
      const item: QueueItem<any> & { userId: string } = {
        id: this.generateId(),
        userId,
        resolve,
        reject,
        timestamp: Date.now(),
      };

      this.queue.push(item);
      this.stats.pending++;
      this.processNext();
    });
  }

  addUser(user: any): void {
    this.mockDatabase.set(user.id.toString(), user);
  }

  getAllUsers(): any[] {
    return Array.from(this.mockDatabase.values());
  }
}
