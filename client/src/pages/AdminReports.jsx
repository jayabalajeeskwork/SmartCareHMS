import React, { useEffect, useState } from "react";
import api from "../api/axios";
import AppLayout from "../components/AppLayout";
import "./AdminReports.css";

// Convert API status data into a consistent array.
const normalizeStatusData = (data) => {
  if (Array.isArray(data)) {
    return data;
  }

  if (!data || typeof data !== "object") {
    return [];
  }

  // Handle a single status object.
  if ("_id" in data || "status" in data) {
    return [data];
  }

  // Handle status objects such as:
  // { scheduled: 5, completed: 10 }
  return Object.entries(data).map(([status, value]) => ({
    _id: status,
    count: Number(
      typeof value === "object" ? (value?.count ?? 0) : (value ?? 0),
    ),
  }));
};

const StatusTable = ({ title, data }) => (
  <div className="report-panel">
    <h3>{title}</h3>

    {data.length === 0 ? (
      <p className="report-empty">No records available.</p>
    ) : (
      <div className="report-table-wrapper">
        <table className="report-table">
          <thead>
            <tr>
              <th>Status</th>
              <th>Count</th>
            </tr>
          </thead>

          <tbody>
            {data.map((item, index) => (
              <tr key={`${item._id || item.status}-${index}`}>
                <td>{item._id || item.status || "Unknown"}</td>
                <td>{item.count || 0}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )}
  </div>
);

const AdminReports = () => {
  const [reports, setReports] = useState(null);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const loadReports = async (startDate = from, endDate = to) => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/admin/reports", {
        params: {
          ...(startDate && { from: startDate }),
          ...(endDate && { to: endDate }),
        },
      });

      if (!response.data?.data) {
        throw new Error("Invalid reports response from server.");
      }

      setReports(response.data.data);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to load reports. Please check the backend API.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReports("", "");
    // Initial report load only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleApplyFilter = () => {
    if (from && to && from > to) {
      setError("From date cannot be later than To date.");
      return;
    }

    loadReports(from, to);
  };

  const handleClearFilter = () => {
    setFrom("");
    setTo("");
    loadReports("", "");
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(Number(amount || 0));
  };

  const appointmentStatuses = normalizeStatusData(
    reports?.appointments?.byStatus,
  );

  const laboratoryStatuses = normalizeStatusData(reports?.laboratory?.byStatus);

  const prescriptionStatuses = normalizeStatusData(reports?.pharmacy?.byStatus);

  const doctors = Array.isArray(reports?.doctors) ? reports.doctors : [];

  return (
    <AppLayout>
      <div className="admin-reports-page">
        {/* Page Header */}
        <div className="reports-header">
          <div>
            <h1>Reports & Analytics</h1>
            <p>Hospital performance and operational reports</p>
          </div>

          <button
            className="reports-refresh-btn"
            onClick={() => loadReports()}
            disabled={loading}
          >
            {loading ? "Loading..." : "↻ Refresh"}
          </button>
        </div>

        {/* Date Filter */}
        <div className="reports-filter-panel">
          <div className="report-filter-field">
            <label>From Date</label>

            <input
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
            />
          </div>

          <div className="report-filter-field">
            <label>To Date</label>

            <input
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
            />
          </div>

          <button
            className="reports-apply-btn"
            onClick={handleApplyFilter}
            disabled={loading}
          >
            Apply Filter
          </button>

          <button
            className="reports-clear-btn"
            onClick={handleClearFilter}
            disabled={loading}
          >
            Clear
          </button>
        </div>

        {error && <div className="reports-error">{error}</div>}

        {loading && !reports && (
          <div className="reports-loading">Loading hospital reports...</div>
        )}

        {reports && (
          <>
            {/* Overview */}
            <div className="reports-section-heading">
              <h2>Overview</h2>
              <span>Selected reporting period</span>
            </div>

            <div className="reports-summary-grid">
              <div className="report-summary-card blue">
                <div className="summary-icon">📅</div>
                <div>
                  <p>Total Appointments</p>
                  <h2>{reports.appointments?.total || 0}</h2>
                </div>
              </div>

              <div className="report-summary-card green">
                <div className="summary-icon">₹</div>
                <div>
                  <p>Total Revenue Collected</p>
                  <h2>{formatCurrency(reports.revenue?.totalCollected)}</h2>
                </div>
              </div>

              <div className="report-summary-card purple">
                <div className="summary-icon">🧪</div>
                <div>
                  <p>Laboratory Requests</p>
                  <h2>{reports.laboratory?.total || 0}</h2>
                </div>
              </div>

              <div className="report-summary-card orange">
                <div className="summary-icon">👥</div>
                <div>
                  <p>New Patient Registrations</p>
                  <h2>{reports.patients?.newRegistrations || 0}</h2>
                </div>
              </div>
            </div>

            {/* Financial Reports */}
            <div className="reports-section-heading">
              <h2>Financial Reports</h2>
            </div>

            <div className="reports-summary-grid financial-grid">
              <div className="report-summary-card">
                <p>Total Invoices</p>
                <h2>{reports.revenue?.invoiceCount || 0}</h2>
              </div>

              <div className="report-summary-card">
                <p>Total Billed</p>
                <h2>{formatCurrency(reports.revenue?.totalBilled)}</h2>
              </div>

              <div className="report-summary-card">
                <p>Amount Collected</p>
                <h2 className="positive-value">
                  {formatCurrency(reports.revenue?.totalCollected)}
                </h2>
              </div>

              <div className="report-summary-card">
                <p>Outstanding Balance</p>
                <h2 className="negative-value">
                  {formatCurrency(reports.revenue?.totalOutstanding)}
                </h2>
              </div>
            </div>

            {/* Appointment Reports */}
            <div className="reports-section-heading">
              <h2>Appointment Reports</h2>
            </div>

            <div className="reports-two-column">
              <StatusTable
                title="Appointment Status"
                data={appointmentStatuses}
              />

              <div className="report-panel">
                <h3>Appointment Summary</h3>

                <div className="report-detail-list">
                  <div>
                    <span>Total Appointments</span>
                    <strong>{reports.appointments?.total || 0}</strong>
                  </div>

                  <div>
                    <span>Payment Records</span>
                    <strong>{reports.revenue?.paymentCount || 0}</strong>
                  </div>
                </div>
              </div>
            </div>

            {/* Doctor Performance */}
            <div className="reports-section-heading">
              <h2>Doctor Performance</h2>
            </div>

            <div className="report-panel">
              {doctors.length === 0 ? (
                <p className="report-empty">
                  No doctor appointment records available.
                </p>
              ) : (
                <div className="report-table-wrapper">
                  <table className="report-table">
                    <thead>
                      <tr>
                        <th>Doctor</th>
                        <th>Total Appointments</th>
                        <th>Completed</th>
                        <th>Cancelled</th>
                      </tr>
                    </thead>

                    <tbody>
                      {doctors.map((doctor, index) => (
                        <tr key={doctor.doctorId || index}>
                          <td>{doctor.doctorName || "Unknown Doctor"}</td>
                          <td>{doctor.totalAppointments || 0}</td>
                          <td>{doctor.completedAppointments || 0}</td>
                          <td>{doctor.cancelledAppointments || 0}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Laboratory Reports */}
            <div className="reports-section-heading">
              <h2>Laboratory Reports</h2>
            </div>

            <div className="reports-two-column">
              <StatusTable
                title="Laboratory Request Status"
                data={laboratoryStatuses}
              />

              <div className="report-panel">
                <h3>Laboratory Summary</h3>

                <div className="report-detail-list">
                  <div>
                    <span>Total Lab Requests</span>
                    <strong>{reports.laboratory?.total || 0}</strong>
                  </div>
                </div>
              </div>
            </div>

            {/* Pharmacy Reports */}
            <div className="reports-section-heading">
              <h2>Pharmacy Reports</h2>
            </div>

            <div className="reports-summary-grid">
              <div className="report-summary-card">
                <p>Total Prescriptions</p>
                <h2>{reports.pharmacy?.totalPrescriptions || 0}</h2>
              </div>

              <div className="report-summary-card">
                <p>Dispensing Records</p>
                <h2>{reports.pharmacy?.dispensingCount || 0}</h2>
              </div>

              <div className="report-summary-card">
                <p>Quantity Dispensed</p>
                <h2>{reports.pharmacy?.totalQuantityDispensed || 0}</h2>
              </div>

              <div className="report-summary-card">
                <p>Dispensing Value</p>
                <h2>{formatCurrency(reports.pharmacy?.dispensingValue)}</h2>
              </div>
            </div>

            <div className="reports-two-column">
              <StatusTable
                title="Prescription Status"
                data={prescriptionStatuses}
              />
            </div>

            {/* Footer */}
            <div className="reports-footer">
              Reports are generated from hospital records for the selected date
              range.
            </div>
          </>
        )}
      </div>
    </AppLayout>
  );
};

export default AdminReports;
