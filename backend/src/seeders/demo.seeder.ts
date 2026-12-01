import "dotenv/config";
import mongoose from "mongoose";
import connectDatabase from "../config/database.config";
import { ensureDemoWorkspaceAndUser } from "../services/demo.service";

const seedDemoWorkspace = async () => {
  console.log("Seeding SprintForge demo workspace...");
  await connectDatabase();
  const user = await ensureDemoWorkspaceAndUser();
  console.log(`Demo workspace ready for ${user.email}.`);
  await mongoose.disconnect();
};

seedDemoWorkspace().catch(async (error) => {
  console.error("Failed to seed demo workspace:", error);
  await mongoose.disconnect();
  process.exit(1);
});
