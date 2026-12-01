import fs from "fs";
import path from "path";
import { MongoMemoryReplSet } from "mongodb-memory-server";

async function startLocalMongo() {
  const dbPath = path.resolve(__dirname, "../.mongo-data");
  fs.mkdirSync(dbPath, { recursive: true });

  console.log("Starting local MongoDB Replica Set (rs0) on port 27017...");
  const replSet = await MongoMemoryReplSet.create({
    binary: {
      systemBinary: path.resolve(__dirname, "../.mongo-bin/mongod.exe"),
    },
    replSet: {
      count: 1,
      name: "rs0",
      storageEngine: "wiredTiger",
    },
    instanceOpts: [
      {
        port: 27017,
        dbPath,
        storageEngine: "wiredTiger",
      },
    ],
  });

  const uri = replSet.getUri("sprintforge_db");
  console.log(`MONGO_REPLSET_READY: ${uri}`);

  const shutdown = async () => {
    console.log("Stopping local MongoDB Replica Set...");
    await replSet.stop({ doCleanup: false });
    process.exit(0);
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

startLocalMongo().catch((err) => {
  console.error("Failed to start local MongoDB Replica Set:", err);
  process.exit(1);
});
