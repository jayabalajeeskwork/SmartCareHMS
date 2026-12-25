
import { useCallback, useEffect, useState } from "react";
import {
  CalendarDays,
  CreditCard,
  FileText,
  IndianRupee,
  RefreshCw,
  Wallet
} from "lucide-react";

import api from "../api/axios";
import AppLayout from "../components/AppLayout";
import "./PatientBilling.css";

function PatientBilling() {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchBilling = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/patient-portal/billing");
      setInvoices(response.data.data || []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load your billing history."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBilling();
  }, [fetchBilling]);

  const formatCurrency = (value) =>
    `₹${Number(value || 0).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })}`;

  const formatDate = (value) => {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    });
  };

  const getTotal = (invoice) =>
    Number(
      invoice.totalAmount ??
      invoice.grandTotal ??
      invoice.total ??
      0
    );

  const getPaid = (invoice) =>
    Number(
      invoice.paidAmount ??
      invoice.amountPaid ??
      0
    );

  const getBalance = (invoice) =>
    Number(
      invoice.balanceAmount ??
      invoice.balance ??
      Math.max(0, getTotal(invoice) - getPaid(invoice))
    );

  const getStatusClass = (status) => {
    switch ((status || "").toLowerCase()) {
      case "paid":
        return "patient-billing-status-paid";
      case "partially_paid":
        return "patient-billing-status-partial";
      case "issued":
      case "draft":
        return "patient-billing-status-pending";
      default:
        return "patient-billing-status-default";
    }
  };

  const formatStatus = (status) =>
    (status || "Unavailable")
      .replaceAll("_", " ")
      .replace(/\b\w/g, (letter) => letter.toUpperCase());

  const totalBilled = invoices.reduce(
    (sum, invoice) => sum + getTotal(invoice),
    0
  );

  const totalPaid = invoices.reduce(
    (sum, invoice) => sum + getPaid(invoice),
    0
  );

  const totalBalance = invoices.reduce(
    (sum, invoice) => sum + getBalance(invoice),
    0
  );

  return (
    <AppLayout>
      <div className="patient-billing-page">
        <div className="patient-billing-header">
          <div>
            <span className="patient-billing-eyebrow">
              PATIENT PORTAL
            </span>
            <h1>Billing History</h1>
            <p>Review your hospital invoices, payments and balances.</p>
          </div>

          <button
            type="button"
            className="patient-billing-refresh"
            onClick={fetchBilling}
            disabled={loading}
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>

        <div className="patient-billing-summary-grid">
          <div className="patient-billing-summary-card">
            <div className="patient-billing-summary-icon billed">
              <FileText size={21} />
            </div>
            <div>
              <span>Total Billed</span>
              <strong>{formatCurrency(totalBilled)}</strong>
            </div>
          </div>

          <div className="patient-billing-summary-card">
            <div className="patient-billing-summary-icon paid">
              <CreditCard size={21} />
            </div>
            <div>
              <span>Total Paid</span>
              <strong>{formatCurrency(totalPaid)}</strong>
            </div>
          </div>

          <div className="patient-billing-summary-card">
            <div className="patient-billing-summary-icon balance">
              <Wallet size={21} />
            </div>
            <div>
              <span>Outstanding Balance</span>
              <strong>{formatCurrency(totalBalance)}</strong>
            </div>
          </div>
        </div>

        {error && (
          <div className="patient-billing-error">{error}</div>
        )}

        {loading ? (
          <div className="patient-billing-message">
            Loading your billing history...
          </div>
        ) : invoices.length === 0 ? (
          <div className="patient-billing-empty">
            <div className="patient-billing-empty-icon">
              <IndianRupee size={30} />
            </div>
            <h3>No billing records available</h3>
            <p>Your available invoices will appear here.</p>
          </div>
        ) : (
          <div className="patient-billing-list">
            {invoices.map((invoice) => {
              const items = invoice.items || [];
              const payments = invoice.payments || [];

              return (
                <article
                  className="patient-billing-card"
                  key={invoice._id}
                >
                  <div className="patient-billing-card-header">
                    <div className="patient-billing-invoice-heading">
                      <div className="patient-billing-invoice-icon">
                        <FileText size={20} />
                      </div>

                      <div>
                        <h3>
                          {invoice.invoiceNo || "Hospital Invoice"}
                        </h3>
                        <span>
                          Appointment:{" "}
                          {invoice.appointment?.appointmentNo || "—"}
                        </span>
                      </div>
                    </div>

                    <span
                      className={`patient-billing-status ${getStatusClass(
                        invoice.status
                      )}`}
                    >
                      {formatStatus(invoice.status)}
                    </span>
                  </div>

                  <div className="patient-billing-meta">
                    <div>
                      <CalendarDays size={16} />
                      <span>
                        Invoice Date: {formatDate(invoice.createdAt)}
                      </span>
                    </div>

                    <div>
                      <span>
                        Doctor: {invoice.doctor?.name || "—"}
                      </span>
                    </div>
                  </div>

                  <div className="patient-billing-items">
                    <h4>Invoice Details</h4>

                    {items.length === 0 ? (
                      <p className="patient-billing-no-items">
                        No invoice item details available.
                      </p>
                    ) : (
                      <div className="patient-billing-table-wrapper">
                        <table className="patient-billing-table">
                          <thead>
                            <tr>
                              <th>Description</th>
                              <th>Quantity</th>
                              <th>Unit Price</th>
                              <th>Amount</th>
                            </tr>
                          </thead>

                          <tbody>
                            {items.map((item, index) => (
                              <tr key={item._id || index}>
                                <td data-label="Description">
                                  {item.description ||
                                    item.itemName ||
                                    item.name ||
                                    item.serviceName ||
                                    "Invoice Item"}
                                </td>

                                <td data-label="Quantity">
                                  {item.quantity ?? 1}
                                </td>

                                <td data-label="Unit Price">
                                  {formatCurrency(
                                    item.unitPrice ?? item.price
                                  )}
                                </td>

                                <td data-label="Amount">
                                  <strong>
                                    {formatCurrency(
                                      item.total ??
                                      item.amount ??
                                      Number(item.unitPrice ?? item.price ?? 0) *
                                        Number(item.quantity ?? 1)
                                    )}
                                  </strong>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                  <div className="patient-billing-totals">
                    <div>
                      <span>Invoice Total</span>
                      <strong>{formatCurrency(getTotal(invoice))}</strong>
                    </div>

                    <div>
                      <span>Paid Amount</span>
                      <strong className="patient-billing-paid-value">
                        {formatCurrency(getPaid(invoice))}
                      </strong>
                    </div>

                    <div>
                      <span>Balance Due</span>
                      <strong className="patient-billing-balance-value">
                        {formatCurrency(getBalance(invoice))}
                      </strong>
                    </div>
                  </div>

                  {payments.length > 0 && (
                    <div className="patient-billing-payments">
                      <h4>Payment History</h4>

                      {payments.map((payment, index) => (
                        <div
                          className="patient-billing-payment-row"
                          key={payment._id || index}
                        >
                          <div>
                            <strong>
                              {formatCurrency(payment.amount)}
                            </strong>
                            <span>
                              {payment.method || "Payment"}
                              {payment.reference
                                ? ` · ${payment.reference}`
                                : ""}
                            </span>
                          </div>

                          <span>
                            {formatDate(
                              payment.paidAt ||
                              payment.paymentDate ||
                              payment.createdAt
                            )}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </AppLayout>
  );
}

export default PatientBilling;
