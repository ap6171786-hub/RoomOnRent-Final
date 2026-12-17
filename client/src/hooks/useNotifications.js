import { useEffect, useState } from "react";
import { io } from "socket.io-client";
import api from "../services/api";
import { useToast } from "../context/ToastContext";

export function useNotifications(user) {
  const { showToast } = useToast();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!user) {
      setNotifications([]);
      setUnreadCount(0);
      return undefined;
    }
    let active = true;
    api.get("/notifications").then(({ data }) => {
      if (active) {
        setNotifications(data.notifications);
        setUnreadCount(data.unreadCount);
      }
    }).catch(() => {
      if (active) showToast("Notifications could not be loaded.", "error");
    });

    const base = (import.meta.env.VITE_API_URL || "http://localhost:5000/api").replace(/\/api\/?$/, "");
    const socket = io(base, { withCredentials: true, transports: ["websocket", "polling"] });
    socket.on("notification:new", (notification) => {
      setNotifications((items) => [notification, ...items].slice(0, 40));
      setUnreadCount((count) => count + 1);
    });
    return () => {
      active = false;
      socket.disconnect();
    };
  }, [user, showToast]);

  const markRead = async (id) => {
    await api.patch(`/notifications/${id}/read`);
    setNotifications((items) => items.map((item) => item._id === id ? { ...item, readAt: new Date().toISOString() } : item));
    setUnreadCount((count) => Math.max(0, count - 1));
  };
  const markAllRead = async () => {
    await api.patch("/notifications/read-all");
    setNotifications((items) => items.map((item) => ({ ...item, readAt: item.readAt || new Date().toISOString() })));
    setUnreadCount(0);
  };

  return { notifications, unreadCount, markRead, markAllRead };
}
