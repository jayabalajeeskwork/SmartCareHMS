import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../api/axios";

import {
  LayoutDashboard,
  Users,
  UserRound,
  CalendarDays,
  Stethoscope,
  FlaskConical,
  Pill,
  Receipt,
  Settings,
  LogOut,
  Menu,
  X,
  Bell,
  ClipboardList,
  BarChart3,
  CheckCheck
} from "lucide-react";

import "./AppLayout.css";

const menus = {
  admin: [
    { label: "Overview", path: "/admin", icon: LayoutDashboard },
    { label: "User Management", path: "/admin/users", icon: Users },
    { label: "Patients", path: "/admin/patients", icon: UserRound },
    { label: "Appointments", path: "/admin/appointments", icon: CalendarDays },
    { label: "Doctors", path: "/admin/doctors", icon: Stethoscope },
    { label: "Laboratory", path: "/admin/laboratory", icon: FlaskConical },
    { label: "Lab Test Prices", path: "/admin/lab-tests", icon: ClipboardList },
    { label: "Pharmacy", path: "/pharmacy/medicines", icon: Pill },
    { label: "Billing", path: "/admin/billing", icon: Receipt },
    { label: "Reports & Analytics", path: "/admin/reports", icon: BarChart3 },
    { label: "Settings", path: "/admin/settings", icon: Settings }
  ],

  doctor: [
    { label: "Overview", path: "/doctor", icon: LayoutDashboard },
    { label: "My Patients", path: "/doctor/patients", icon: UserRound },
    { label: "Appointments", path: "/doctor/appointments", icon: CalendarDays },
    { label: "Consultations", path: "/doctor/appointments", icon: Stethoscope },
    { label: "Lab Requests", path: "/doctor/lab-requests", icon: FlaskConical },
    { label: "Lab Reports", path: "/doctor/lab-reports", icon: FlaskConical }
  ],

  receptionist: [
    { label: "Overview", path: "/receptionist", icon: LayoutDashboard },
    { label: "Patients", path: "/receptionist/patients", icon: UserRound },
    { label: "Appointments", path: "/receptionist/appointments", icon: CalendarDays }
  ],

  lab_staff: [
    { label: "Overview", path: "/lab", icon: LayoutDashboard },
    { label: "Lab Requests", path: "/lab/requests", icon: FlaskConical },
    { label: "Reports", path: "/lab/reports", icon: Receipt }
  ],

  pharmacist: [
    { label: "Overview", path: "/pharmacy/medicines", icon: LayoutDashboard },
    { label: "Prescriptions", path: "/pharmacy/prescriptions", icon: Receipt },
    { label: "Medicines", path: "/pharmacy/medicines", icon: Pill }
  ],

  patient: [
    { label: "Overview", path: "/patient", icon: LayoutDashboard },
    { label: "My Appointments", path: "/patient/appointments", icon: CalendarDays },
    { label: "Medical Records", path: "/patient/records", icon: Receipt },
    { label: "Lab Reports", path: "/patient/lab-reports", icon: FlaskConical },
    { label: "My Prescriptions", path: "/patient/prescriptions", icon: Pill },
    { label: "Billing History", path: "/patient/billing", icon: Receipt },
    { label: "My Profile", path: "/patient/profile", icon: UserRound }
  ]
};

