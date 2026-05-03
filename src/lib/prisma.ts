import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../generated/prisma/client.js";

// Read the database connection string from .env
const connectionString = process.env.DATABASE_URL!;

// Create the PostgreSQL adapter and Prisma client
const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

export { prisma };