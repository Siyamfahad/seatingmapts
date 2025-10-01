import { Request, Response } from 'express';
import { LRUCache } from '../services/LRUCache';
import { DatabaseRequestQueue } from '../services/RequestQueue';
import { User, CreateUserRequest, ApiResponse } from '../types/user';

export class UserController {
  private cache: LRUCache<User>;
  private dbQueue: DatabaseRequestQueue;
  private pendingRequests: Map<string, Promise<User>>;

  constructor() {
    this.cache = new LRUCache<User>(100, 60);
    this.dbQueue = new DatabaseRequestQueue(3);
    this.pendingRequests = new Map();
  }

  async getUserById(req: Request, res: Response): Promise<void> {
    const startTime = Date.now();
    const { id } = req.params;

    try {
      if (!id || isNaN(Number(id))) {
        res.status(400).json({
          success: false,
          error: 'Invalid user ID',
          message: 'User ID must be a valid number',
        } as ApiResponse<never>);
        return;
      }

      const userId = id.toString();

      const cachedUser = this.cache.get(userId);
      if (cachedUser) {
        const responseTime = Date.now() - startTime;
        res.json({
          success: true,
          data: cachedUser,
          message: `Retrieved from cache in ${responseTime}ms`,
        } as ApiResponse<User>);
        return;
      }

      let userPromise = this.pendingRequests.get(userId);
      
      if (!userPromise) {
        userPromise = this.dbQueue.getUserById(userId);
        this.pendingRequests.set(userId, userPromise);

        userPromise.finally(() => {
          this.pendingRequests.delete(userId);
        });
      }

      const user = await userPromise;
      this.cache.set(userId, user);
      
      const responseTime = Date.now() - startTime;
      res.json({
        success: true,
        data: user,
        message: `Retrieved from database in ${responseTime}ms`,
      } as ApiResponse<User>);

    } catch (error) {
      const responseTime = Date.now() - startTime;
      
      if (error instanceof Error && error.message.includes('not found')) {
        res.status(404).json({
          success: false,
          error: 'User not found',
          message: `User with ID ${id} does not exist`,
        } as ApiResponse<never>);
      } else {
        console.error('Error fetching user:', error);
        res.status(500).json({
          success: false,
          error: 'Internal server error',
          message: `Failed to retrieve user after ${responseTime}ms`,
        } as ApiResponse<never>);
      }
    }
  }

  async createUser(req: Request, res: Response): Promise<void> {
    try {
      const { name, email }: CreateUserRequest = req.body;

      if (!name || !email) {
        res.status(400).json({
          success: false,
          error: 'Missing required fields',
          message: 'Name and email are required',
        } as ApiResponse<never>);
        return;
      }

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        res.status(400).json({
          success: false,
          error: 'Invalid email format',
          message: 'Please provide a valid email address',
        } as ApiResponse<never>);
        return;
      }

      const existingUsers = this.dbQueue.getAllUsers();
      const newId = Math.max(...existingUsers.map(u => u.id), 0) + 1;

      const newUser: User = {
        id: newId,
        name: name.trim(),
        email: email.toLowerCase().trim(),
      };

      this.dbQueue.addUser(newUser);
      this.cache.set(newId.toString(), newUser);

      res.status(201).json({
        success: true,
        data: newUser,
        message: 'User created successfully',
      } as ApiResponse<User>);

    } catch (error) {
      console.error('Error creating user:', error);
      res.status(500).json({
        success: false,
        error: 'Internal server error',
        message: 'Failed to create user',
      } as ApiResponse<never>);
    }
  }

  async clearCache(_req: Request, res: Response): Promise<void> {
    try {
      this.cache.clear();
      
      res.json({
        success: true,
        message: 'Cache cleared successfully',
      } as ApiResponse<never>);

    } catch (error) {
      console.error('Error clearing cache:', error);
      res.status(500).json({
        success: false,
        error: 'Internal server error',
        message: 'Failed to clear cache',
      } as ApiResponse<never>);
    }
  }

  async getCacheStatus(_req: Request, res: Response): Promise<void> {
    try {
      const cacheStats = this.cache.getStats();
      const queueStats = this.dbQueue.getStats();

      res.json({
        success: true,
        data: {
          cacheStats,
          queueStats,
          timestamp: new Date().toISOString(),
        },
        message: 'Cache status retrieved successfully',
      } as ApiResponse<any>);

    } catch (error) {
      console.error('Error getting cache status:', error);
      res.status(500).json({
        success: false,
        error: 'Internal server error',
        message: 'Failed to retrieve cache status',
      } as ApiResponse<never>);
    }
  }

  destroy(): void {
    this.cache.destroy();
    this.dbQueue.clear();
    this.pendingRequests.clear();
  }
}
