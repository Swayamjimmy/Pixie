import "dotenv/config";
import { defineConfig, env } from "prisma/config";

// Tell Prisma where the schema lives and how to connect
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: env("DATABASE_URL"),
  },
});