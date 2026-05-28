import { registerAs } from '@nestjs/config';

export default registerAs('cors', () => {
  const origin = process.env.CORS_ORIGIN ?? '*';
  return {
    origin:
      origin === '*'
        ? true
        : origin.split(',').map((o) => o.trim()).filter(Boolean),
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  };
});
