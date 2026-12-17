import "dotenv/config";
import http from "node:http";
import mongoose from "mongoose";
import app from "./app.js";
import { connectDatabase } from "./config/db.js";
import { validateEnvironment } from "./config/env.js";
import { configureSockets } from "./sockets/index.js";

validateEnvironment();
const port = Number(process.env.PORT || 5000);
const server = http.createServer(app);
const io = configureSockets(server);

await connectDatabase();
server.listen(port, () => console.log(`RoomOnRent API listening on port ${port}`));

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => server.close(async () => {
    io.close();
    await mongoose.disconnect();
    process.exit(0);
  }));
}
