import mongoose from "mongoose";
import { config } from "./app.config";

/**
 * Pre-creates collections for all registered Mongoose models so MongoDB
 * multi-document transactions never hit SnapshotUnavailable on first write.
 */
export const ensureCollections = async () => {
  await Promise.all(
    Object.values(mongoose.models).map((model) =>
      model.createCollection().catch(() => {
        // Ignore if collection already exists
      })
    )
  );
};

const connectDatabase = async () => {
  try {
    await mongoose.connect(config.MONGO_URI);
    await ensureCollections();
    console.log("Connected to Mongo database");
  } catch (error) {
    console.error("Error connecting to Mongo database:", error);
    process.exit(1);
  }
};

export default connectDatabase;
