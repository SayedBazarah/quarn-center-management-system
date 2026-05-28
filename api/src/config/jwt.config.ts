import { registerAs } from '@nestjs/config';

export default registerAs('jwt', () => ({
  accessToken: {
    secret: process.env.JWT_ACCESS_SECRET,
    expiresIn: Number(process.env.JWT_ACCESS_TTL ?? 15 * 60),
  },
  refreshToken: {
    secret: process.env.JWT_REFRESH_SECRET,
    expiresIn: Number(process.env.JWT_REFRESH_TTL ?? 7 * 24 * 60 * 60),
  },
  issuer: process.env.JWT_ISSUER ?? 'quran-system',
  audience: process.env.JWT_AUDIENCE ?? 'quran-system-app',
}));
