import React, { useState as state } from "react";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Check,
  Landmark,
  ArrowUpRight,
  Phone,
  Mail,
  CalendarDays,
  Clock3,
} from "lucide-react";
import { title } from "./schema";
export async function api(path, data) {
  const res = await fetch(
    "/api/" + path,
    data
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Finora": "1" },
          body: JSON.stringify(data),
        }
      : {},
  );
  const payload = await res.json();
  if (!res.ok) throw Error(payload.error);
  return payload;
}
export const money = (n) =>
  "₹" + Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 });
export const day = (d = new Date()) => new Date(d).toLocaleDateString("sv-SE");
export const date = (
  d,
  opts = { day: "numeric", month: "short", year: "numeric" },
) => (d ? new Date(d).toLocaleDateString("en-GB", opts) : "—");
export const time = (d) =>
  new Date(d).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
export const short = (x) => "FN-" + x.slice(-6).toUpperCase();
export const initials = (s) =>
  s
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
export function Logo() {
  return (
    <div className="logo">
      <svg width="35" height="35" viewBox="-20 -20 40 40">
        {Array.from({ length: 12 }, (_, i) => (
          <path
            key={i}
            d="M0 -19 Q8 -12 0 -3 Q-3 -13 0 -19"
            transform={"rotate(" + i * 30 + ")"}
            fill="currentColor"
          />
        ))}
      </svg>
      Finora
    </div>
  );
}
export function Waves() {
  return (
    <svg
      className="waves"
      viewBox="0 0 800 140"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {Array.from({ length: 52 }, (_, i) => (
        <path
          key={i}
          d={
            "M-10 " +
            (95 + i) +
            " Q115 " +
            (i * 3 - 18) +
            " 235 " +
            (94 + i * 0.74) +
            " T490 " +
            (76 + i) +
            " Q580 " +
            (i * 4 - 20) +
            " 700 " +
            (92 - i * 0.8) +
            " T880 " +
            (10 + i * 3)
          }
          fill="none"
          stroke="currentColor"
          strokeWidth=".48"
        />
      ))}
    </svg>
  );
}
export function Login({ demo, reload }) {
  const [mode, set] = state("login"),
    [msg, say] = state(""),
    [busy, wait] = state(false);
  const change = (x) => {
    say("");
    set(x);
  };
  async function send(values) {
    wait(true);
    try {
      await api("auth/" + mode, values);
      if (mode === "login") await reload();
      else {
        change(mode === "forgot" ? "reset" : "login");
        say(
          mode === "forgot"
            ? demo
              ? "Check your server terminal for the reset code."
              : "Check your email for a reset code."
            : "Done. Please sign in.",
        );
      }
    } catch (e) {
      say(e.message);
    } finally {
      wait(false);
    }
  }
  return (
    <main className="login">
      <section>
        <Logo />
        <div>
          <small>FINORA &nbsp; / &nbsp; RELATIONSHIP BANKING</small>
          <h1>
            Every relationship
            <br />
            has a <i>story.</i>
          </h1>
          <p>
            Customers, conversations and next steps.
            <br />
            One shared banking workspace.
          </p>
        </div>
        <Waves />
      </section>
      <article>
        <form
          key={mode}
          onSubmit={(e) => {
            e.preventDefault();
            send(Object.fromEntries(new FormData(e.target)));
          }}
        >
          <small>
            <Landmark size={17} /> GHAZIABAD BRANCH
          </small>
          <h1>
            {
              {
                login: "Welcome back",
                register: "Customer sign up",
                forgot: "Forgot password?",
                reset: "Reset password",
              }[mode]
            }
          </h1>
          {mode === "register" && (
            <>
              <label>
                Full name
                <input required name="name" />
              </label>
              <label>
                Mobile
                <input required name="phone" pattern="[0-9]{10}" />
              </label>
            </>
          )}
          {mode !== "reset" ? (
            <label>
              Email address
              <input
                name="email"
                type="email"
                required
                placeholder="name@example.com"
              />
            </label>
          ) : (
            <label>
              Reset code
              <input required name="token" />
            </label>
          )}
          {mode !== "forgot" && (
            <label>
              Password
              <input
                name="password"
                type="password"
                required
                minLength={10}
                placeholder="At least 10 characters"
              />
            </label>
          )}
          {msg && <p role="alert">{msg}</p>}
          <button className="primary" disabled={busy}>
            {busy
              ? "Please wait…"
              : mode === "login"
                ? "Sign in"
                : mode === "forgot"
                  ? "Send code"
                  : mode === "register"
                    ? "Create account"
                    : "Update password"}
            <ArrowRight />
          </button>
          <div className="between">
            {mode === "login" ? (
              <>
                <button type="button" onClick={() => change("forgot")}>
                  Forgot password?
                </button>
                <button type="button" onClick={() => change("register")}>
                  Register customer
                </button>
              </>
            ) : (
              <button type="button" onClick={() => change("login")}>
                Back to login
              </button>
            )}
          </div>
          {demo && mode === "login" && (
            <div className="demo">
              <small>EXPLORE WITH DEMO DATA</small>
              <div className="row">
                {["Admin", "Employee", "Customer"].map((x) => (
                  <button
                    className="outline"
                    type="button"
                    key={x}
                    disabled={busy}
                    onClick={() =>
                      send({
                        email: x.toLowerCase() + "@finora.test",
                        password: "Finora@123",
                      })
                    }
                  >
                    {x}
                  </button>
                ))}
              </div>
            </div>
          )}
        </form>
      </article>
    </main>
  );
}
export function Badge({ s }) {
  return (
    <span
      className={
        "badge " +
        (/Inactive|Rejected|Overdue|Lost|High/.test(s)
          ? "red"
          : /Pending|Open|Submitted|requested|New|review|Medium/.test(s)
            ? "amber"
            : "")
      }
    >
      {s}
    </span>
  );
}
export function Avatar({ name }) {
  return (
    <span className={"avatar tone" + (name.charCodeAt(0) % 4)}>
      {initials(name)}
    </span>
  );
}
export function Growth({ list }) {
  const [range, set] = state(6);
  const months = Array.from(
    { length: range },
    (_, i) =>
      new Date(
        new Date().getFullYear(),
        new Date().getMonth() - range + i + 2,
        1,
      ),
  );
  const counts = months.map(
    (d) => list.filter((x) => new Date(x.createdAt) < d).length,
  );
  const low = Math.min(...counts),
    high = Math.max(...counts),
    points = counts.map((n, i) => [
      8 + (i * 364) / (range - 1),
      89 - (74 * (n - low)) / (high - low || 1),
    ]);
  return (
    <div className="hero">
      <Waves />
      <div className="between">
        <h2>Customer portfolio</h2>
        <select
          aria-label="Chart period"
          value={range}
          onChange={(e) => set(+e.target.value)}
        >
          {[3, 6, 9].map((n) => (
            <option key={n} value={n}>
              Last {n} months
            </option>
          ))}
        </select>
      </div>
      <div className="plot">
        <div>
          <strong>{list.length.toLocaleString("en-IN")}</strong>Customers
          <p>
            <ArrowUpRight size={16} /> {high - low} added since{" "}
            {date(new Date(months[0] - 1), { month: "short" })}
          </p>
        </div>
        <div>
          <svg viewBox="0 0 380 115">
            {[15, 52, 89].map((y) => (
              <path
                key={y}
                d={"M8 " + y + "h364"}
                stroke="#ffffff40"
                strokeDasharray="3 4"
              />
            ))}
            <polyline
              points={points.join(" ")}
              fill="none"
              stroke="#a7efc2"
              strokeWidth="2.5"
            />
            {points.map(([x, y], i) => (
              <g key={i}>
                <circle cx={x} cy={y} r="4" fill="#a7efc2">
                  <title>{counts[i]} customers</title>
                </circle>
                <text
                  x={x}
                  y={111}
                  fontSize="11"
                  fill="#efefdd"
                  textAnchor="middle"
                >
                  {date(new Date(months[i] - 1), { month: "short" })}
                </text>
              </g>
            ))}
          </svg>
        </div>
      </div>
    </div>
  );
}
export function Agenda({ tasks, open, add, person, selected }) {
  const [shift, set] = state(0);
  const days = Array.from({ length: 5 }, (_, i) => {
    let d = new Date();
    d.setDate(d.getDate() + shift + i - 2);
    return d;
  });
  const list = tasks
    .filter((t) => day(t.due) === day(days[2]) && t.status !== "Completed")
    .sort((a, b) => a.due.localeCompare(b.due));
  return (
    <section className="panel agenda">
      <div className="between">
        <h2>
          {shift
            ? date(days[2], { month: "short", day: "numeric" })
            : "Today’s agenda"}
        </h2>
        <button className="link" onClick={add}>
          + Add task
        </button>
      </div>
      <div className="week">
        <button aria-label="Previous day" onClick={() => set(shift - 1)}>
          <ChevronLeft />
        </button>
        {days.map((d, i) => (
          <button
            key={i}
            className={i === 2 ? "selected" : ""}
            onClick={() => set(shift + i - 2)}
          >
            {date(d, { weekday: "short" })}
            <b>{d.getDate()}</b>
          </button>
        ))}
        <button aria-label="Next day" onClick={() => set(shift + 1)}>
          <ChevronRight />
        </button>
      </div>
      {list.map((t) => {
        let Icon =
          { Call: Phone, Email: Mail, Meeting: CalendarDays }[t.type] || Clock3;
        return (
          <button
            className={selected === t._id ? "event chosen" : "event"}
            key={t._id}
            onClick={() => open("tasks", t)}
          >
            <span>
              {time(t.due)}
              <em>{t.type}</em>
            </span>
            <div>
              <b>{person(t)}</b>
              <em>
                <Icon size={13} />
                {t.title}
              </em>
            </div>
          </button>
        );
      })}
      {!list.length && <p>No pending tasks on this day.</p>}
      {shift !== 0 && <button onClick={() => set(0)}>Return to today</button>}
    </section>
  );
}
export function csv(rows, k) {
  const cols = [
    ...new Set(
      rows.flatMap((x) =>
        Object.keys(x).filter((f) => typeof x[f] !== "object"),
      ),
    ),
  ];
  const quote = (v) =>
    '"' +
    String(v ?? "")
      .replace(/^[=+@\-\t\r]/, "'$&")
      .replaceAll('"', '""') +
    '"';
  const a = document.createElement("a");
  a.download = "Finora-" + k + ".csv";
  a.href = URL.createObjectURL(
    new Blob(
      [
        [cols, ...rows.map((x) => cols.map((c) => x[c]))]
          .map((row) => row.map(quote).join(","))
          .join("\r\n"),
      ],
      { type: "text/csv" },
    ),
  );
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
