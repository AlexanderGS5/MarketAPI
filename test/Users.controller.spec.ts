import { Test, TestingModule } from '@nestjs/testing';
import { UsersController } from '../src/modules/users/users.controller';
import { UsersService } from '../src/modules/users/users.service';

describe('UsersController', () => {
  let controller: UsersController;
  let service: {
    getProfile: jest.Mock;
    updateProfile: jest.Mock;
    changePassword: jest.Mock;
    findAll: jest.Mock;
    deactivate: jest.Mock;
  };

  // req simulado con el payload que deja el JWT guard (req.user.userId)
  const mockReq = (userId: number) => ({ user: { userId } });

  beforeEach(async () => {
    service = {
      getProfile: jest.fn(),
      updateProfile: jest.fn(),
      changePassword: jest.fn(),
      findAll: jest.fn(),
      deactivate: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [{ provide: UsersService, useValue: service }],
    }).compile();

    controller = module.get<UsersController>(UsersController);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('getProfile debe llamar a usersService.getProfile con el userId del token', () => {
    controller.getProfile(mockReq(1));

    expect(service.getProfile).toHaveBeenCalledWith(1);
  });

  it('updateProfile debe llamar a usersService.updateProfile con userId y el DTO', () => {
    const dto = { name: 'Ana María' };

    controller.updateProfile(mockReq(1), dto);

    expect(service.updateProfile).toHaveBeenCalledWith(1, dto);
  });

  it('changePassword debe llamar a usersService.changePassword con userId y el DTO', () => {
    const dto = { currentPassword: 'a', newPassword: 'b123456' };

    controller.changePassword(mockReq(1), dto);

    expect(service.changePassword).toHaveBeenCalledWith(1, dto);
  });

  it('findAll debe llamar a usersService.findAll con el userId de quien solicita', () => {
    controller.findAll(mockReq(2));

    expect(service.findAll).toHaveBeenCalledWith(2);
  });

  it('deactivate debe llamar a usersService.deactivate con requesterId e id objetivo', () => {
    controller.deactivate(mockReq(2), 5);

    expect(service.deactivate).toHaveBeenCalledWith(2, 5);
  });
});