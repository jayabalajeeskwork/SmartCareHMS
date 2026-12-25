
import { useEffect, useState } from "react";
import api from "../../api/axios";
import AppLayout from "../../components/AppLayout";
import "./BillingManagement.css";

const currency = (value) =>
  Number(value || 0).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR"
  });

const formatDate = (value) => {
  if (!value) return "—";

  return new Date(value).toLocaleDateString("en-IN");
};

const statusLabels = {
  draft: "Draft",
  issued: "Pending",
  partially_paid: "Partially Paid",
  paid: "Paid",
  cancelled: "Cancelled"
};

export default function BillingManagement() {
  const [invoices, setInvoices] = useState([]);
  const [appointments, setAppointments] = useState([]);

  const [selectedAppointment, setSelectedAppointment] = useState("");
  const [selectedInvoice, setSelectedInvoice] = useState(null);

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");

  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [transactionReference, setTransactionReference] = useState("");

  const [loading, setLoading] = useState(true);
  const [appointmentsLoading, setAppointmentsLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [refreshingInvoice, setRefreshingInvoice] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // Load invoices
  const loadInvoices = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/billing", {
        params: {
          search,
          status: status || undefined
        }
      });

      setInvoices(response.data.invoices || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load invoices"
      );
    } finally {
      setLoading(false);
    }
  };

  // Load completed appointments
  const loadCompletedAppointments = async () => {
    try {
      setAppointmentsLoading(true);

      const response = await api.get("/appointments", {
        params: { status: "completed" }
      });

      const completedAppointments =
        response.data.data || [];

      setAppointments(completedAppointments);

      setSelectedAppointment((currentId) => {
        if (
          currentId &&
          !completedAppointments.some(
            (item) => String(item._id) === String(currentId)
          )
        ) {
          return "";
        }

        return currentId;
      });
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load completed appointments"
      );
    } finally {
      setAppointmentsLoading(false);
    }
  };

  // Refresh invoice list and appointments
  const refreshPage = async () => {
    await Promise.all([
      loadInvoices(),
      loadCompletedAppointments()
    ]);
  };

  useEffect(() => {
    refreshPage();
  }, []);

  // Generate invoice for selected appointment
  const handleGenerate = async () => {
    if (!selectedAppointment) {
      setError("Please select a completed appointment.");
      return;
    }

    // Verify appointment exists in loaded list
    const selected = appointments.find(
      (item) =>
        String(item._id) === String(selectedAppointment)
    );

    if (!selected) {
      setError(
        "Selected appointment is invalid. Please refresh the page."
      );
      return;
    }

    try {
      setSaving(true);
      setError("");
      setMessage("");

      const response = await api.post(
        `/billing/generate/${selected._id}`
      );

      const invoice = response.data.invoice;

      if (!invoice) {
        throw new Error(
          "Invoice was not returned by the server."
        );
      }

      setSelectedInvoice(invoice);
      setSelectedAppointment("");
      setPaymentAmount("");

      setMessage(
        response.data.message ||
        "Invoice generated successfully."
      );

      await loadInvoices();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        "Unable to generate invoice"
      );

      if (err.response?.data?.invoice) {
        setSelectedInvoice(err.response.data.invoice);
      }
    } finally {
      setSaving(false);
    }
  };

  // Open invoice details
  const openInvoice = async (id) => {
    try {
      setError("");
      setMessage("");

      const response = await api.get(`/billing/${id}`);

      setSelectedInvoice(response.data.invoice);
      setPaymentAmount("");
      setTransactionReference("");
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load invoice details"
      );
    }
  };

  // Refresh selected invoice details from backend
  const refreshSelectedInvoice = async () => {
    if (!selectedInvoice?._id) return;

    try {
      setRefreshingInvoice(true);
      setError("");

      const response = await api.get(
        `/billing/${selectedInvoice._id}`
      );

      setSelectedInvoice(response.data.invoice);

      await loadInvoices();

      setMessage("Invoice details refreshed successfully.");
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to refresh invoice details"
      );
    } finally {
      setRefreshingInvoice(false);
    }
  };

  // Issue invoice
  const handleIssue = async () => {
    if (!selectedInvoice) return;

    try {
      setSaving(true);
      setError("");
      setMessage("");

      const response = await api.patch(
        `/billing/${selectedInvoice._id}/issue`
      );

      setSelectedInvoice(response.data.invoice);
      setMessage(response.data.message);

      await loadInvoices();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to issue invoice"
      );
    } finally {
      setSaving(false);
    }
  };

  // Record payment
  const handlePayment = async (e) => {
    e.preventDefault();

    if (!selectedInvoice) return;

    const amount = Number(paymentAmount);

    if (!Number.isFinite(amount) || amount <= 0) {
      setError("Enter a valid payment amount.");
      return;
    }

    if (amount > Number(selectedInvoice.balanceDue)) {
      setError(
        "Payment amount cannot exceed the outstanding balance."
      );
      return;
    }

    try {
      setSaving(true);
      setError("");
      setMessage("");

      const response = await api.post(
        `/billing/${selectedInvoice._id}/payments`,
        {
          amount,
          paymentMethod,
          transactionReference: transactionReference.trim()
        }
      );

      setSelectedInvoice(response.data.invoice);
      setPaymentAmount("");
      setTransactionReference("");

      setMessage(
        response.data.message ||
        "Payment recorded successfully."
      );

      await loadInvoices();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to record payment"
      );
    } finally {
      setSaving(false);
    }
  };

  // Close invoice details
  const closeInvoice = () => {
    setSelectedInvoice(null);
    setPaymentAmount("");
    setTransactionReference("");
  };

  // Summary calculations
  const totalInvoices = invoices.length;

  const paidInvoices = invoices.filter(
    (item) => item.status === "paid"
  ).length;

  const pendingInvoices = invoices.filter(
    (item) =>
      ["issued", "partially_paid"].includes(item.status)
  ).length;

  const outstanding = invoices.reduce(
    (sum, item) =>
      sum + Number(item.balanceDue || 0),
    0
  );

  return (
    <AppLayout>
      <div className="billing-page">

        <div className="billing-header">
          <div>
            <h1>Billing Management</h1>
            <p>
              Generate invoices and manage hospital payments.
            </p>
          </div>

          <button
            type="button"
            onClick={refreshPage}
            disabled={loading || appointmentsLoading}
          >
            Refresh
          </button>
        </div>

        {message && (
          <div className="billing-success">
            {message}
          </div>
        )}

        {error && (
          <div className="billing-error">
            {error}
          </div>
        )}

        {/* Billing Summary */}
        <div className="billing-summary">
          <div>
            <span>Invoices Shown</span>
            <strong>{totalInvoices}</strong>
          </div>

          <div>
            <span>Paid Invoices</span>
            <strong>{paidInvoices}</strong>
          </div>

          <div>
            <span>Pending Invoices</span>
            <strong>{pendingInvoices}</strong>
          </div>

          <div>
            <span>Outstanding Balance</span>
            <strong>{currency(outstanding)}</strong>
          </div>
        </div>

        {/* Generate Invoice */}
        <section className="billing-card">
          <h2>Generate Invoice</h2>

          <p>
            Select a completed appointment to calculate its
            consultation, laboratory and pharmacy charges.
          </p>

          <div className="billing-generate-row">
            <select
              value={selectedAppointment}
              onChange={(e) =>
                setSelectedAppointment(e.target.value)
              }
              disabled={appointmentsLoading || saving}
            >
              <option value="">
                Select completed appointment
              </option>

              {appointments.map((appointment) => (
                <option
                  key={appointment._id}
                  value={appointment._id}
                >
                  {appointment.appointmentNo} -{" "}
                  {appointment.patient?.name || "Patient"} (
                  {appointment.patient?.hospitalId || "—"})
                </option>
              ))}
            </select>

            <button
              type="button"
              disabled={
                saving ||
                appointmentsLoading ||
                !selectedAppointment
              }
              onClick={handleGenerate}
            >
              {saving ? "Generating..." : "Generate Invoice"}
            </button>
          </div>

          {appointmentsLoading && (
            <p className="billing-muted">
              Loading completed appointments...
            </p>
          )}

          {!appointmentsLoading &&
            appointments.length === 0 && (
              <p className="billing-muted">
                No completed appointments available.
              </p>
            )}
        </section>

        {/* Invoice List */}
        <section className="billing-card">
          <div className="billing-table-heading">
            <h2>Invoices</h2>

            <div className="billing-filters">
              <input
                type="search"
                placeholder="Search invoice, patient or mobile"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    loadInvoices();
                  }
                }}
              />

              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                <option value="">All Statuses</option>
                <option value="draft">Draft</option>
                <option value="issued">Pending</option>
                <option value="partially_paid">
                  Partially Paid
                </option>
                <option value="paid">Paid</option>
                <option value="cancelled">Cancelled</option>
              </select>

              <button
                type="button"
                onClick={loadInvoices}
                disabled={loading}
              >
                Search
              </button>
            </div>
          </div>

          {loading ? (
            <p className="billing-muted">
              Loading invoices...
            </p>
          ) : invoices.length === 0 ? (
            <p className="billing-muted">
              No invoices found.
            </p>
          ) : (
            <div className="billing-table-wrap">
              <table className="billing-table">
                <thead>
                  <tr>
                    <th>Invoice No</th>
                    <th>Patient</th>
                    <th>Date</th>
                    <th>Total</th>
                    <th>Paid</th>
                    <th>Balance</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {invoices.map((invoice) => (
                    <tr key={invoice._id}>
                      <td>{invoice.invoiceNo}</td>

                      <td>
                        <strong>
                          {invoice.patient?.name || "—"}
                        </strong>

                        <small>
                          {invoice.patient?.mobile || ""}
                        </small>
                      </td>

                      <td>
                        {formatDate(invoice.createdAt)}
                      </td>

                      <td>
                        {currency(invoice.grandTotal)}
                      </td>

                      <td>
                        {currency(invoice.amountPaid)}
                      </td>

                      <td>
                        {currency(invoice.balanceDue)}
                      </td>

                      <td>
                        <span
                          className={`billing-status ${invoice.status}`}
                        >
                          {statusLabels[invoice.status] ||
                            invoice.status}
                        </span>
                      </td>

                      <td>
                        <button
                          type="button"
                          className="billing-view-button"
                          onClick={() =>
                            openInvoice(invoice._id)
                          }
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Invoice Details */}
        {selectedInvoice && (
          <section className="billing-card billing-detail">

            <div className="billing-detail-heading">
              <div>
                <h2>Invoice Details</h2>
                <p>{selectedInvoice.invoiceNo}</p>
              </div>

              <div>
                <button
                  type="button"
                  onClick={refreshSelectedInvoice}
                  disabled={refreshingInvoice}
                >
                  {refreshingInvoice
                    ? "Refreshing..."
                    : "Refresh Invoice"}
                </button>

                <button
                  type="button"
                  onClick={closeInvoice}
                >
                  Close
                </button>
              </div>
            </div>

            {/* Patient Information */}
            <div className="billing-patient-info">
              <div>
                <span>Patient</span>
                <strong>
                  {selectedInvoice.patient?.name || "—"}
                </strong>
              </div>

              <div>
                <span>Mobile</span>
                <strong>
                  {selectedInvoice.patient?.mobile || "—"}
                </strong>
              </div>

              <div>
                <span>Doctor</span>
                <strong>
                  {selectedInvoice.doctor?.name || "—"}
                </strong>
              </div>

              <div>
                <span>Appointment</span>
                <strong>
                  {selectedInvoice.appointment?.appointmentNo ||
                    "—"}
                </strong>
              </div>
            </div>

            {/* Invoice Items */}
            <div className="billing-table-wrap">
              <table className="billing-table">
                <thead>
                  <tr>
                    <th>Description</th>
                    <th>Category</th>
                    <th>Quantity</th>
                    <th>Unit Price</th>
                    <th>Total</th>
                  </tr>
                </thead>

                <tbody>
                  {selectedInvoice.items?.length > 0 ? (
                    selectedInvoice.items.map((item) => (
                      <tr key={item._id}>
                        <td>{item.description}</td>
                        <td>{item.sourceType}</td>
                        <td>{item.quantity}</td>
                        <td>
                          {currency(item.unitPrice)}
                        </td>
                        <td>
                          {currency(item.total)}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="5">
                        No invoice items found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Invoice Totals */}
            <div className="billing-totals">
              <p>
                Subtotal
                <strong>
                  {currency(selectedInvoice.subtotal)}
                </strong>
              </p>

              <p>
                Discount
                <strong>
                  {currency(selectedInvoice.discount)}
                </strong>
              </p>

              <p>
                Tax
                <strong>
                  {currency(selectedInvoice.tax)}
                </strong>
              </p>

              <p>
                Grand Total
                <strong>
                  {currency(selectedInvoice.grandTotal)}
                </strong>
              </p>

              <p>
                Amount Paid
                <strong>
                  {currency(selectedInvoice.amountPaid)}
                </strong>
              </p>

              <p>
                Balance Due
                <strong>
                  {currency(selectedInvoice.balanceDue)}
                </strong>
              </p>
            </div>

            {/* Issue Invoice */}
            {selectedInvoice.status === "draft" && (
              <button
                type="button"
                className="billing-primary"
                disabled={saving}
                onClick={handleIssue}
              >
                {saving ? "Processing..." : "Issue Invoice"}
              </button>
            )}

            {/* Record Payment */}
            {["issued", "partially_paid"].includes(
              selectedInvoice.status
            ) && (
              <form
                className="billing-payment-form"
                onSubmit={handlePayment}
              >
                <h3>Record Payment</h3>

                <div className="billing-payment-grid">
                  <div>
                    <label>Payment Amount (₹)</label>

                    <input
                      type="number"
                      min="0.01"
                      max={selectedInvoice.balanceDue}
                      step="0.01"
                      value={paymentAmount}
                      onChange={(e) =>
                        setPaymentAmount(e.target.value)
                      }
                      required
                    />
                  </div>

                  <div>
                    <label>Payment Method</label>

                    <select
                      value={paymentMethod}
                      onChange={(e) =>
                        setPaymentMethod(e.target.value)
                      }
                    >
                      <option value="cash">Cash</option>
                      <option value="upi">UPI</option>
                      <option value="card">Card</option>
                      <option value="bank_transfer">
                        Bank Transfer
                      </option>
                      <option value="other">Other</option>
                    </select>
                  </div>

                  <div>
                    <label>Transaction Reference</label>

                    <input
                      value={transactionReference}
                      onChange={(e) =>
                        setTransactionReference(e.target.value)
                      }
                      placeholder="Optional"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="billing-primary"
                  disabled={saving}
                >
                  {saving ? "Saving..." : "Record Payment"}
                </button>
              </form>
            )}

            {/* Payment History */}
            {selectedInvoice.payments?.length > 0 && (
              <div className="billing-payment-history">
                <h3>Payment History</h3>

                {selectedInvoice.payments.map((payment) => (
                  <div key={payment._id}>
                    <span>
                      {payment.paymentNo} ·{" "}
                      {payment.paymentMethod}
                    </span>

                    <strong>
                      {currency(payment.amount)}
                    </strong>
                  </div>
                ))}
              </div>
            )}

            {/* Print Invoice */}
            <button
              type="button"
              className="billing-print-button"
              onClick={() => window.print()}
            >
              Print Invoice
            </button>

          </section>
        )}

      </div>
    </AppLayout>
  );
}
