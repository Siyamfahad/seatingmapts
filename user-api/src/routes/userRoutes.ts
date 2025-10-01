import { Router } from 'express';
import { UserController } from '../controllers/userController';

export class UserRoutes {
  private router: Router;
  private userController: UserController;

  constructor() {
    this.router = Router();
    this.userController = new UserController();
    this.initializeRoutes();
  }

  private initializeRoutes(): void {
    // GET /users/:id - Retrieve user by ID
    this.router.get('/:id', (req, res) => {
      this.userController.getUserById(req, res);
    });

    // POST /users - Create new user
    this.router.post('/', (req, res) => {
      this.userController.createUser(req, res);
    });
  }

  getRouter(): Router {
    return this.router;
  }

  getUserController(): UserController {
    return this.userController;
  }
}
