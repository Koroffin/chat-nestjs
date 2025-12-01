import { SetMetadata } from '@nestjs/common';

// Metadata key to mark routes as public
export const IS_PUBLIC_KEY = 'isPublic';

// Decorator to mark routes that should bypass JWT authentication
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
