import Notification from "../models/Notification.js";
import User from "../models/User.js";
import { emailConfigured, sendEmail } from "./mailer.js";

let io;
export function attachNotificationSocket(socketServer) {
  io = socketServer;
}

export async function notifyUser(recipient, notification) {
  const saved = await Notification.create({ recipient, ...notification });
  io?.to(`user:${recipient}`).emit("notification:new", saved);
  if (emailConfigured()) {
    const user = await User.findById(recipient).select("email");
    if (user) {
      try {
        await sendEmail({ to: user.email, subject: notification.title, text: notification.message });
      } catch (error) {
        console.error("Notification email delivery failed", error.message);
      }
    }
  }
  return saved;
}
