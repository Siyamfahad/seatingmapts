import { DatabaseRequestQueue } from '../services/RequestQueue';

describe('DatabaseRequestQueue', () => {
  let queue: DatabaseRequestQueue;

  beforeEach(() => {
    queue = new DatabaseRequestQueue(2);
  });

  test('should create queue instance', () => {
    expect(queue).toBeDefined();
    expect(queue.size()).toBe(0);
  });

  test('should get user by id', async () => {
    const user = await queue.getUserById('1');
    expect(user).toBeDefined();
    expect(user.id).toBe(1);
    expect(user.name).toBe('John Doe');
  });

  test('should handle non-existent user', async () => {
    await expect(queue.getUserById('999')).rejects.toThrow('User with ID 999 not found');
  });

  test('should add new user', () => {
    const newUser = { id: 4, name: 'Bob Wilson', email: 'bob@example.com' };
    queue.addUser(newUser);
    
    const users = queue.getAllUsers();
    expect(users).toHaveLength(4);
    expect(users.find(u => u.id === 4)).toEqual(newUser);
  });
});
