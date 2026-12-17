import jwt from "jsonwebtoken";
import { Server } from "socket.io";
import User from "../models/User.js";
import { attachNotificationSocket } from "../services/notifications.js";

export function configureSockets(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: (process.env.CLIENT_URL || "http://localhost:5173").split(",").map((origin) => origin.trim()),
      credentials: true
    }
  });

  io.use(async (socket, next) => {
    try {
      const cookieHeader = socket.handshake.headers.cookie || "";
      const token = cookieHeader.split(";").map((part) => part.trim()).find((part) => part.startsWith("accessToken="))?.slice("accessToken=".length);
      const payload = token && jwt.verify(decodeURIComponent(token), process.env.JWT_ACCESS_SECRET);
      if (!payload || payload.type !== "access" || !(await User.exists({ _id: payload.sub }))) return next(new Error("Authentication required"));
      socket.data.userId = payload.sub;
      next();
    } catch {
      next(new Error("Authentication required"));
    }
  });
  io.on("connection", (socket) => socket.join(`user:${socket.data.userId}`));
  attachNotificationSocket(io);
  return io;
}