export default function AppLayout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [open, setOpen] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationLoading, setNotificationLoading] = useState(false);

  const items = menus[user?.role] || [];

  const isActive = (path) => {
    if (
      path === "/admin" ||
      path === "/doctor" ||
      path === "/receptionist" ||
      path === "/lab" ||
      path === "/patient"
    ) {
      return location.pathname === path;
    }

    return (
      location.pathname === path ||
      location.pathname.startsWith(`${path}/`)
    );
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  // Load notifications for the currently logged-in user.
  const loadNotifications = async () => {
    try {
      setNotificationLoading(true);

      const response = await api.get("/notifications", {
        params: {
          page: 1,
          limit: 20
        }
      });

      setNotifications(response.data.data || []);
      setUnreadCount(response.data.unreadCount || 0);
    } catch (error) {
      console.error(
        "Unable to load notifications:",
        error.response?.data?.message || error.message
      );
    } finally {
      setNotificationLoading(false);
    }
  };

  useEffect(() => {
    if (!user) return;

    loadNotifications();

    const interval = setInterval(() => {
      loadNotifications();
    }, 30000);

    return () => clearInterval(interval);
  }, [user?._id]);

  const handleNotificationToggle = () => {
    const nextState = !notificationOpen;
    setNotificationOpen(nextState);

    if (nextState) {
      loadNotifications();
    }
  };

  const handleMarkRead = async (notificationId) => {
    try {
      await api.patch(`/notifications/${notificationId}/read`);

      setNotifications((prev) =>
        prev.map((notification) =>
          notification._id === notificationId
            ? {
                ...notification,
                isRead: true,
                readAt: new Date()
              }
            : notification
        )
      );

      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (error) {
      console.error(
        "Unable to mark notification as read:",
        error.response?.data?.message || error.message
      );
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.patch("/notifications/read-all");

      setNotifications((prev) =>
        prev.map((notification) => ({
          ...notification,
          isRead: true,
          readAt: notification.readAt || new Date()
        }))
      );

      setUnreadCount(0);
    } catch (error) {
      console.error(
        "Unable to mark notifications as read:",
        error.response?.data?.message || error.message
      );
    }
  };

  const formatNotificationDate = (date) => {
    if (!date) return "";

    return new Date(date).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit"
    });
  };

  return (
    <div className="app-layout">
      {open && (
        <button
          className="sidebar-overlay"
          aria-label="Close navigation"
          onClick={() => setOpen(false)}
        />
      )}

      <aside className={`app-sidebar ${open ? "sidebar-open" : ""}`}>
        <div className="sidebar-brand">
          <div className="brand-logo">SC</div>

          <div>
            <h2>SmartCare</h2>
            <span>Hospital Management</span>
          </div>

          <button
            className="sidebar-close"
            onClick={() => setOpen(false)}
            aria-label="Close sidebar"
          >
            <X size={20} />
          </button>
        </div>

        <div className="sidebar-user">
          <div className="user-avatar">
            {user?.name?.charAt(0)?.toUpperCase() || "U"}
          </div>

          <div className="sidebar-user-info">
            <strong>{user?.name}</strong>
            <span>{user?.hospitalId}</span>
            <small>{user?.role?.replace("_", " ")}</small>
          </div>
        </div>

        <p className="sidebar-section-label">MAIN MENU</p>

        <nav className="sidebar-navigation">
          {items.map((item, index) => {
            const Icon = item.icon;
            const active = isActive(item.path);

            return (
              <button
                key={`${item.path}-${index}`}
                className={`sidebar-link ${active ? "active" : ""}`}
                onClick={() => {
                  navigate(item.path);
                  setOpen(false);
                }}
              >
                <Icon size={19} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <button
            className="sidebar-link logout-link"
            onClick={handleLogout}
          >
            <LogOut size={19} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      <main className="app-main">
        <header className="app-topbar">
          <button
            className="sidebar-menu-button"
            onClick={() => setOpen(true)}
            aria-label="Open navigation"
          >
            <Menu size={23} />
          </button>

          <div className="topbar-title">
            SmartCare HMS
          </div>

          <div className="topbar-right">
            <div className="notification-wrapper">
              <button
                type="button"
                className="notification-bell-button"
                onClick={handleNotificationToggle}
                aria-label={`Notifications, ${unreadCount} unread`}
                aria-expanded={notificationOpen}
              >
                <Bell size={19} />

                {unreadCount > 0 && (
                  <span className="notification-count">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </button>

              {notificationOpen && (
                <div className="notification-dropdown">
                  <div className="notification-header">
                    <div>
                      <h3>Notifications</h3>
                      <span>
                        {unreadCount} unread
                      </span>
                    </div>

                    <button
                      type="button"
                      className="notification-close"
                      onClick={() => setNotificationOpen(false)}
                      aria-label="Close notifications"
                    >
                      <X size={18} />
                    </button>
                  </div>

                  {unreadCount > 0 && (
                    <button
                      type="button"
                      className="notification-mark-all"
                      onClick={handleMarkAllRead}
                    >
                      <CheckCheck size={15} />
                      Mark all as read
                    </button>
                  )}

                  <div className="notification-list">
                    {notificationLoading &&
                    notifications.length === 0 ? (
                      <div className="notification-empty">
                        Loading notifications...
                      </div>
                    ) : notifications.length === 0 ? (
                      <div className="notification-empty">
                        <Bell size={25} />
                        <p>No notifications yet</p>
                      </div>
                    ) : (
                      notifications.map((notification) => (
                        <div
                          key={notification._id}
                          className={`notification-item ${
                            notification.isRead ? "read" : "unread"
                          }`}
                        >
                          <div className="notification-item-content">
                            <div className="notification-item-title">
                              <strong>{notification.title}</strong>

                              {!notification.isRead && (
                                <span className="notification-unread-dot" />
                              )}
                            </div>

                            <p>{notification.message}</p>

                            <small>
                              {formatNotificationDate(
                                notification.createdAt
                              )}
                            </small>
                          </div>

                          {!notification.isRead && (
                            <button
                              type="button"
                              className="notification-read-button"
                              onClick={() =>
                                handleMarkRead(notification._id)
                              }
                            >
                              Mark read
                            </button>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <span>{user?.name}</span>
          </div>
        </header>

        <section className="app-page-content">
          {children}
        </section>
      </main>
    </div>
  );
}