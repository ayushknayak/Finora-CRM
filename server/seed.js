import bcrypt from "bcryptjs";
import { db, demo, id } from "./db.js";
import { accounts, types, stages } from "../client/schema.js";
export async function seed(test = false) {
  const local = test || demo;
  if (await db.users.exists({ role: "Admin" })) return;
  const email = local
      ? "admin@finora.test"
      : process.env.ADMIN_EMAIL?.toLowerCase(),
    password = local ? "Finora@123" : process.env.ADMIN_PASSWORD;
  if (!email || !password || password.length < 10)
    throw Error("Set ADMIN_EMAIL and ADMIN_PASSWORD (10+ characters)");
  const hash = await bcrypt.hash(password, 12);
  await db.users.create({
    name: local ? "Anubhav Agrahari" : "Branch Admin",
    email,
    hash,
    role: "Admin",
    status: "Active",
  });
  if (!local) return;
  const time = (d, h = 10, m = 0) => {
    let t = new Date();
    t.setDate(t.getDate() + d);
    t.setHours(h, m, 0, 0);
    return t;
  };
  const names =
    "Aditi Mehra,Rohit Sharma,Pooja Verma,Ankit Joshi,Neha Agarwal,Vikram Das,Dev Shah,Arjun Sinha,Isha Rai,Kunal Gupta,Muskan Jain,Riya Sen,Naman Kapoor,Naina Bhatia,Raj Singh,Varun Rao,Meera Iyer,Anil Roy,Deepak Mishra,Nisha Reddy,Ravi Kumar,Sara Khan,Anjali Patel,Kapil Bose".split(
      ",",
    );
  const staff = ["Priya Verma", "Kabir Anand", "Simran Kaur"].map(
    (name, i) => ({
      _id: id(),
      name,
      email: ["employee", "kabir", "simran"][i] + "@finora.test",
      status: "Active",
      department: "Retail banking",
      designation: "Relationship Manager",
      branch: "Ghaziabad",
    }),
  );
  await db.employees.insertMany(staff);
  await db.users.insertMany(
    staff.map((x) => ({ ...x, role: "Employee", hash })),
  );
  for (let i = 0; i < names.length; i++) {
    const customer = id(),
      name = names[i],
      email = (i ? "client" + i : "customer") + "@finora.test",
      owner = staff[i % 3]._id,
      createdAt = time(-Math.floor(i ** 1.65)),
      phone = "90000000" + String(i).padStart(2, "0");
    await db.customers.create({
      _id: customer,
      name,
      email,
      owner,
      createdAt,
      phone,
      city: "Ghaziabad",
      state: "Uttar Pradesh",
      occupation: "Analyst",
      status: "Active",
    });
    if (!i)
      await db.users.create({
        _id: customer,
        name,
        email,
        hash,
        role: "Customer",
        status: "Active",
      });
    await db.accounts.create({
      customer,
      type: accounts[i % 4],
      number: "71" + String(92004831 + i),
      balance: 84500 + i * 12375,
      branch: "Ghaziabad",
      status: "Active",
      createdAt,
      transactions: [
        { label: "Salary credit", amount: 48000, date: time(-5) },
        { label: "Card purchase", amount: -1840, date: time(-2) },
      ],
    });
    await db.kyc.create({
      customer,
      createdAt,
      document: "Demo ID",
      status: i % 4 ? "Verified" : "Pending",
    });
    if (i < 12) {
      await db.loans.create({
        customer,
        createdAt,
        product: types[i % 4],
        amount: (i + 2) * 150000,
        months: 36,
        status: stages.loans[i % 5],
        purpose: "Personal expenses",
      });
      await db.complaints.create({
        customer,
        createdAt,
        title: [
          "Card delivery delayed",
          "UPI refund pending",
          "Statement request",
        ][i % 3],
        category: ["Debit card", "UPI", "Account"][i % 3],
        description: "Please check my request and share an update.",
        status: stages.complaints[i % 4],
        priority: i % 2 ? "Medium" : "High",
        rating: i % 4 === 3 ? 5 : undefined,
      });
    }
    if (i < 16)
      await db.tasks.create({
        customer,
        target: customer,
        owner,
        type: ["Call", "Meeting", "Email"][i % 3],
        title: [
          "Discuss home loan",
          "Confirm KYC documents",
          "Send revised proposal",
          "Review credit limit",
          "Discuss account upgrade",
          "Confirm FD renewal",
        ][i % 6],
        due: time(
          i < 6 ? 0 : i === 6 ? -1 : i - 6,
          9 + (i % 6),
          i % 2 ? 30 : 0,
        ).toISOString(),
        status: "Pending",
        priority: "Medium",
      });
    if (i < 6)
      await db.interactions.create({
        customer,
        type: "Call",
        notes:
          "Discussed eligibility and next steps. Customer requested a follow-up.",
        createdAt: time(-2),
      });
    if (i < 16)
      await db.leads.create({
        name: names[(i + 7) % 24].split(" ")[0] + " Malhotra",
        email: "lead" + i + "@finora.test",
        phone: "91000000" + String(i).padStart(2, "0"),
        owner,
        product: types[(i + Math.floor(i / 4)) % 4],
        amount: 250000 * (i + 1),
        priority: i % 3 ? "Medium" : "High",
        source: "Walk-in",
        status: stages.leads[i % 4],
        createdAt,
      });
  }
}
