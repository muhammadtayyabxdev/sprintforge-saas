import fs from "fs";
import path from "path";
import mongoose from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { beforeAll, afterAll, beforeEach } from "vitest";

// Configure test environment variables BEFORE importing app/config modules
process.env.NODE_ENV = "test";
process.env.PORT = "8001";
process.env.SESSION_SECRET = "test_session_secret_key_for_vitest_only_64chars";
process.env.SESSION_EXPIRES_IN = "1d";
process.env.GOOGLE_CLIENT_ID = "test_google_client_id";
process.env.GOOGLE_CLIENT_SECRET = "test_google_client_secret";
process.env.GOOGLE_CALLBACK_URL =
  "http://localhost:8001/api/auth/google/callback";
process.env.FRONTEND_ORIGIN = "http://localhost:5173";
process.env.FRONTEND_GOOGLE_CALLBACK_URL =
  "http://localhost:5173/google/callback";
process.env.MONGO_URI =
  process.env.MONGO_URI || "mongodb://127.0.0.1:27017/sprintforge_test";

let replSet: MongoMemoryReplSet;

beforeAll(async () => {
  const localBinary = path.resolve(__dirname, "../.mongo-bin/mongod.exe");
  replSet = await MongoMemoryReplSet.create({
    ...(fs.existsSync(localBinary)
      ? { binary: { systemBinary: localBinary } }
      : {}),
    replSet: {
      count: 1,
      name: "rs0",
      storageEngine: "wiredTiger",
    },
  });

  const uri = replSet.getUri("sprintforge_test");
  process.env.MONGO_URI = uri;

  await mongoose.connect(uri);

  // Import models/app after MONGO_URI is set so all collections register
  await import("../src/app");
  const { ensureCollections } = await import("../src/config/database.config");
  await ensureCollections();

  const { default: RoleModel } = await import(
    "../src/models/roles-permission.model"
  );
  const { RolePermissions } = await import("../src/utils/role-permission");

  for (const roleName of Object.keys(RolePermissions) as Array<
    keyof typeof RolePermissions
  >) {
    const existing = await RoleModel.findOne({ name: roleName });
    if (!existing) {
      await RoleModel.create({
        name: roleName,
        permissions: RolePermissions[roleName],
      });
    }
  }
});

beforeEach(async () => {
  const collections = mongoose.connection.collections;
  for (const key of Object.keys(collections)) {
    if (key !== "roles") {
      await collections[key].deleteMany({});
    }
  }
});

afterAll(async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (replSet) {
    await replSet.stop();
  }
});
