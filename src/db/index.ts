import "server-only";
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import * as schema from "./schema";

const connectionString = process.env.DATABASE_URL || "postgres://placeholder:placeholder@127.0.0.1:5432/agencyos";
const client = postgres(connectionString, { prepare: false, max: 5 });
export const db = drizzle(client, { schema });
