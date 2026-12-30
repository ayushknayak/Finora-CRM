import React, { useState } from "react";
import { fields, required, options, accounts, title, stages } from "./schema";
import { money, day, time, date, Badge, short, Avatar } from "./ui";
import { Paperclip, ChevronRight, Plus } from "lucide-react";
export const singular = {
  customers: "customer",
  employees: "employee",
  leads: "lead",
  kyc: "KYC submission",
  tasks: "task",
  complaints: "complaint",
  loans: "loan application",
  accounts: "account",
  interactions: "interaction",
};
export function EMI() {
  const [p, set] = useState(500000),
    [r, rate] = useState(10),
    [n, months] = useState(60);
  const i = r / 1200,
    emi = i ? (p * i) / (1 - (1 + i) ** -n) : p / n;
  return (
    <div className="stack">
      <label>
        Amount (₹)
        <input type="number" value={p} onChange={(e) => set(+e.target.value)} />
      </label>
      <label>
        Annual interest (%)
        <input
          type="number"
          value={r}
          onChange={(e) => rate(+e.target.value)}
        />
      </label>
      <label>
        Tenure (months)
        <input
          type="number"
          value={n}
          onChange={(e) => months(+e.target.value)}
        />
      </label>
      {p > 0 && r >= 0 && n >= 1 && n <= 480 && Number.isFinite(emi) ? (
        <div className="box">
          <small>MONTHLY EMI</small>
          <h1>{money(emi)}</h1>Total payment {money(emi * n)}
          <p>Interest {money(emi * n - p)}</p>
        </div>
      ) : (
        <p>Enter valid values for up to 480 months.</p>
      )}
    </div>
  );
}
export function Editor({ ctx, k, x, action }) {
  const { save, admin, client, data, go } = ctx;
  const keys =
    {
      invite: ["password"],
      upload: ["file"],
      password: ["current", "password"],
    }[action] || fields[k].split(" ");
  const [reading, read] = useState(false),
    [file, attach] = useState(""),
    [msg, say] = useState("");
  const submit = (e) => {
    e.preventDefault();
    let b = Object.fromEntries(new FormData(e.target));
    if (b.due) b.due = new Date(b.due).toISOString();
    save(k, { ...b, _id: x._id, action, file: file || undefined });
  };
  return (
    <form className="grid" onSubmit={submit}>
      {keys.map((f) => {
        if (
          (!admin && f === "owner") ||
          (client && f === "customer") ||
          (x._id && f === "password" && !action)
        )
          return null;
        const choices =
          f === "customer"
            ? data.customers
            : f === "owner"
              ? data.employees.filter((t) => t.status === "Active")
              : f === "target"
                ? [
                    ...data.customers,
                    ...data.leads
                      .filter((t) => t.status !== "Converted")
                      .map((t) => ({ ...t, name: t.name + " · Lead" })),
                  ]
                : f === "type" && k === "accounts"
                  ? accounts
                  : f === "product" && k === "leads"
                    ? [...options.product, ...accounts, "Credit card"]
                    : options[f];
        const type =
          f === "due"
            ? "datetime-local"
            : f === "dob"
              ? "date"
              : f === "email"
                ? "email"
                : ["password", "current"].includes(f)
                  ? "password"
                  : ["months", "income", "balance", "amount"].includes(f)
                    ? "number"
                    : "text";
        const value =
          f === "due" && x.due
            ? day(x.due) + "T" + new Date(x.due).toTimeString().slice(0, 5)
            : (x[f] ?? (f === "branch" ? "Ghaziabad" : ""));
        const props = {
          name: f,
          defaultValue: value,
          required: !!action || required[k]?.split(" ").includes(f),
          readOnly: f === "email" && !!x._id && k !== "leads",
        };
        const long = ["purpose", "description", "notes", "address"].includes(f);
        return (
          <label key={f} className={long || f === "file" ? "full" : ""}>
            {f === "password"
              ? "Password (10+ characters)"
              : f === "current"
                ? "Current password"
                : title(f)}
            {props.required ? " *" : ""}
            {f === "file" ? (
              <input
                type="file"
                accept=".pdf,.png,.jpg,.jpeg"
                required={props.required}
                onChange={(e) => {
                  const a = e.target.files[0];
                  attach("");
                  say("");
                  if (!a) return;
                  if (a.size > 2097152) return say("Maximum size is 2 MB");
                  read(true);
                  let fr = new FileReader();
                  fr.onload = () => attach(fr.result);
                  fr.onloadend = () => read(false);
                  fr.readAsDataURL(a);
                }}
              />
            ) : choices ? (
              <select {...props}>
                {(choices[0]?._id || !choices.length) && (
                  <option value="">Select {title(f)}</option>
                )}
                {choices.map((t) => (
                  <option key={t._id || t} value={t._id || t}>
                    {t.name || t}
                  </option>
                ))}
              </select>
            ) : long ? (
              <textarea {...props} />
            ) : (
              <input
                {...props}
                type={type}
                min={type === "number" ? 0 : undefined}
                minLength={type === "password" ? 10 : undefined}
                pattern={f === "phone" ? "[0-9]{10}" : undefined}
              />
            )}
          </label>
        );
      })}
      {msg && <div>{msg}</div>}
      <button className="primary full" disabled={reading || !!msg}>
        Save changes
      </button>
    </form>
  );
}
export function Detail({ ctx, k, x }) {
  const { client, admin, save, edit, open, person, data, add } = ctx;
  const [tab, choose] = useState("accounts");
  const next = (stages[k] || []).filter((s) => {
    if (s === x.status) return false;
    if (k === "complaints")
      return (
        (!client || x.status === "Resolved") &&
        (
          {
            Open: ["In progress"],
            Reopened: ["In progress"],
            "In progress": ["Resolved"],
            Resolved: ["Closed", "Reopened"],
          }[x.status] || []
        ).includes(s)
      );
    if (client || (["employees", "accounts"].includes(k) && !admin))
      return false;
    if (k === "loans")
      return (
        !["Approved", "Rejected"].includes(x.status) &&
        (["Documents requested", "Under review"].includes(s) ||
          (admin &&
            x.status === "Under review" &&
            ["Approved", "Rejected"].includes(s)))
      );
    return x.status !== "Converted";
  });
  const tabs = [
    "accounts",
    "loans",
    "kyc",
    "complaints",
    ...(!client ? ["tasks", "interactions"] : []),
  ];
  const related = (data[tab] || []).filter((t) => t.customer === x._id);
  const editable =
    !client &&
    ["customers", "employees", "leads", "tasks"].includes(k) &&
    x.status !== "Converted";
  return (
    <div className="stack">
      <div className="row">
        {x.name && <Avatar name={x.name} />}
        <div>
          <h2>{x.name || x.title || x.product || x.document || x.type}</h2>
          <em>
            {short(x._id)} · {date(x.createdAt)}
          </em>
        </div>
        {x.status && <Badge s={x.status} />}
      </div>
      <div className="grid box">
        {fields[k]
          .split(" ")
          .filter((f) => x[f] != null && x[f] !== "" && f !== "file")
          .map((f) => (
            <div key={f}>
              <em>{title(f)}</em>
              <b>
                {["income", "balance", "amount"].includes(f)
                  ? money(x[f])
                  : ["customer", "target", "owner"].includes(f)
                    ? person(x, f)
                    : f === "due"
                      ? date(x.due) + " · " + time(x.due)
                      : x[f]}
              </b>
            </div>
          ))}
        {x.number && (
          <div>
            <em>Account number</em>•••• {x.number.slice(-4)}
          </div>
        )}
        {x.reason && (
          <div className="full">
            <em>Remarks</em>
            {x.reason}
          </div>
        )}
        {x.rating && <div>Rating {x.rating}/5</div>}
        {x.closedAt && (
          <div>
            <em>Decision date</em>
            {date(x.closedAt)}
          </div>
        )}
      </div>
      <div className="row wrap">
        {x.attachment && (
          <a
            target="_blank"
            rel="noreferrer"
            href={"/api/file/" + k + "/" + x._id}
          >
            <Paperclip size={15} /> View file
          </a>
        )}
        {editable && (
          <button className="outline" onClick={() => edit(k, x)}>
            Edit details
          </button>
        )}
        {admin && k === "customers" && (
          <button className="outline" onClick={() => edit(k, x, "invite")}>
            Create portal login
          </button>
        )}
        {((k === "kyc" && ["Rejected", "Resubmit"].includes(x.status)) ||
          (k === "loans" && x.status === "Documents requested")) && (
          <button className="outline" onClick={() => edit(k, x, "upload")}>
            Resubmit document
          </button>
        )}
        {x.customer && (
          <button
            className="outline"
            onClick={() =>
              open(
                "customers",
                data.customers.find((c) => c._id === x.customer),
              )
            }
          >
            Customer 360°
          </button>
        )}
        {x.converted && (
          <button
            className="outline"
            onClick={() =>
              open(
                "customers",
                data.customers.find((c) => c._id === x.converted),
              )
            }
          >
            View converted customer
          </button>
        )}
      </div>
      {!!next.length && (
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            save(k, {
              _id: x._id,
              action: "status",
              ...Object.fromEntries(new FormData(e.target)),
            });
          }}
        >
          <label>
            Update status
            <select required name="status" defaultValue="">
              <option value="">Choose next status</option>
              {next.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          {["loans", "complaints", "kyc", "leads"].includes(k) && (
            <input name="reason" placeholder="Reason or resolution" />
          )}
          {client && (
            <label>
              Resolution rating
              <select name="rating">
                {[5, 4, 3, 2, 1].map((r) => (
                  <option key={r} value={r}>
                    {r} / 5
                  </option>
                ))}
              </select>
            </label>
          )}
          <button className="primary">Update status</button>
        </form>
      )}
      {k === "accounts" && (
        <>
          <h3>Demo transactions</h3>
          {!x.transactions.length && <p>No transactions yet.</p>}
          {x.transactions.map((t) => (
            <div key={t._id} className="between">
              {date(t.date)} · {t.label}
              <b>{money(t.amount)}</b>
            </div>
          ))}
        </>
      )}
      {k === "complaints" && (
        <>
          <h3>Conversation</h3>
          {x.replies.map((t) => (
            <div className="box" key={t._id}>
              <em>
                {t.name} · {date(t.date)}
              </em>
              {t.text}
            </div>
          ))}
          <form
            className="row"
            onSubmit={(e) => {
              e.preventDefault();
              save(k, {
                _id: x._id,
                action: "reply",
                text: e.target.elements.reply.value,
              });
            }}
          >
            <input required name="reply" placeholder="Write a reply" />
            <button className="primary">Send</button>
          </form>
        </>
      )}
      {k === "customers" && (
        <>
          <h2>Customer 360°</h2>
          <div className="row wrap">
            {tabs.map((t) => (
              <button
                className={tab === t ? "primary" : "outline"}
                key={t}
                onClick={() => choose(t)}
              >
                {title(t)}
              </button>
            ))}
          </div>
          {!client && (
            <button
              className="link"
              onClick={() =>
                add(tab, { customer: x._id, target: x._id, owner: x.owner })
              }
            >
              <Plus />
              Add {singular[tab]}
            </button>
          )}
          {!related.length && <p>No records here yet.</p>}
          {related.map((t) => (
            <button
              key={t._id}
              className="between box"
              onClick={() => open(tab, t)}
            >
              <div>
                {t.title || t.product || t.type || t.document}
                <em>{t.notes || date(t.createdAt)}</em>
              </div>
              {t.status && <Badge s={t.status} />}
              <ChevronRight />
            </button>
          ))}
        </>
      )}
    </div>
  );
}
