import { Pool } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from './generated/prisma';
import { env } from './env';

const prismaClientSingleton = () => {
  const allowSelfSigned = process.env.DB_ALLOW_SELF_SIGNED === 'true';
  const caCert = process.env.DATABASE_SSL_CA;

  const sslConfig = allowSelfSigned
    ? { rejectUnauthorized: false }
    : {
        rejectUnauthorized: true,
        ca: caCert || undefined,
      };

  const pool = new Pool({
    connectionString: env.DATABASE_URL,
    ssl: sslConfig,
  });
  const adapter = new PrismaPg(pool);
  return new PrismaClient({ adapter });
};

declare global {
  var prisma: undefined | ReturnType<typeof prismaClientSingleton>;
}

const prisma = globalThis.prisma ?? prismaClientSingleton();

export default prisma;

if (process.env.NODE_ENV !== 'production') globalThis.prisma = prisma;
