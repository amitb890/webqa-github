// drizzle-kit settings: `npm run generate` writes a migration from src/schema.ts; `npm run studio` opens a table browser.
import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/schema.ts',
  out: './migrations',
  dbCredentials: { url: process.env.DATABASE_URL || 'postgres://localhost:5432/webqa' },
  strict: true,
});
