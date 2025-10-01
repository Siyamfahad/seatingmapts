import { Router } from 'express';
import { UserController } from '../controllers/userController';

export class CacheRoutes {
  private router: Router;
  private userController: UserController;

  constructor(userController: UserController) {
    this.router = Router();
    this.userController = userController;
    this.initializeRoutes();
  }

  private initializeRoutes(): void {
    // DELETE /cache - Clear entire cache
    this.router.delete('/', (req, res) => {
      this.userController.clearCache(req, res);
    });

    // GET /cache-status - Get cache statistics
    this.router.get('-status', (req, res) => {
      this.userController.getCacheStatus(req, res);
    });
  }

  getRouter(): Router {
    return this.router;
  }
}
