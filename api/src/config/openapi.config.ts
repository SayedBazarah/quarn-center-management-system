import { registerAs } from '@nestjs/config';

export default registerAs('openapi', () => ({
  title: 'Quran System API',
  description: 'Backend API for the Quran management system',
  version: '0.1.0',
}));
