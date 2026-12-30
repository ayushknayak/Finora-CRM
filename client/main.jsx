import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  LayoutGrid,
  Users,
  Contact,
  Landmark,
  Target,
  HandCoins,
  ShieldCheck,
  Headphones,
  ListChecks,
  ChartNoAxesCombined,
  Bell,
  Settings,
  LogOut,
  Moon,
  Sun,
  Plus,
  Search,
  ChevronRight,
  X,
  Menu,
  Download,
  History,
  MessagesSquare,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Columns3,
  List,
  PanelLeft,
} from "lucide-react";
import { fields, title, stages } from "./schema";
import {
  api,
  Login,
  Logo,
  day,
  date,
  time,
  money,
  Avatar,
  Badge,
  Growth,
  Agenda,
  csv,
  short,
  Waves,
} from "./ui";
import { Editor, Detail, EMI, singular } from "./forms";
import "@fontsource/dm-sans/latin-400.css";
import "@fontsource/dm-sans/latin-500.css";
import "@fontsource/dm-sans/latin-700.css";
import "@fontsource/newsreader/latin-500.css";
import "@fontsource/newsreader/latin-500-italic.css";
import "./style.css";
const icons = {
  dashboard: LayoutGrid,
  customers: Users,
  employees: Contact,
  accounts: Landmark,
  leads: Target,
  loans: HandCoins,
  kyc: ShieldCheck,
  complaints: Headphones,
  tasks: ListChecks,
  interactions: MessagesSquare,
  reports: ChartNoAxesCombined,
  logs: History,
  notifications: Bell,
  settings: Settings,
};
const columns = {
  customers: ["name", "phone", "city", "owner", "kyc", "status"],
  employees: ["name", "department", "phone", "branch", "status"],
  accounts: ["customer", "type", "number", "balance", "status"],
  leads: ["name", "product", "amount", "owner", "due", "status"],
  loans: ["customer", "product", "amount", "months", "status"],
  kyc: ["customer", "document", "createdAt", "status"],
  complaints: ["customer", "title", "priority", "createdAt", "status"],
  tasks: ["target", "title", "type", "due", "status"],
  interactions: ["customer", "type", "notes", "createdAt"],
};
function App() {
  const [data, set] = useState(null),
    [demo, mode] = useState(false),
    [dark, theme] = useState(localStorage.theme === "dark"),
    [page, pageTo] = useState("dashboard"),
    [modal, show] = useState(null),
    [msg, say] = useState(""),
    [menu, toggle] = useState(false),
    [slim, shrink] = useState(false),
    [busy, wait] = useState(false),
    [term, query] = useState("");
  async function reload() {
    try {
      set(await api("data"));
    } catch (e) {
      set(false);
      if (e.message !== "Please sign in") say(e.message);
    }
  }
  useEffect(() => {
    api("mode").then((x) => mode(x.demo));
    reload();
    const esc = (e) => {
      if (e.key === "Escape") {
        show(null);
        toggle(false);
        query("");
      }
    };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, []);
  useEffect(() => {
    if (!data) return;
    const t = setInterval(() => {
      if (!document.hidden) reload();
    }, 30000);
    return () => clearInterval(t);
  }, [!!data]);
  useEffect(() => {
    document.body.className = dark ? "dark" : "";
    localStorage.theme = dark ? "dark" : "light";
  }, [dark]);
  useEffect(() => {
    if (msg) {
      const t = setTimeout(() => say(""), 4000);
      return () => clearTimeout(t);
    }
  }, [msg]);
  function go(x) {
    pageTo(x);
    show(null);
    toggle(false);
    query("");
    window.scrollTo(0, 0);
  }
  if (data === null)
    return (
      <div className="loading">
        <Logo />
      </div>
    );
  if (!data)
    return (
      <Login
        demo={demo}
        reload={() => {
          go("dashboard");
          reload();
        }}
      />
    );
  const { me, customers, loans, complaints, kyc, notifications, accounts } =
      data,
    admin = me.role === "Admin",
    client = me.role === "Customer",
    staff = !client;
  const nav = Object.keys(icons).filter(
    (k) =>
      k === "dashboard" ||
      k === "settings" ||
      (k === "reports" && staff) ||
      (data[k] && (admin || k !== "employees")),
  );
  const lookup = (k, id) => data[k]?.find((t) => t._id === id);
  const person = (x, f = "customer") =>
    (f === "owner"
      ? lookup("employees", x.owner)
      : lookup("customers", x.customer) || lookup("leads", x.lead)
    )?.name || "Unassigned";
  const open = (k, x) => {
    if (!x) return say("Record unavailable");
    query("");
    show({ k, x, heading: title(k) + " / Details" });
  };
  const edit = (k, x = {}, action) =>
    show({
      k,
      x,
      action,
      form: true,
      heading:
        {
          password: "Change password",
          invite: "Create portal login",
          upload: "Resubmit file",
        }[action] || (x._id ? "Edit " : "New ") + singular[k],
    });
  const add = (k, x = {}) => edit(k, x);
  async function save(k, b) {
    if (busy) return;
    wait(true);
    try {
      await api(k === "settings" ? "password" : "records/" + k, b);
      show(null);
      await reload();
      say("Changes saved");
    } catch (e) {
      say(e.message);
    } finally {
      wait(false);
    }
  }
  const ctx = {
    data,
    admin,
    client,
    staff,
    person,
    open,
    edit,
    add,
    save,
    go,
    lookup,
  };
  const metrics = [
    [
      "leads",
      "Active leads",
      data.leads?.filter((x) => !["Lost", "Converted"].includes(x.status))
        .length,
    ],
    [
      "kyc",
      "Pending KYC",
      kyc.filter((x) => ["Pending", "Under review"].includes(x.status)).length,
    ],
    [
      "complaints",
      "Open tickets",
      complaints.filter((x) => !["Closed", "Resolved"].includes(x.status))
        .length,
    ],
    [
      "loans",
      "Loan reviews",
      loans.filter((x) => x.status === "Under review").length,
    ],
  ];
  const current = title(page),
    unread = notifications.filter((n) => !n.read).length;
  const match = term.trim()
    ? Object.keys(fields)
        .flatMap((k) =>
          (data[k] || [])
            .filter((t) =>
              [t.name, t.title, t.email, t.phone, t.product, short(t._id)]
                .join(" ")
                .toLowerCase()
                .includes(term.toLowerCase()),
            )
            .map((x) => ({ x, k })),
        )
        .slice(0, 8)
    : [];
  const name = (k) => (client && k === "customers" ? "My profile" : title(k));
  return (
    <div className={"shell " + (menu ? "menu " : "") + (slim ? "slim" : "")}>
      {menu && <div className="cover mobile" onClick={() => toggle(false)} />}
      <aside>
        <Logo />
        <div className="branch">
          <Landmark />
          <div>
            Ghaziabad<em>Retail banking</em>
          </div>
        </div>
        <nav>
          {nav.map((k) => {
            let Icon = icons[k];
            return (
              <React.Fragment key={k}>
                {["dashboard", "leads", "reports"].includes(k) && (
                  <small>
                    {
                      {
                        dashboard: "WORKSPACE",
                        leads: "OPERATIONS",
                        reports: "MANAGEMENT",
                      }[k]
                    }
                  </small>
                )}
                <button
                  title={name(k)}
                  className={page === k ? "active" : ""}
                  onClick={() => go(k)}
                >
                  <Icon />
                  <span>{name(k)}</span>
                  {k === "notifications" && !!unread && <b>{unread}</b>}
                </button>
              </React.Fragment>
            );
          })}
        </nav>
        <button
          title="Sign out"
          className="exit"
          onClick={async () => {
            await api("auth/logout", {});
            go("dashboard");
            set(false);
          }}
        >
          <LogOut />
          <span>Sign out</span>
        </button>
      </aside>
      <main>
        <header>
          <button
            aria-label="Show menu"
            className="mobile"
            onClick={() => toggle(!menu)}
          >
            <Menu />
          </button>
          <button
            className="desktop"
            aria-label="Collapse sidebar"
            onClick={() => shrink(!slim)}
          >
            <PanelLeft />
          </button>
          <div className="search">
            <Search />
            <input
              aria-label="Global search"
              placeholder={
                client
                  ? "Search your records…"
                  : "Search customers, leads or IDs…"
              }
              value={term}
              onChange={(e) => query(e.target.value)}
            />
            {term && (
              <>
                <button onClick={() => query("")}>
                  <X />
                </button>
                <section className="panel results">
                  {!match.length
                    ? "No matching records"
                    : match.map(({ k, x }) => (
                        <button key={x._id} onClick={() => open(k, x)}>
                          {x.name || x.title || x.product || short(x._id)}
                          <em>{title(k)}</em>
                        </button>
                      ))}
                </section>
              </>
            )}
          </div>
          <button aria-label="Switch theme" onClick={() => theme(!dark)}>
            {dark ? <Sun /> : <Moon />}
          </button>
          <button
            aria-label="Notifications"
            className="bell"
            onClick={() => go("notifications")}
          >
            <Bell />
            {!!unread && <i />}
          </button>
          <button className="me" onClick={() => go("settings")}>
            <Avatar name={me.name} />
            <div>
              {me.name}
              <em>{me.role}</em>
            </div>
          </button>
        </header>
        <article className="content" key={page}>
          <div className="between wrap heading">
            <div>
              <small>
                {page === "dashboard" ? (
                  <>
                    <CalendarDays size={14} />
                    {date(new Date(), {
                      weekday: "long",
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    }).toUpperCase()}
                  </>
                ) : (
                  "FINORA  /  " + me.role.toUpperCase()
                )}
              </small>
              <h1>
                {page === "dashboard"
                  ? "Good " +
                    (new Date().getHours() < 12
                      ? "morning"
                      : new Date().getHours() < 17
                        ? "afternoon"
                        : "evening") +
                    ", " +
                    me.name.split(" ")[0]
                  : name(page)}
              </h1>
            </div>
            <div className="row wrap">
              {page === "loans" && (
                <button
                  className="outline"
                  onClick={() => show({ k: "emi", heading: "EMI calculator" })}
                >
                  EMI calculator
                </button>
              )}
              {page === "dashboard" ? (
                <button
                  className="primary"
                  onClick={() => add(client ? "complaints" : "customers")}
                >
                  <Plus />
                  {client ? "Raise complaint" : "Add customer"}
                </button>
              ) : (
                fields[page] &&
                (!client || ["loans", "kyc", "complaints"].includes(page)) && (
                  <button className="primary" onClick={() => add(page)}>
                    <Plus />
                    New {singular[page]}
                  </button>
                )
              )}
            </div>
          </div>
          {page === "dashboard" ? (
            staff ? (
              <div className="dashboard">
                <div className="stack">
                  <Growth list={customers} />
                  <div className="metrics">
                    {metrics.map(([k, label, n]) => {
                      let Icon = icons[k];
                      return (
                        <button key={k} onClick={() => go(k)}>
                          <Icon />
                          <div>
                            <em>{label}</em>
                            <strong>{n}</strong>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  <section className="panel">
                    <div className="between">
                      <h2>Recent applications</h2>
                      <button className="link" onClick={() => go("loans")}>
                        View all <ArrowRight />
                      </button>
                    </div>
                    <Table
                      ctx={ctx}
                      k="loans"
                      rows={loans.slice(0, 5)}
                      compact
                    />
                  </section>
                </div>
                <Agenda
                  tasks={data.tasks}
                  open={open}
                  add={() => add("tasks")}
                  person={person}
                />
              </div>
            ) : (
              <div className="stack">
                <section className="hero">
                  <Waves />
                  <h2>Total demo balance</h2>
                  <strong>
                    {money(accounts.reduce((s, t) => s + t.balance, 0))}
                  </strong>
                  <p>
                    {accounts.length} accounts · KYC{" "}
                    {kyc[0]?.status || "Not submitted"}
                  </p>
                </section>
                {["accounts", "loans", "complaints", "notifications"].map(
                  (k) => (
                    <div className="panel" key={k}>
                      <div className="between">
                        <h2>{title(k)}</h2>
                        <button onClick={() => go(k)}>
                          View all <ArrowRight />
                        </button>
                      </div>
                      {k === "notifications" ? (
                        <p>
                          {notifications[0]?.text || "No notifications yet"}
                        </p>
                      ) : (
                        <Table ctx={ctx} k={k} rows={data[k].slice(0, 4)} />
                      )}
                    </div>
                  ),
                )}
              </div>
            )
          ) : page === "reports" ? (
            <Reports ctx={ctx} />
          ) : page === "settings" ? (
            <section className="panel stack">
              <h2>{me.name}</h2>
              <p>
                {me.email} · {me.role}
              </p>
              <button
                className="outline"
                onClick={() => edit("settings", {}, "password")}
              >
                Change password
              </button>
              <button className="outline" onClick={() => theme(!dark)}>
                {dark ? "Light" : "Dark"} mode
              </button>
              <p>Finora · Demo banking only. Use fictional data.</p>
            </section>
          ) : ["notifications", "logs"].includes(page) ? (
            <section className="panel stack">
              {page === "notifications" && (
                <button
                  className="link"
                  onClick={async () => {
                    await api("read", {});
                    reload();
                  }}
                >
                  Mark all as read
                </button>
              )}
              {!data[page].length && <p>Nothing here yet.</p>}
              {data[page].map((x) => (
                <div className="between box" key={x._id}>
                  <div>
                    {x.read === false ? "● " : ""}
                    {x.text}
                  </div>
                  <em>
                    {date(x.createdAt)} · {time(x.createdAt)}
                  </em>
                </div>
              ))}
            </section>
          ) : page === "tasks" ? (
            <Workday ctx={ctx} />
          ) : (
            <Collection k={page} ctx={ctx} />
          )}
        </article>
      </main>
      {modal && (
        <div
          className="cover"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) show(null);
          }}
        >
          <section
            role="dialog"
            aria-label={modal.heading}
            key={modal.heading + modal.x?._id}
            className="drawer"
          >
            <div className="between">
              <h2>{modal.heading}</h2>
              <button aria-label="Close" onClick={() => show(null)}>
                <X />
              </button>
            </div>
            <fieldset disabled={busy}>
              {modal.k === "emi" ? (
                <EMI />
              ) : modal.form ? (
                <Editor {...modal} ctx={ctx} />
              ) : (
                <Detail {...modal} ctx={ctx} />
              )}
            </fieldset>
          </section>
        </div>
      )}
      {msg && (
        <div role="alert" className="toast">
          {msg}
        </div>
      )}
    </div>
  );
}
const overdue = (k, x) =>
  k === "tasks"
    ? x.status !== "Completed" && new Date(x.due) < new Date()
    : k === "complaints" &&
      !["Closed", "Resolved"].includes(x.status) &&
      Date.now() - Date.parse(x.createdAt) > 259200000;
function Table({ ctx, k, rows, compact }) {
  const { open, person, data } = ctx;
  const cols = compact
    ? ["customer", "product", "amount", "status"]
    : columns[k];
  function value(x, f) {
    if (["owner", "customer", "target", "name"].includes(f)) {
      let n = f === "name" ? x.name : person(x, f);
      return (
        <div className="row">
          <Avatar name={n} />
          <div>
            <b>{n}</b>
            {f === "name" && <em>{short(x._id)}</em>}
          </div>
        </div>
      );
    }
    if (f === "kyc")
      return (
        data.kyc.find((t) => t.customer === x._id)?.status || "Not submitted"
      );
    if (f === "number") return "•••• " + x.number.slice(-4);
    if (f === "createdAt") return date(x.createdAt);
    if (f === "due") return x.due ? date(x.due) + " · " + time(x.due) : "—";
    if (["balance", "amount"].includes(f)) return money(x[f]);
    if (f === "status")
      return (
        <>
          <Badge s={x.status} />
          {overdue(k, x) && <Badge s="Overdue" />}
        </>
      );
    return x[f] || "—";
  }
  return (
    <div className="scroll">
      <table>
        <thead>
          <tr>
            {cols.map((f) => (
              <th key={f}>
                {f === "createdAt"
                  ? "Created"
                  : f === "amount"
                    ? "Amount"
                    : title(f)}
              </th>
            ))}
            <th />
          </tr>
        </thead>
        <tbody>
          {rows.map((x) => (
            <tr
              key={x._id}
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter") open(k, x);
              }}
              onClick={() => open(k, x)}
            >
              {cols.map((f) => (
                <td key={f}>{value(x, f)}</td>
              ))}
              <td>
                <ChevronRight size={15} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && <p>No records to show.</p>}
    </div>
  );
}
function Collection({ ctx, k }) {
  const [q, filter] = useState(""),
    [status, set] = useState(""),
    [board, view] = useState(k === "leads"),
    [index, move] = useState(0),
    [sort, order] = useState("Recent"),
    [extra, pick] = useState("");
  const { data, open, person } = ctx;
  const rows = data[k].filter(
    (x) =>
      (!status ||
        status === x.status ||
        (status === "Overdue" && overdue(k, x))) &&
      (!extra ||
        data.accounts.some((a) => a.customer === x._id && a.type === extra) ||
        data.kyc.some((a) => a.customer === x._id && a.status === extra)) &&
      [...Object.values(x), short(x._id), person(x)]
        .join(" ")
        .toLowerCase()
        .includes(q.toLowerCase()),
  );
  if (sort === "Oldest") rows.reverse();
  if (sort === "Name")
    rows.sort((a, b) =>
      (a.name || person(a)).localeCompare(b.name || person(b)),
    );
  if (sort === "Due")
    rows.sort((a, b) => (a.due || "z").localeCompare(b.due || "z"));
  const i = Math.min(index, Math.max(0, Math.ceil(rows.length / 10) - 1));
  return (
    <section className="panel stack">
      <div className="tools row wrap">
        <input
          aria-label="Filter records"
          placeholder="Search records…"
          value={q}
          onChange={(e) => {
            filter(e.target.value);
            move(0);
          }}
        />
        {stages[k] && (
          <select
            aria-label="Status"
            onChange={(e) => {
              set(e.target.value);
              move(0);
            }}
          >
            <option value="">All statuses</option>
            {[
              ...stages[k],
              ...(["tasks", "complaints"].includes(k) ? ["Overdue"] : []),
            ].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        )}
        {k === "customers" && (
          <select
            aria-label="Account or KYC filter"
            onChange={(e) => pick(e.target.value)}
          >
            <option value="">Account / KYC</option>
            {[
              "Savings",
              "Current",
              "Salary",
              "Fixed deposit",
              ...stages.kyc,
            ].map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        )}
        <select aria-label="Order" onChange={(e) => order(e.target.value)}>
          <option>Recent</option>
          <option>Oldest</option>
          <option>Name</option>
          {["tasks", "leads"].includes(k) && <option>Due</option>}
        </select>
        {k === "leads" && (
          <button className="outline" onClick={() => view(!board)}>
            {board ? <List /> : <Columns3 />}
            {board ? "List" : "Board"}
          </button>
        )}
        <button
          disabled={!rows.length}
          className="outline"
          onClick={() => csv(rows, k)}
        >
          <Download />
          CSV
        </button>
      </div>
      {board ? (
        <div className="board">
          {stages.leads
            .filter((s) => !status || status === s)
            .map((s) => {
              const list = rows.filter((x) => x.status === s);
              return (
                <section key={s}>
                  <div className="between">
                    <b>{s}</b>
                    <Badge s={String(list.length)} />
                  </div>
                  {list.map((x) => (
                    <button key={x._id} onClick={() => open(k, x)}>
                      <b>{x.name}</b>
                      <em>{x.product}</em>
                      {money(x.amount)}
                      <em>
                        {person(x, "owner")} · {date(x.due)}
                      </em>
                    </button>
                  ))}
                </section>
              );
            })}
        </div>
      ) : (
        <>
          <Table ctx={ctx} k={k} rows={rows.slice(i * 10, i * 10 + 10)} />
          <div className="between">
            <p>{rows.length} records</p>
            <div className="row">
              <button disabled={!i} onClick={() => move(i - 1)}>
                Previous
              </button>
              {i + 1}
              <button
                disabled={(i + 1) * 10 >= rows.length}
                onClick={() => move(i + 1)}
              >
                Next
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
function Reports({ ctx }) {
  const { data, admin } = ctx;
  const [start, from] = useState(""),
    [end, to] = useState(""),
    [employee, assign] = useState("");
  const list = (k, owner = employee) =>
    data[k].filter(
      (t) =>
        (!start || day(t.createdAt) >= start) &&
        (!end || day(t.createdAt) <= end) &&
        (!owner ||
          (t.owner || ctx.lookup("customers", t.customer)?.owner) === owner),
    );
  const rate = (k, s) => {
    const a = list(k);
    return a.length
      ? Math.round(
          (100 * a.filter((x) => s.includes(x.status)).length) / a.length,
        ) + "%"
      : "—";
  };
  const ratings = list("complaints").filter((x) => x.rating);
  const summary = {
    Customers: list("customers").length,
    Conversion: rate("leads", ["Converted"]),
    Approval: rate("loans", ["Approved"]),
    Resolution: rate("complaints", ["Resolved", "Closed"]),
    Satisfaction: ratings.length
      ? (ratings.reduce((a, b) => a + b.rating, 0) / ratings.length).toFixed(
          1,
        ) + "/5"
      : "—",
  };
  const perf = data.employees
    .filter((t) => !employee || t._id === employee)
    .map((t) => ({
      employee: t.name,
      customers: list("customers", t._id).length,
      leads: list("leads", t._id).length,
      converted: list("leads", t._id).filter((l) => l.status === "Converted")
        .length,
      resolved: list("complaints", t._id).filter((l) =>
        ["Resolved", "Closed"].includes(l.status),
      ).length,
    }));
  return (
    <div className="stack">
      <div className="row wrap tools">
        <label>
          Created from
          <input type="date" onChange={(e) => from(e.target.value)} />
        </label>
        <label>
          Through
          <input type="date" onChange={(e) => to(e.target.value)} />
        </label>
        {admin && (
          <label>
            Employee
            <select onChange={(e) => assign(e.target.value)}>
              <option value="">Everyone</option>
              {data.employees.map((t) => (
                <option key={t._id} value={t._id}>
                  {t.name}
                </option>
              ))}
            </select>
          </label>
        )}
        <button className="outline" onClick={() => csv([summary], "summary")}>
          <Download />
          Summary
        </button>
      </div>
      <section className="panel between wrap">
        {Object.entries(summary).map(([k, n]) => (
          <div key={k}>
            <em>{k}</em>
            <strong>{n}</strong>
          </div>
        ))}
      </section>
      <Growth list={list("customers")} />
      <div className="grid">
        {["kyc", "accounts", "loans", "complaints"].map((k) => {
          const a = list(k),
            values = a.map((x) => (k === "accounts" ? x.type : x.status));
          return (
            <section className="panel stack" key={k}>
              <h2>{title(k)}</h2>
              {!a.length && "No records"}
              {[...new Set(values)].map((s) => {
                const count = values.filter((v) => v === s).length;
                return (
                  <div key={s}>
                    <div className="between">
                      {s}
                      <b>{count}</b>
                    </div>
                    <progress max={a.length} value={count} />
                  </div>
                );
              })}
            </section>
          );
        })}
      </div>
      <section className="panel">
        <div className="between">
          <h2>Employee performance</h2>
          <button onClick={() => csv(perf, "employees")}>Export CSV</button>
        </div>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                {Object.keys(perf[0] || {}).map((f) => (
                  <th key={f}>{title(f)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {perf.map((t, i) => (
                <tr key={i}>
                  {Object.values(t).map((v, j) => (
                    <td key={j}>{v}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
createRoot(document.getElementById("root")).render(<App />);

function Workday({ ctx }) {
  const { data, open, add, lookup } = ctx;
  const [selected, pick] = useState(""),
    [list, toggle] = useState(false);
  const task =
    lookup("tasks", selected) ||
    data.tasks
      .filter((x) => x.status !== "Completed")
      .sort((a, b) => a.due.localeCompare(b.due))
      .find((t) => day(t.due) === day()) ||
    data.tasks[0];
  const customer = lookup("customers", task?.customer),
    lead = lookup("leads", task?.lead);
  const items = data.interactions.filter((t) => t.customer === customer?._id);
  return (
    <div className="stack">
      <div className="row">
        <button
          className={list ? "outline" : "primary"}
          onClick={() => toggle(false)}
        >
          My workday
        </button>
        <button
          className={list ? "primary" : "outline"}
          onClick={() => toggle(true)}
        >
          All tasks
        </button>
      </div>
      {list ? (
        <Collection ctx={ctx} k="tasks" />
      ) : (
        <div className="workday">
          <Agenda
            tasks={data.tasks}
            selected={task?._id}
            open={(k, t) => pick(t._id)}
            person={ctx.person}
            add={() => add("tasks")}
          />
          <section className="panel stack">
            {task ? (
              <>
                <div className="between">
                  <h2>{task.title}</h2>
                  <button className="link" onClick={() => open("tasks", task)}>
                    Manage task
                  </button>
                </div>
                <p>
                  {date(task.due)} · {time(task.due)} · {task.status}
                </p>
                {task.notes && <p>{task.notes}</p>}
                {customer ? (
                  <>
                    <div className="box stack">
                      <small>CUSTOMER 360°</small>
                      <div className="row">
                        <Avatar name={customer.name} />
                        <div>
                          <h2>{customer.name}</h2>
                          <em>{customer.email}</em>
                        </div>
                      </div>
                      <div className="between">
                        {customer.phone}
                        <Badge
                          s={
                            "KYC · " +
                            (data.kyc.find((t) => t.customer === customer._id)
                              ?.status || "Not submitted")
                          }
                        />
                      </div>
                      <button
                        className="outline"
                        onClick={() => open("customers", customer)}
                      >
                        Open profile
                      </button>
                    </div>
                    <h3>Interaction history</h3>
                    {!items.length && <p>No interactions recorded.</p>}
                    {items.slice(0, 4).map((t) => (
                      <div key={t._id}>
                        <em>
                          {date(t.createdAt)} · {t.type}
                        </em>
                        {t.notes}
                      </div>
                    ))}
                    <button
                      className="primary"
                      onClick={() =>
                        add("interactions", { customer: customer._id })
                      }
                    >
                      + Log interaction
                    </button>
                  </>
                ) : lead ? (
                  <button
                    className="outline"
                    onClick={() => open("leads", lead)}
                  >
                    Open lead · {lead.name}
                  </button>
                ) : (
                  <p>Contact the administrator to check assignment.</p>
                )}
              </>
            ) : (
              <p>No tasks assigned.</p>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
