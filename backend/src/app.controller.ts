import { Controller, Get, Request } from '@nestjs/common';
import { AppService } from './app.service';
import { Public } from './auth/public.decorator';

// Type-safe request interface with authenticated user
interface AuthRequest extends Request {
  user: {
    userId: string;
    username: string;
  };
}

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  // Public route - no JWT required for root endpoint
  @Public()
  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  // Public route - health check should be accessible without authentication
  @Public()
  @Get('health')
  getHealth(): { status: string } {
    return { status: 'ok' };
  }

  // Protected route - requires JWT authentication
  @Get('protected')
  getProtected(@Request() req: AuthRequest): {
    message: string;
    user: { userId: string; username: string };
  } {
    return {
      message: 'This is a protected route',
      user: req.user,
    };
  }
}
