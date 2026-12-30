import express from "express";
import cookieParser from "cookie-parser";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import { randomBytes, createHash } from "node:crypto";
import nodemailer from "nodemailer";
import { db, id, demo, production } from "./db.js";
import {
  fields,
  required,
  stages,
  options,
  accounts,
} from "../client/schema.js";
export const app = express();
const secret =
  process.env.JWT_SECRET || (!production && randomBytes(40).toString("hex"));
if (!secret || secret.length < 32)
  throw Error("Set a random JWT_SECRET of at least 32 characters");
const fail = (ok, message = "Access denied", status = 403) => {
  if (!ok) throw Object.assign(Error(message), { codeHttp: status });
};
const check = (ok, msg) => fail(ok, msg, 400);
const mail = (x) =>
  String(x || "")
    .trim()
    .toLowerCase();
const password = (p) =>
  check(
    typeof p === "string" && p.length >= 10 && Buffer.byteLength(p) <= 72,
    "Use 10 to 72 bytes for your password",
  );
const emailOk = (e) =>
  check(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e), "Enter a valid email");
const digest = (t) => createHash("sha256").update(t).digest("hex");
const api = express.Router();
app.use(
  helmet({
    strictTransportSecurity: production ? undefined : false,
    contentSecurityPolicy: {
      directives: { "upgrade-insecure-requests": production ? [] : null },
    },
  }),
  cookieParser(),
);
app.use("/api", api);
app.use(express.static("client/dist"));
api.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  fail(req.method === "GET" || req.get("X-Finora") === "1");
  next();
});
api.use(
  "/auth",
  rateLimit({
    windowMs: 600000,
    limit: 40,
    message: { error: "Too many attempts. Try again later." },
  }),
);
api.use(express.json({ limit: "3mb" }));
api.get("/mode", (req, res) => res.json({ demo }));
api.post("/auth/:action", async (req, res) => {
  const { action } = req.params,
    b = req.body,
    email = mail(b.email);
  if (action === "logout") {
    res.clearCookie("session");
    return res.json({});
  }
  if (action === "reset") {
    password(b.password);
    const u = await db.users.findOneAndUpdate(
      { reset: digest(String(b.token)), expires: { $gt: new Date() } },
      {
        $set: { hash: await bcrypt.hash(b.password, 12) },
        $inc: { version: 1 },
        $unset: { reset: 1, expires: 1 },
      },
    );
    check(u, "Invalid or expired reset code");
    return res.json({});
  }
  emailOk(email);
  if (action === "register") {
    password(b.password);
    check(
      typeof b.name === "string" && b.name.trim() && /^\d{10}$/.test(b.phone),
      "Provide name and ten-digit mobile",
    );
    check(
      !(await db.customers.exists({ email })),
      "Existing customer? Contact your branch to activate access.",
    );
    const _id = id(),
      name = b.name.trim(),
      owner = (await db.employees.findOne({ status: "Active" }))?._id;
    await db.users.create({
      _id,
      name,
      email,
      role: "Customer",
      hash: await bcrypt.hash(b.password, 12),
      status: "Active",
    });
    await db.customers.create({
      _id,
      name,
      email,
      phone: b.phone,
      status: "Active",
      owner,
    });
    return res.json({});
  }
  const u = await db.users.findOne({ email, status: "Active" }).select("+hash");
  if (action === "forgot") {
    check(
      demo || process.env.SMTP_URL,
      "Password reset requires SMTP configuration",
    );
    if (u) {
      const code = randomBytes(24).toString("hex");
      u.reset = digest(code);
      u.expires = new Date(Date.now() + 900000);
      await u.save();
      if (demo) console.log("Local demo reset code:", code);
      else
        await nodemailer
          .createTransport(process.env.SMTP_URL)
          .sendMail({
            from: process.env.MAIL_FROM,
            to: email,
            subject: "Finora password reset",
            text: "Your 15-minute code is " + code,
          });
    }
    return res.json({});
  }
  fail(
    action === "login" &&
      u &&
      typeof b.password === "string" &&
      (await bcrypt.compare(b.password, u.hash)),
    "Invalid credentials or inactive account",
    401,
  );
  res
    .cookie(
      "session",
      jwt.sign({ sub: u.id, v: u.version }, secret, { expiresIn: "8h" }),
      {
        httpOnly: true,
        sameSite: "strict",
        secure: production,
        maxAge: 28800000,
      },
    )
    .json({});
});
api.use(async (req, res, next) => {
  let payload;
  try {
    payload = jwt.verify(req.cookies.session, secret);
  } catch {
    fail(false, "Please sign in", 401);
  }
  const u = await db.users.findOne({
    _id: payload.sub,
    version: payload.v,
    status: "Active",
  });
  fail(u, "Session expired", 401);
  req.user = u;
  const admin = u.role === "Admin",
    client = u.role === "Customer";
  const customers = admin ? {} : client ? { _id: u.id } : { owner: u.id };
  const linked = admin
    ? {}
    : { customer: { $in: await db.customers.distinct("_id", customers) } };
  const own = admin ? {} : { owner: u.id };
  req.scope = {
    customers,
    accounts: linked,
    kyc: linked,
    loans: linked,
    complaints: linked,
    notifications: { recipient: u.id },
    ...(!client && {
      tasks: own,
      leads: own,
      interactions: linked,
      employees: admin ? {} : { _id: u.id },
    }),
    ...(admin && { logs: {} }),
  };
  next();
});
api.post("/password", async (req, res) => {
  const u = await db.users.findById(req.user.id).select("+hash");
  check(
    await bcrypt.compare(String(req.body.current), u.hash),
    "Wrong current password",
  );
  password(req.body.password);
  u.hash = await bcrypt.hash(req.body.password, 12);
  u.version++;
  u.reset = undefined;
  await u.save();
  res.clearCookie("session").json({});
});
api.get("/data", async (req, res) => {
  const result = { me: req.user };
  await Promise.all(
    Object.entries(req.scope).map(async ([k, q]) => {
      result[k] = await db[k]
        .find(q)
        .sort({ createdAt: -1 })
        .limit(k === "logs" ? 150 : 0)
        .lean();
    }),
  );
  for (const a of result.accounts) a.number = "••••" + a.number.slice(-4);
  res.json(result);
});
api.get("/file/:key/:id", async (req, res) => {
  const { key, id } = req.params;
  fail(["kyc", "loans", "complaints"].includes(key));
  const item = await db[key]
    .findOne({ ...req.scope[key], _id: id })
    .select("+file");
  fail(item?.file);
  const [mime, data] = item.file.split(",");
  res.type(mime.slice(5, -7)).send(Buffer.from(data, "base64"));
});
api.post("/read", async (req, res) => {
  await db.notifications.updateMany({ recipient: req.user.id }, { read: true });
  res.json({});
});
function validateFile(s) {
  check(
    typeof s === "string" &&
      /^data:(application\/pdf|image\/png|image\/jpeg);base64,[\w+/=]+$/.test(
        s,
      ),
    "Use a demo PDF, PNG or JPEG",
  );
  const bytes = Buffer.from(s.split(",")[1], "base64");
  check(
    bytes.length <= 2097152 &&
      bytes
        .toString("hex", 0, 4)
        .startsWith(
          s.includes("pdf;")
            ? "25504446"
            : s.includes("png;")
              ? "89504e47"
              : "ffd8ff",
        ),
    "Invalid file or over 2 MB",
  );
}
async function notify(ids, text) {
  await db.notifications.insertMany(
    [...new Set(ids.filter(Boolean))].map((recipient) => ({
      recipient,
      text,
      read: false,
    })),
  );
}
api.post("/records/:key", async (req, res) => {
  const k = req.params.key,
    b = req.body,
    u = req.user,
    admin = u.role === "Admin",
    client = u.role === "Customer",
    scope = req.scope;
  fail(Object.hasOwn(fields, k) && Object.hasOwn(scope, k));
  const updating = !!b._id;
  if (updating) check(typeof b._id === "string", "Invalid ID");
  const item = updating
    ? await db[k].findOne({ ...scope[k], _id: b._id })
    : new db[k]({ status: stages[k]?.[0] });
  fail(item);
  const previous = item.status,
    oldOwner = item.owner;
  if (b.action === "reply") {
    fail(updating && k === "complaints");
    check(
      typeof b.text === "string" && b.text.trim() && b.text.length <= 2000,
      "Enter a reply",
    );
    item.replies.push({ name: u.name, date: new Date(), text: b.text.trim() });
  } else if (b.action === "status") {
    fail(updating && stages[k]?.includes(b.status));
    const next = b.status;
    if (["employees", "accounts"].includes(k)) fail(admin);
    if (client)
      fail(
        k === "complaints" &&
          previous === "Resolved" &&
          ["Reopened", "Closed"].includes(next),
      );
    if (k === "complaints") {
      fail(
        (
          {
            Open: ["In progress"],
            "In progress": ["Resolved"],
            Reopened: ["In progress"],
            Resolved: ["Reopened", "Closed"],
          }[previous] || []
        ).includes(next),
      );
      if (client && next === "Closed") {
        check(
          [1, 2, 3, 4, 5].includes(Number(b.rating)),
          "Rate the resolution",
        );
        item.rating = b.rating;
      }
    }
    if (k === "loans") {
      fail(!["Approved", "Rejected"].includes(previous));
      if (["Approved", "Rejected"].includes(next))
        fail(admin && previous === "Under review", "Admin review required");
      else fail(["Under review", "Documents requested"].includes(next));
    }
    if (k === "leads") {
      fail(previous !== "Converted");
      if (next === "Converted") {
        check(item.email, "Edit lead to add email before conversion");
        let c = await db.customers.findOne({ email: item.email });
        if (c) fail(admin || c.owner === u.id);
        else
          c = await db.customers.create({
            name: item.name,
            email: item.email,
            phone: item.phone,
            owner: item.owner,
            lead: item.id,
            status: "Active",
          });
        item.converted = c.id;
        await db.tasks.updateMany(
          { lead: item.id },
          { customer: c.id, target: c.id, $unset: { lead: 1 } },
        );
      }
    }
    if (
      [
        "Rejected",
        "Lost",
        "Resolved",
        "Resubmit",
        "Documents requested",
      ].includes(next)
    )
      check(
        typeof b.reason === "string" && b.reason.trim(),
        "Enter a reason or resolution",
      );
    item.reason = String(b.reason || "").slice(0, 1500);
    item.status = next;
    if (
      [
        "Closed",
        "Resolved",
        "Verified",
        "Rejected",
        "Approved",
        "Completed",
      ].includes(next)
    )
      item.closedAt = new Date();
    if (["employees", "customers"].includes(k))
      await db.users.updateOne(
        { _id: item.id },
        { status: next, $inc: { version: 1 } },
      );
  } else if (b.action === "upload") {
    fail(
      updating &&
        ((k === "loans" && previous === "Documents requested") ||
          (k === "kyc" && ["Rejected", "Resubmit"].includes(previous))),
    );
    validateFile(b.file);
    item.file = b.file;
    item.attachment = true;
    item.status = stages[k][0];
    item.reason = "";
  } else if (b.action === "invite") {
    fail(admin && updating && k === "customers" && item.status === "Active");
    password(b.password);
    await db.users.create({
      _id: item.id,
      email: item.email,
      name: item.name,
      role: "Customer",
      status: "Active",
      hash: await bcrypt.hash(b.password, 12),
    });
  } else {
    if (client) fail(!updating && ["loans", "complaints", "kyc"].includes(k));
    if (k === "employees") fail(admin);
    if (updating)
      fail(
        ["customers", "employees", "tasks", "leads"].includes(k) &&
          previous !== "Converted",
      );
    for (const f of fields[k].split(" ")) {
      if (f === "password" || (updating && f === "email" && k !== "leads"))
        continue;
      if (f === "file") {
        if (b.file) {
          validateFile(b.file);
          item.file = b.file;
          item.attachment = true;
        }
        continue;
      }
      if (f === "owner" && !admin) {
        item.owner = u.id;
        continue;
      }
      if (f === "customer" && client) {
        item.customer = u.id;
        continue;
      }
      if (b[f] === undefined) continue;
      check(
        ["number", "string"].includes(typeof b[f]) &&
          String(b[f]).length <= 2000,
        "Invalid " + f,
      );
      let v = String(b[f]).trim();
      if (f === "email" && v) {
        v = mail(v);
        emailOk(v);
      }
      if (f === "phone") check(/^\d{10}$/.test(v), "Use ten digits for phone");
      if (f === "due" && v) {
        check(!isNaN(Date.parse(v)), "Invalid date");
        v = new Date(v).toISOString();
      }
      if (["balance", "income", "amount", "months"].includes(f) && v)
        check(
          Number.isFinite(+v) &&
            +v >= 0 &&
            +v <= 1e12 &&
            (f !== "months" || (+v >= 1 && +v <= 480 && Number.isInteger(+v))),
          "Invalid " + f,
        );
      const choices =
        f === "type" && k === "accounts"
          ? accounts
          : f === "product" && k === "leads"
            ? [...options.product, ...accounts, "Credit card"]
            : options[f];
      if (choices) check(choices.includes(v), "Invalid " + f);
      item[f] = v;
    }
    for (const f of required[k].split(" "))
      if (f !== "password")
        check(item[f] != null && item[f] !== "", "Required field: " + f);
    if (k === "loans") check(item.amount > 0, "Amount must be positive");
    if (k === "accounts")
      item.number =
        "71" + String(parseInt(id().slice(0, 10), 16)).padStart(12, "0");
    if (k === "tasks") {
      const customer = await db.customers.findOne({
        ...scope.customers,
        _id: item.target,
      });
      const lead = await db.leads.findOne({ ...scope.leads, _id: item.target });
      fail(customer || lead);
      const assigned = (customer || lead).owner;
      if (!item.owner) item.owner = assigned;
      check(
        !assigned || assigned === item.owner,
        "Assign this task to the customer or lead owner",
      );
      item.customer = customer?.id;
      item.lead = lead?.id;
    }
    if (item.customer)
      fail(
        await db.customers.exists({ ...scope.customers, _id: item.customer }),
      );
    if (item.owner)
      check(
        await db.employees.exists({ _id: item.owner, status: "Active" }),
        "Choose an active employee",
      );
    if (k === "employees" && !updating) {
      password(b.password);
      await db.users.create({
        _id: item.id,
        name: item.name,
        email: item.email,
        role: "Employee",
        status: "Active",
        hash: await bcrypt.hash(b.password, 12),
      });
    }
    if (k === "customers" && !updating)
      check(
        !(await db.users.exists({ email: item.email })),
        "Email already used",
      );
    if (["customers", "employees"].includes(k) && updating)
      await db.users.updateOne({ _id: item.id }, { name: item.name });
  }
  item.updatedBy = u.name;
  await item.save();
  if (
    oldOwner !== item.owner &&
    updating &&
    ["customers", "leads"].includes(k)
  ) {
    const key = k === "customers" ? "customer" : "lead";
    await db.tasks.updateMany({ [key]: item.id }, { owner: item.owner || "" });
  }
  if (k === "leads" && item.due && !b.action) {
    await db.tasks.findOneAndUpdate(
      { lead: item.id, title: "Lead follow-up", status: "Pending" },
      {
        owner: item.owner,
        lead: item.id,
        target: item.id,
        title: "Lead follow-up",
        type: "Call",
        priority: item.priority,
        due: item.due,
        status: "Pending",
      },
      { upsert: true },
    );
  }
  const text =
    k +
    " · " +
    (item.name ||
      item.title ||
      item.product ||
      item.document ||
      item.type ||
      item.id) +
    " · " +
    (b.action === "reply" ? "New reply" : item.status || "Updated");
  await db.logs.create({ text: u.name + " · " + text });
  const target = item.customer && (await db.customers.findById(item.customer));
  const recipients = [
    item.owner,
    target?.owner,
    ...(k === "interactions" || k === "tasks" ? [] : [target?.id]),
    ...(await db.users.distinct("_id", { role: "Admin" })),
  ];
  await notify(
    recipients.filter((x) => x !== u.id),
    text,
  );
  res.json({ _id: item.id });
});
app.use((err, req, res, next) => {
  if (!err.codeHttp && err.code !== 11000) console.error(err.message);
  res
    .status(err.codeHttp || (err.code === 11000 ? 409 : err.status || 500))
    .json({
      error:
        err.code === 11000
          ? "Email or record already exists"
          : err.codeHttp
            ? err.message
            : "Could not process request",
    });
});
