import "server-only";
import { MongoClient } from "mongodb";
import { required } from "@/lib/env";

const globalForMongo = globalThis as unknown as { mongo?: MongoClient };

export function getMongoClient(): MongoClient {
  globalForMongo.mongo ??= new MongoClient(
    required("MONGODB_URI", process.env.MONGODB_URI),
  );
  return globalForMongo.mongo;
}

export function getDb() {
  return getMongoClient().db();
}
