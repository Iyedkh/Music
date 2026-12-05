const required = (name, fallback) => {
  const v = process.env[name] ?? fallback;
  if (v === undefined || v === '') throw new Error(`Missing env var ${name}`);
  return v;
};

const isTest = process.env.NODE_ENV === 'test';

export const config = {
  env: process.env.NODE_ENV ?? 'development',
  port: Number(process.env.PORT ?? 4000),
  mongoUri: isTest
    ? required('MONGO_URI_TEST', 'mongodb://127.0.0.1:27017/vinyl_shop_test')
    : required('MONGO_URI', 'mongodb://127.0.0.1:27017/vinyl_shop'),
  jwtSecret: required('JWT_SECRET', isTest ? 'test-secret-test-secret-test-secret' : undefined),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '8h',
  clientOrigin: (process.env.CLIENT_ORIGIN ?? 'http://localhost:5173').split(',').map((s) => s.trim()),
  store: {
    name: process.env.STORE_NAME ?? 'Black Circle',
    city: process.env.STORE_CITY ?? 'Marseille',
    currency: process.env.STORE_CURRENCY ?? 'EUR',
  },
};
