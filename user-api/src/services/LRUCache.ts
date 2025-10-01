interface CacheNode<T> {
  key: string;
  value: T;
  timestamp: number;
  prev: CacheNode<T> | null;
  next: CacheNode<T> | null;
}

interface CacheStats {
  hits: number;
  misses: number;
  currentSize: number;
  maxSize: number;
  averageResponseTime: number;
}

export class LRUCache<T> {
  private capacity: number;
  private ttl: number;
  private cache: Map<string, CacheNode<T>>;
  private head: CacheNode<T> | null;
  private tail: CacheNode<T> | null;
  private stats: CacheStats;
  private responseTimes: number[];
  private cleanupInterval: NodeJS.Timeout;

  constructor(capacity: number = 100, ttlSeconds: number = 60) {
    this.capacity = capacity;
    this.ttl = ttlSeconds * 1000;
    this.cache = new Map();
    this.head = null;
    this.tail = null;
    this.stats = {
      hits: 0,
      misses: 0,
      currentSize: 0,
      maxSize: capacity,
      averageResponseTime: 0,
    };
    this.responseTimes = [];

    this.cleanupInterval = setInterval(() => {
      this.cleanupExpiredEntries();
    }, 30000);
  }

  private createNode(key: string, value: T): CacheNode<T> {
    return {
      key,
      value,
      timestamp: Date.now(),
      prev: null,
      next: null,
    };
  }

  private addToHead(node: CacheNode<T>): void {
    node.prev = null;
    node.next = this.head;

    if (this.head) {
      this.head.prev = node;
    }

    this.head = node;

    if (!this.tail) {
      this.tail = node;
    }
  }

  private removeNode(node: CacheNode<T>): void {
    if (node.prev) {
      node.prev.next = node.next;
    } else {
      this.head = node.next;
    }

    if (node.next) {
      node.next.prev = node.prev;
    } else {
      this.tail = node.prev;
    }
  }

  private moveToHead(node: CacheNode<T>): void {
    this.removeNode(node);
    this.addToHead(node);
  }

  private removeTail(): CacheNode<T> | null {
    if (!this.tail) return null;

    const lastNode = this.tail;
    this.removeNode(lastNode);
    return lastNode;
  }

  private isExpired(node: CacheNode<T>): boolean {
    return Date.now() - node.timestamp > this.ttl;
  }

  private cleanupExpiredEntries(): void {
    const now = Date.now();
    const keysToDelete: string[] = [];

    for (const [key, node] of this.cache.entries()) {
      if (now - node.timestamp > this.ttl) {
        keysToDelete.push(key);
      }
    }

    for (const key of keysToDelete) {
      const node = this.cache.get(key);
      if (node) {
        this.cache.delete(key);
        this.removeNode(node);
        this.stats.currentSize--;
      }
    }
  }

  private updateResponseTime(responseTime: number): void {
    this.responseTimes.push(responseTime);
    
    if (this.responseTimes.length > 100) {
      this.responseTimes.shift();
    }

    this.stats.averageResponseTime = 
      this.responseTimes.reduce((sum, time) => sum + time, 0) / this.responseTimes.length;
  }

  get(key: string): T | null {
    const startTime = Date.now();
    const node = this.cache.get(key);

    if (!node) {
      this.stats.misses++;
      this.updateResponseTime(Date.now() - startTime);
      return null;
    }

    if (this.isExpired(node)) {
      this.cache.delete(key);
      this.removeNode(node);
      this.stats.currentSize--;
      this.stats.misses++;
      this.updateResponseTime(Date.now() - startTime);
      return null;
    }

    this.moveToHead(node);
    this.stats.hits++;
    this.updateResponseTime(Date.now() - startTime);
    return node.value;
  }

  set(key: string, value: T): void {
    const existingNode = this.cache.get(key);

    if (existingNode) {
        existingNode.value = value;
      existingNode.timestamp = Date.now();
      this.moveToHead(existingNode);
      return;
    }

    const newNode = this.createNode(key, value);

    if (this.stats.currentSize >= this.capacity) {
      const tail = this.removeTail();
      if (tail) {
        this.cache.delete(tail.key);
        this.stats.currentSize--;
      }
    }

    this.cache.set(key, newNode);
    this.addToHead(newNode);
    this.stats.currentSize++;
  }

  delete(key: string): boolean {
    const node = this.cache.get(key);
    if (!node) return false;

    this.cache.delete(key);
    this.removeNode(node);
    this.stats.currentSize--;
    return true;
  }

  clear(): void {
    this.cache.clear();
    this.head = null;
    this.tail = null;
    this.stats.currentSize = 0;
    this.stats.hits = 0;
    this.stats.misses = 0;
    this.responseTimes = [];
    this.stats.averageResponseTime = 0;
  }

  getStats(): CacheStats {
    return { ...this.stats };
  }

  has(key: string): boolean {
    const node = this.cache.get(key);
    if (!node) return false;
    
    if (this.isExpired(node)) {
      this.cache.delete(key);
      this.removeNode(node);
      this.stats.currentSize--;
      return false;
    }
    
    return true;
  }

  size(): number {
    return this.stats.currentSize;
  }

  destroy(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
    }
    this.clear();
  }
}
