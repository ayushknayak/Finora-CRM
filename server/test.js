import test from "node:test";
import assert from "node:assert/strict";
import { connect, close, db } from "./db.js";
import { app } from "./app.js";
import { seed } from "./seed.js";
test("Finora · isolated MongoDB integration", async (t) => {
  await connect(true);
  const server = app.listen(0, "127.0.0.1");
  t.after(async () => {
    server.close();
    await close();
  });
  await seed(true);
  const base = "http://127.0.0.1:" + server.address().port + "/api/";
  const actor = () => {
    let cookie = "";
    return async (path, body, status = 200) => {
      const r = await fetch(base + path, {
        method: body ? "POST" : "GET",
        headers: {
          cookie,
          "X-Finora": "1",
          "Content-Type": "application/json",
        },
        body: body ? JSON.stringify(body) : undefined,
      });
      cookie = r.headers.get("set-cookie")?.split(";")[0] || cookie;
      const text = await r.text();
      assert.equal(r.status, status, path + ": " + text.slice(0, 150));
      return JSON.parse(text);
    };
  };
  const admin = actor(),
    staff = actor(),
    client = actor();
  await t.test("authentication and scoped reads", async () => {
    await admin("data", null, 401);
    for (const [email, a] of [
      ["admin", admin],
      ["employee", staff],
      ["customer", client],
    ])
      await a("auth/login", {
        email: email + "@finora.test",
        password: "Finora@123",
      });
    assert.equal((await admin("data")).customers.length, 24);
    assert.equal((await staff("data")).customers.length, 8);
    const view = await client("data");
    assert.equal(view.customers.length, 1);
    assert(!view.me.hash && !view.employees && !view.interactions);
  });
  const data = await admin("data"),
    owner = (await staff("data")).me._id,
    other = data.customers.find((x) => x.owner !== owner);
  await t.test("forbidden writes", async () => {
    await staff(
      "records/customers",
      { _id: other._id, action: "status", status: "Inactive" },
      403,
    );
    await client("records/employees", {}, 403);
    await client("records/accounts", { customer: other._id }, 403);
  });
  await t.test("lead conversion transfers scheduled task", async () => {
    const { _id } = await staff("records/leads", {
      name: "Test Lead",
      email: "lead@example.test",
      phone: "9876543210",
      product: "Savings",
      due: new Date().toISOString(),
    });
    await staff("records/leads", {
      _id,
      action: "status",
      status: "Converted",
    });
    const c = await db.customers.findOne({ lead: _id });
    assert.equal(c.owner, owner);
    assert(await db.tasks.exists({ customer: c.id }));
  });
  await t.test("loan review requires admin decision", async () => {
    const { _id } = await client("records/loans", {
      amount: 10000,
      income: 450000,
      months: 12,
      product: "Personal loan",
      purpose: "Test",
    });
    const action = "status";
    await staff("records/loans", { _id, action, status: "Under review" });
    await staff("records/loans", { _id, action, status: "Approved" }, 403);
    await admin("records/loans", { _id, action, status: "Approved" });
    assert.equal(
      (await client("data")).loans.find((t) => t._id === _id).status,
      "Approved",
    );
  });
  await t.test("KYC uploads and verification", async () => {
    const { _id } = await client("records/kyc", {
      document: "Demo ID",
      file: "data:application/pdf;base64,JVBERi0xLjQK",
    });
    await staff("records/kyc", { _id, action: "status", status: "Verified" });
    assert.equal(
      (await client("data")).kyc.find((t) => t._id === _id).attachment,
      true,
    );
  });
  await t.test("ticket reply, resolution and feedback", async () => {
    const { _id } = await client("records/complaints", {
      title: "Test",
      category: "UPI",
      description: "Demo",
    });
    await staff("records/complaints", {
      action: "reply",
      _id,
      text: "Checking",
    });
    for (const status of ["In progress", "Resolved"])
      await staff("records/complaints", {
        action: "status",
        _id,
        status,
        reason: "Fixed",
      });
    await client("records/complaints", {
      action: "status",
      _id,
      status: "Closed",
      rating: 5,
    });
    assert.equal((await db.complaints.findById(_id)).rating, 5);
    assert((await client("data")).notifications.length);
  });
});
