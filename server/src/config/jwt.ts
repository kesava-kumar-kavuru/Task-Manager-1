export const jwtConfig = {
  accessSecret:  process.env.JWT_ACCESS_SECRET  || 'change-me',
  refreshSecret: process.env.JWT_REFRESH_SECRET || 'change-me-2',
  accessExpiry:  '15m',
  refreshExpiry: '7d',
}