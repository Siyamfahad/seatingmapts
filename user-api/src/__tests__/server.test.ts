import { Server } from '../server';

describe('Server', () => {
  let server: Server;

  beforeEach(() => {
    server = new Server(3001); // Use different port for testing
  });

  test('should create server instance', () => {
    expect(server).toBeDefined();
    expect(server.getApp()).toBeDefined();
  });

  test('should have correct app configuration', () => {
    const app = server.getApp();
    expect(app).toBeDefined();
  });
});
