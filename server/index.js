import { connect, close, production } from "./db.js";
import { app } from "./app.js";
import { seed } from "./seed.js";
await connect();
await seed();
const port = Number(process.env.PORT || 4000);
const server = app.listen(port, production ? "0.0.0.0" : "127.0.0.1", () =>
  console.log("Finora ready at http://127.0.0.1:" + port),
);
for (const signal of ["SIGINT", "SIGTERM"])
  process.once(signal, async () => {
    server.close();
    await close();
    process.exit();
  });
