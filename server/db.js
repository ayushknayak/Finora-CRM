import "dotenv/config";
import mongoose from "mongoose";
import { randomBytes } from "node:crypto";
import { mkdirSync } from "node:fs";
import { fields } from "../client/schema.js";
export const id = () => randomBytes(7).toString("hex");
export const production = process.env.NODE_ENV === "production";
export const demo = !production && !process.env.MONGO_URI;
let mongo;
export async function connect(test = false) {
  let uri = process.env.MONGO_URI;
  if (test || !uri) {
    if (!test && production) throw Error("Set MONGO_URI in production");
    const { MongoMemoryServer } = await import("mongodb-memory-server-core");
    if (!test) mkdirSync(".data", { recursive: true });
    mongo = await MongoMemoryServer.create({
      binary: { version: "7.0.24" },
      instance: {
         launchTimeout: 120000,
        args: process.platform === "win32" ? [] : ["--nounixsocket"],
        storageEngine: "wiredTiger",
        ...(!test && {
          dbPath: process.env.LOCAL_DB_PATH || process.cwd() + "/.data",
        }),
      },
    });
    uri = mongo.getUri("finora");
  }
  await mongoose.connect(uri);
  await Promise.all(Object.values(db).map((model) => model.init()));
}
export async function close() {
  await mongoose.disconnect();
  await mongo?.stop();
}
export const db = {};
for (const key of [...Object.keys(fields), "users", "notifications", "logs"]) {
  const shape = {
    _id: { type: String, default: id },
    status: String,
    owner: String,
    customer: String,
    reason: String,
    number: String,
    updatedBy: String,
    converted: String,
    lead: String,
    transactions: [{ label: String, amount: Number, date: Date }],
    replies: [{ name: String, text: String, date: Date }],
    rating: Number,
    closedAt: Date,
    file: { type: String, select: false },
    attachment: Boolean,
  };
  for (const f of (fields[key] || "")
    .split(" ")
    .filter((x) => x && x !== "password" && x !== "file"))
    shape[f] = ["income", "balance", "months", "amount"].includes(f)
      ? Number
      : String;
  if (key === "users")
    Object.assign(shape, {
      email: { type: String, unique: true },
      name: String,
      role: String,
      hash: { type: String, select: false },
      version: { type: Number, default: 0 },
      reset: { type: String, select: false },
      expires: Date,
    });
  if (["notifications", "logs"].includes(key))
    Object.assign(shape, { recipient: String, text: String, read: Boolean });
  const schema = new mongoose.Schema(shape, {
    timestamps: true,
    versionKey: false,
  });
  if (["customers", "employees"].includes(key))
    schema.index({ email: 1 }, { unique: true });
  if (key === "customers")
    schema.index({ lead: 1 }, { unique: true, sparse: true });
  db[key] = mongoose.model(key, schema, key);
}
