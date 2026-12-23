
import { useEffect, useState } from "react";
import api from "../../api/axios";
import { useAuth } from "../../context/AuthContext";
import AppLayout from "../../components/AppLayout";
import "./AdminDashboard.css";

const initialStats = {
  totalUsers: 0,
  totalPatients: 0,
  totalDoctors: 0,
  totalReceptionists: 0,
  totalLabStaff: 0,
  totalPharmacists: 0
};

export default function AdminDashboard() {
  const { user } = useAuth();

  const [stats, setStats] = useState(initialStats);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const response = await api.get("/admin/summary");
        setStats(response.data.data);
      } catch (err) {
        setError(
          err.response?.data?.message ||
          "Unable to load dashboard statistics"
        );
      } finally {
        setLoading(false);
      }
    };

    loadDashboard();
  }, []);

  const cards = [
    {
      title: "Total Users",
      value: stats.totalUsers,
      icon: "♙",
      color: "blue"
    },
    {
      title: "Total Patients",
      value: stats.totalPatients,
      icon: "♡",
      color: "green"
    },
    {
      title: "Total Doctors",
      value: stats.totalDoctors,
      icon: "⚕",
      color: "purple"
    },
    {
      title: "Receptionists",
      value: stats.totalReceptionists,
      icon: "▣",
      color: "orange"
    },
    {
      title: "Lab Staff",
      value: stats.totalLabStaff,
      icon: "⚗",
      color: "cyan"
    },
    {
      title: "Pharmacists",
      value: stats.totalPharmacists,
      icon: "✚",
      color: "pink"
    }
  ];

  const modules = [
    "Patient Management",
    "Doctor Management",
    "Appointments",
    "Consultation",
    "Laboratory",
    "Pharmacy",
    "Billing & Admissions",
    "Reports"
  ];

  return (
    <AppLayout>
      <div className="admin-content">

        {/* Welcome Section */}
        <div className="admin-welcome">
          <div>
            <h1>Hello, {user?.name}!</h1>
            <p>
              Here is an overview of registered users in your hospital.
            </p>
          </div>

          <span className="admin-role-badge">ADMIN</span>
        </div>

        {/* Hospital Overview */}
        <div className="admin-section-heading">
          <h2>Hospital Overview</h2>
          <p>Live counts from your hospital database</p>
        </div>

        {loading ? (
          <div className="admin-message">
            Loading dashboard statistics...
          </div>
        ) : error ? (
          <div className="admin-error">{error}</div>
        ) : (
          <div className="admin-stats-grid">
            {cards.map((card) => (
              <div className="admin-stat-card" key={card.title}>
                <div className={`admin-stat-icon ${card.color}`}>
                  {card.icon}
                </div>

                <div>
                  <p>{card.title}</p>
                  <h3>{card.value}</h3>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Hospital Modules */}
        <div className="admin-section-heading">
          <h2>Hospital Modules</h2>
          <p>
            Modules will become active as we implement them.
          </p>
        </div>

        <div className="admin-module-grid">
          {modules.map((name) => (
            <div className="admin-module-card" key={name}>
              <span>✚</span>
              <strong>{name}</strong>
              <small>Coming in upcoming phase</small>
            </div>
          ))}
        </div>

        <footer className="admin-footer">
          SmartCare HMS · Single Hospital Management System
        </footer>

      </div>
    </AppLayout>
  );
}
