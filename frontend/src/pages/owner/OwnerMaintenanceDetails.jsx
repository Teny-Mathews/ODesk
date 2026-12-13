
import { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import api from "../../services/api";
import { getMediaUrl } from "../../services/urls";
import "./OwnerMaintenanceDetails.css";

function OwnerMaintenanceDetails() {
    const location = useLocation();
    const navigate = useNavigate();
    const { id } = useParams();

    const [request, setRequest] = useState(location.state?.request || null);
    const [loading, setLoading] = useState(!location.state?.request);
    const [error, setError] = useState("");
    const [selectedStatus, setSelectedStatus] = useState(
        location.state?.request?.status || "pending"
    );
    const [saving, setSaving] = useState(false);
    const [success, setSuccess] = useState("");

    // Fetch Maintenance Request
    const fetchRequest = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const response = await api.get(`/maintenance/detail/${id}/`);
            const foundRequest = response.data;

            setRequest(foundRequest);
            setSelectedStatus(foundRequest.status || "pending");

        } catch (err) {
            setError(
                err.response?.data?.detail ||
                "Unable to load maintenance request."
            );
        } finally {
            setLoading(false);
        }
    }, [id]);

    useEffect(() => {
        Promise.resolve().then(fetchRequest);
    }, [fetchRequest]);

    // Update Maintenance Status
    const handleUpdateStatus = async () => {
        try {
            setSaving(true);
            setError("");
            setSuccess("");

            const response = await api.patch(
                `/maintenance/update/${id}/`,
                {
                    status: selectedStatus
                }
            );

            setRequest(response.data);
            setSelectedStatus(response.data.status);

            setSuccess("Maintenance status updated successfully.");

        } catch (err) {
            setError(
                err.response?.data?.error ||
                err.response?.data?.detail ||
                "Unable to update maintenance status."
            );
        } finally {
            setSaving(false);
        }
    };

    // Loading
    if (loading) {
        return (
            <div className="owner-maintenance-details-page">
                <div className="owner-maintenance-details-error">
                    <div className="spinner-border text-primary"></div>
                    <p>Loading maintenance request...</p>
                </div>
            </div>
        );
    }

    // Request Not Found
    if (!request) {
        return (
            <div className="owner-maintenance-details-page">
                <div className="owner-maintenance-details-error">
                    <h2>Request not found</h2>
                    <p>
                        {error || "Maintenance request details are unavailable."}
                    </p>

                    <button onClick={() => navigate("/owner/maintenance")}>
                        Back to Maintenance
                    </button>
                </div>
            </div>
        );
    }

    const office = request.office_space_details || request.office_space || {};
    const building = office.building || {};
    const tenant = request.tenant_details || request.tenant || {};

    const tenantName =
        `${tenant.first_name || ""} ${tenant.last_name || ""}`.trim() ||
        tenant.username ||
        "Tenant";

    const status = (request.status || "pending").toLowerCase();

    const formatStatus = (value) => {
        return (value || "pending")
            .replaceAll("_", " ")
            .replace(/\b\w/g, (char) => char.toUpperCase());
    };

    const getStatusClass = (value) => {
        switch (value) {
            case "pending":
                return "owner-maintenance-details-status-pending";
            case "in_progress":
                return "owner-maintenance-details-status-progress";
            case "completed":
                return "owner-maintenance-details-status-completed";
            case "rejected":
                return "owner-maintenance-details-status-rejected";
            case "cancelled":
                return "owner-maintenance-details-status-rejected";
            default:
                return "owner-maintenance-details-status-default";
        }
    };

    const formatDate = (date) => {
        if (!date) return "Not available";

        return new Date(date).toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
        });
    };

    const formatDateTime = (date) => {
        if (!date) return "Not available";

        return new Date(date).toLocaleString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        });
    };

    const priority = request.priority || "medium";

    const priorityLabel =
        priority.charAt(0).toUpperCase() + priority.slice(1);

    const isFinalStatus =
        status === "completed" ||
        status === "rejected" ||
        status === "cancelled";

    return (
        <div className="owner-maintenance-details-page">

            {/* Header */}
            <div className="owner-maintenance-details-header">
                <div>
                    <h2>Maintenance Request Details</h2>
                    <p>Detailed information about the maintenance issue.</p>
                </div>

                <button
                    className="owner-maintenance-details-back-btn"
                    onClick={() => navigate("/owner/maintenance")}
                >
                    <i className="bi bi-arrow-left"></i>
                    Back to Maintenance
                </button>
            </div>

            {/* Error and Success Messages */}
            {error && (
                <div className="owner-maintenance-details-error">
                    <i className="bi bi-exclamation-triangle"></i>
                    {error}
                </div>
            )}

            {success && (
                <div className="owner-maintenance-details-success">
                    <i className="bi bi-check-circle"></i>
                    {success}
                </div>
            )}

            {/* Summary */}
            <div className="owner-maintenance-details-summary">

                <div className="owner-maintenance-details-summary-top">
                    <div className="owner-maintenance-details-icon">
                        <i className="bi bi-wrench-adjustable"></i>
                    </div>

                    <div>
                        <span className="owner-maintenance-details-request-id">
                            Request #{request.id}
                        </span>

                        <h3>{request.title || "Maintenance Issue"}</h3>
                    </div>
                </div>

                <div className="owner-maintenance-details-summary-badges">

                    <span
                        className={`owner-maintenance-details-status ${getStatusClass(status)}`}
                    >
                        {formatStatus(status)}
                    </span>

                    <span className={`owner-maintenance-details-priority priority-${priority.toLowerCase()}`}>
                        {priorityLabel} Priority
                    </span>

                </div>

            </div>

            {/* Issue Description */}
            <div className="owner-maintenance-details-card">

                <h3>
                    <i className="bi bi-card-text"></i>
                    Issue Description
                </h3>

                <div className="owner-maintenance-details-description">
                    {request.description || "No description provided."}
                </div>

                <div className="owner-maintenance-details-info-row">
                    <span>Category</span>
                    <strong>
                        {request.category
                            ? request.category.replaceAll("_", " ")
                                .replace(/\b\w/g, (char) => char.toUpperCase())
                            : "Not specified"}
                    </strong>
                </div>

                <div className="owner-maintenance-details-info-row">
                    <span>Reported Date</span>
                    <strong>
                        {formatDate(request.created_at)}
                    </strong>
                </div>

                {request.image && (
                    <div className="owner-maintenance-details-image">
                        <h4>Issue Image</h4>
                        <img
                            src={getMediaUrl(request.image)}
                            alt="Maintenance issue"
                        />
                    </div>
                )}

            </div>

            {/* Tenant Information */}
            <div className="owner-maintenance-details-card">

                <h3>
                    <i className="bi bi-person"></i>
                    Tenant Information
                </h3>

                <div className="owner-maintenance-details-tenant">

                    <div className="owner-maintenance-details-avatar">
                        {tenantName.charAt(0).toUpperCase()}
                    </div>

                    <div>
                        <strong>{tenantName}</strong>
                        <p>Tenant</p>
                    </div>

                </div>

                <div className="owner-maintenance-details-info-row">
                    <span>Tenant Username</span>
                    <strong>{tenant.username || "Not available"}</strong>
                </div>

                <div className="owner-maintenance-details-info-row">
                    <span>Tenant ID</span>
                    <strong>
                        {tenant.id || request.tenant || "Not available"}
                    </strong>
                </div>

            </div>

            {/* Property Information */}
            <div className="owner-maintenance-details-card">

                <h3>
                    <i className="bi bi-building"></i>
                    Property Information
                </h3>

                <div className="owner-maintenance-details-info-row">
                    <span>Building</span>
                    <strong>{building.building_name || "Not available"}</strong>
                </div>

                <div className="owner-maintenance-details-info-row">
                    <span>Building ID</span>
                    <strong>
                        {building.id || office.building || "Not available"}
                    </strong>
                </div>

                <div className="owner-maintenance-details-info-row">
                    <span>Office Number</span>
                    <strong>{office.office_number || "Not available"}</strong>
                </div>

                <div className="owner-maintenance-details-info-row">
                    <span>Office ID</span>
                    <strong>
                        {office.id || request.office_space || "Not available"}
                    </strong>
                </div>

            </div>

            {/* Request Timeline */}
            <div className="owner-maintenance-details-card">

                <h3>
                    <i className="bi bi-clock-history"></i>
                    Request Timeline
                </h3>

                <div className="owner-maintenance-details-timeline">

                    <div className="owner-maintenance-details-timeline-item">
                        <div className="timeline-dot submitted"></div>

                        <div>
                            <strong>Request Submitted</strong>
                            <p>{formatDateTime(request.created_at)}</p>
                        </div>
                    </div>

                    {request.updated_at &&
                        request.updated_at !== request.created_at && (
                            <div className="owner-maintenance-details-timeline-item">
                                <div className="timeline-dot updated"></div>

                                <div>
                                    <strong>Last Updated</strong>
                                    <p>{formatDateTime(request.updated_at)}</p>
                                </div>
                            </div>
                        )}

                </div>

            </div>

            {/* Update Status */}
            <div className="owner-maintenance-details-card">

                <h3>
                    <i className="bi bi-clipboard-check"></i>
                    Manage Maintenance Status
                </h3>

                <div className="owner-maintenance-details-current-status">

                    <span
                        className={`owner-maintenance-details-status ${getStatusClass(status)}`}
                    >
                        {formatStatus(status)}
                    </span>

                    <p>
                        {status === "pending"
                            ? "This maintenance request is waiting to be addressed."
                            : status === "in_progress"
                                ? "Maintenance work is currently in progress."
                                : status === "completed"
                                    ? "This maintenance request has been completed."
                                    : status === "rejected"
                                        ? "This maintenance request has been rejected."
                                        : "This maintenance request has been cancelled."}
                    </p>

                </div>

                {!isFinalStatus && (
                    <div className="owner-maintenance-details-status-form">

                        <label htmlFor="maintenance-status">
                            Update Status
                        </label>

                        <select
                            id="maintenance-status"
                            value={selectedStatus}
                            onChange={(e) => {
                                setSelectedStatus(e.target.value);
                                setSuccess("");
                            }}
                            disabled={saving}
                        >
                            {(
                                status === "pending"
                                    ? ["in_progress", "rejected"]
                                    : status === "in_progress"
                                        ? ["completed", "rejected"]
                                        : []
                            ).map((nextStatus) => (
                                <option key={nextStatus} value={nextStatus}>
                                    {formatStatus(nextStatus)}
                                </option>
                            ))}
                        </select>

                        <button
                            onClick={handleUpdateStatus}
                            disabled={
                                saving ||
                                selectedStatus === status
                            }
                        >
                            <i className="bi bi-check-circle"></i>
                            {saving ? "Saving..." : "Save Status"}
                        </button>

                    </div>
                )}

            </div>

            {/* Footer */}
            <div className="owner-maintenance-details-footer">
                <button
                    onClick={() => navigate("/owner/maintenance")}
                >
                    <i className="bi bi-arrow-left"></i>
                    Back to Maintenance Requests
                </button>
            </div>

        </div>
    );
}

export default OwnerMaintenanceDetails;
