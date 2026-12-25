
import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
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
  ClipboardList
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
    { label: "My Records", path: "/patient/records", icon: Receipt }
  ]
};

export default function AppLayout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [open, setOpen] = useState(false);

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
          {items.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.path);

            return (
              <button
                key={item.path}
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
            <Bell size={19} />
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
