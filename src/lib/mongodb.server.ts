import { MongoClient, type Db } from "mongodb";
import { DATA_SETUP_MESSAGE } from "@/lib/connect-data-types";
import { ensureIndexes, UserError } from "@/lib/connect-data.server";

let cached: { uri: string; db: Promise<Db> } | null = null;

/** One shared MongoDB connection per server process, opened on first use. */
export async function getDb(): Promise<Db> {
  const uri = process.env["MONGODB_URI"]?.trim() ?? "";
  // An unset value or the Atlas "<db_password>" placeholder means setup isn't finished.
  if (!uri || uri.includes("<")) throw new UserError(DATA_SETUP_MESSAGE);
  if (cached?.uri !== uri) {
    const name = process.env["MONGODB_DB"]?.trim() || "connect_db";
    const client = new MongoClient(uri, { serverSelectionTimeoutMS: 8000, maxPoolSize: 10 });
    const db = client.connect().then(async (connected) => {
      const database = connected.db(name);
      await ensureIndexes(database);
      return database;
    });
    cached = { uri, db };
    db.catch(() => {
      if (cached?.db === db) cached = null;
      void client.close().catch(() => undefined);
    });
  }
  try {
    return await cached.db;
  } catch (error) {
    console.error("MongoDB connection failed", error instanceof Error ? error.name : error);
    throw new UserError("Couldn't reach the database. Please try again.");
  }
}
