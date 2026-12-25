import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import AppLayout from "../components/AppLayout";
import api from "../api/axios";
import {
  CalendarDays,
  ClipboardList,
  FlaskConical,
  Pill,
  Receipt,
  Wallet,
  Clock,
  CheckCircle
} from "lucide-react";

import "./PatientDashboard.css";

export default function PatientDashboard() {
  const { user } = useAuth();

  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const response = await api.get(
          "/patient-portal/dashboard"
        );

        setSummary(response.data.data);
      } catch (err) {
        setError(
          err.response?.data?.message ||
          "Unable to load dashboard"
        );
      } finally {
        setLoading(false);
      }
    };

    fetchDashboard();
  }, []);

  const cards = [
    {
      title: "Total Appointments",
      value: summary?.totalAppointments ?? 0,
      icon: CalendarDays,
      color: "blue",
      path: "/patient/appointments"
    },
    {
      title: "Upcoming Appointments",
      value: summary?.upcomingAppointments ?? 0,
      icon: Clock,
      color: "orange",
      path: "/patient/appointments"
    },
    {
      title: "Completed Appointments",
      value: summary?.completedAppointments ?? 0,
      icon: CheckCircle,
      color: "green",
      path: "/patient/appointments"
    },
    {
      title: "Medical Records",
      value: summary?.medicalRecords ?? 0,
      icon: ClipboardList,
      color: "purple",
      path: "/patient/records"
    },
    {
      title: "Lab Reports",
      value: summary?.labReports ?? 0,
      icon: FlaskConical,
      color: "cyan",
      path: "/patient/lab-reports"
    },
    {
      title: "Prescriptions",
      value: summary?.prescriptions ?? 0,
      icon: Pill,
      color: "pink",
      path: "/patient/prescriptions"
    }
  ];

  return (
    <AppLayout>
      <div className="patient-dashboard">
        <div className="patient-dashboard-heading">
          <div>
            <h1>Patient Dashboard</h1>
            <p>
              Welcome back, {user?.name || "Patient"}.
              View your healthcare information here.
            </p>
          </div>
        </div>

        {loading ? (
          <div className="patient-loading">
            Loading dashboard...
          </div>
        ) : error ? (
          <div className="patient-error">{error}</div>
        ) : (
          <>
            <div className="patient-dashboard-grid">
              {cards.map((card) => {
                const Icon = card.icon;

                return (
                  <div
                    className="patient-stat-card"
                    key={card.title}
                    onClick={() => window.location.assign(card.path)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        window.location.assign(card.path);
                      }
                    }}
                  >
                    <div className={`patient-stat-icon ${card.color}`}>
                      <Icon size={23} />
                    </div>

                    <div>
                      <p>{card.title}</p>
                      <h2>{card.value}</h2>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="patient-billing-overview">
              <div className="patient-section-title">
                <Wallet size={21} />
                <h2>Billing Overview</h2>
              </div>

              <div className="patient-billing-grid">
                <div>
                  <span>Total Billed</span>
                  <h3>
                    ₹{Number(summary?.totalBilled || 0).toFixed(2)}
                  </h3>
                </div>

                <div>
                  <span>Total Paid</span>
                  <h3>
                    ₹{Number(summary?.totalPaid || 0).toFixed(2)}
                  </h3>
                </div>

                <div>
                  <span>Balance Due</span>
                  <h3>
                    ₹{Number(summary?.balanceDue || 0).toFixed(2)}
                  </h3>
                </div>

                <div>
                  <span>Invoices</span>
                  <h3>{summary?.totalInvoices ?? 0}</h3>
                </div>
              </div>

              <button
                className="patient-billing-link"
                onClick={() => window.location.assign("/patient/billing")}
              >
                <Receipt size={17} />
                View Billing History
              </button>
            </div>
          </>
        )}
      </div>
    </AppLayout>
  );
}