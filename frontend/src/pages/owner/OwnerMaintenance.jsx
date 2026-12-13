
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../services/api";
import "./OwnerMaintenance.css";

function OwnerMaintenance() {
    const navigate = useNavigate();

    const [requests, setRequests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");

    // Fetch Maintenance Requests
    const fetchRequests = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await api.get("/maintenance/owner-requests/");

            const data = response.data;

            setRequests(
                Array.isArray(data)
                    ? data
                    : data.results || data.requests || []
            );

        } catch (err) {
            setError(
                err.response?.data?.detail ||
                err.response?.data?.error ||
                "Unable to load maintenance requests."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        Promise.resolve().then(fetchRequests);
    }, []);

    // View Maintenance Details
    const handleViewDetails = (request) => {
        navigate(`/owner/maintenance/${request.id}`, {
            state: { request },
        });
    };

    // Status
    const getStatus = (request) =>
        (request.status || "pending").toLowerCase();

    const getStatusClass = (status) => {
        switch (status) {
            case "pending":
                return "owner-maintenance-status-pending";
            case "in_progress":
                return "owner-maintenance-status-progress";
            case "completed":
                return "owner-maintenance-status-completed";
            case "rejected":
                return "owner-maintenance-status-rejected";
            default:
                return "owner-maintenance-status-default";
        }
    };

    const formatStatus = (status) => {
        return (status || "pending")
            .replaceAll("_", " ")
            .replace(/\b\w/g, (char) => char.toUpperCase());
    };

    const formatDate = (date) => {
        if (!date) return "—";

        return new Date(date).toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
        });
    };

    // Statistics
    const totalRequests = requests.length;

    const pendingRequests = requests.filter(
        (request) => getStatus(request) === "pending"
    ).length;

    const inProgressRequests = requests.filter(
        (request) => getStatus(request) === "in_progress"
    ).length;

    const completedRequests = requests.filter(
        (request) => getStatus(request) === "completed"
    ).length;

    // Search and Filtering
    const filteredRequests = useMemo(() => {
        return requests.filter((request) => {
            const office = request.office_space_details || request.office_space || {};
            const building = office.building || {};
            const tenant = request.tenant_details || request.tenant || {};

            const searchText = [
                request.id,
                request.title,
                request.issue_title,
                request.issue,
                request.description,
                request.problem_description,
                request.category,
                request.status,
                tenant.username,
                tenant.first_name,
                tenant.last_name,
                office.office_number,
                building.building_name,
            ]
                .join(" ")
                .toLowerCase();

            const matchesSearch = searchText.includes(
                search.toLowerCase()
            );

            const matchesStatus =
                statusFilter === "all" ||
                getStatus(request) === statusFilter;

            return matchesSearch && matchesStatus;
        });
    }, [requests, search, statusFilter]);

    return (
        <div className="owner-maintenance-page">

            {/* Header */}
            <div className="owner-maintenance-header">
                <div>
                    <h2>Maintenance</h2>
                    <p>
                        Manage maintenance issues and monitor repair progress.
                    </p>
                </div>

                <button
                    className="owner-maintenance-refresh-btn"
                    onClick={fetchRequests}
                    disabled={loading}
                >
                    <i className="bi bi-arrow-clockwise"></i>
                    Refresh
                </button>
            </div>

            {/* Statistics */}
            <div className="owner-maintenance-stats">

                <div className="owner-maintenance-stat-card">
                    <div className="owner-maintenance-stat-icon blue">
                        <i className="bi bi-tools"></i>
                    </div>
                    <div>
                        <span>Total Requests</span>
                        <h3>{totalRequests}</h3>
                    </div>
                </div>

                <div className="owner-maintenance-stat-card">
                    <div className="owner-maintenance-stat-icon yellow">
                        <i className="bi bi-clock-history"></i>
                    </div>
                    <div>
                        <span>Pending</span>
                        <h3>{pendingRequests}</h3>
                    </div>
                </div>

                <div className="owner-maintenance-stat-card">
                    <div className="owner-maintenance-stat-icon purple">
                        <i className="bi bi-arrow-repeat"></i>
                    </div>
                    <div>
                        <span>In Progress</span>
                        <h3>{inProgressRequests}</h3>
                    </div>
                </div>

                <div className="owner-maintenance-stat-card">
                    <div className="owner-maintenance-stat-icon green">
                        <i className="bi bi-check-circle"></i>
                    </div>
                    <div>
                        <span>Completed</span>
                        <h3>{completedRequests}</h3>
                    </div>
                </div>

            </div>

            {/* Main Content */}
            <div className="owner-maintenance-content">

                <div className="owner-maintenance-content-header">
                    <div>
                        <h5>Maintenance Requests</h5>
                        <p>Issues reported for your rented office spaces.</p>
                    </div>

                    <span className="owner-maintenance-count">
                        {filteredRequests.length} Requests
                    </span>
                </div>

                {/* Search & Filter */}
                <div className="owner-maintenance-filters">

                    <div className="owner-maintenance-search">
                        <i className="bi bi-search"></i>

                        <input
                            type="text"
                            placeholder="Search tenant, building, office or issue..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>

                    <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                    >
                        <option value="all">All Statuses</option>
                        <option value="pending">Pending</option>
                        <option value="in_progress">In Progress</option>
                        <option value="completed">Completed</option>
                        <option value="rejected">Rejected</option>
                    </select>

                </div>

                {/* Error */}
                {error && (
                    <div className="owner-maintenance-error">
                        <i className="bi bi-exclamation-triangle"></i>
                        {error}

                        <button onClick={fetchRequests}>
                            Retry
                        </button>
                    </div>
                )}

                {/* Loading / Empty / Requests */}
                {loading ? (

                    <div className="owner-maintenance-loading">
                        <div className="spinner-border text-primary"></div>
                        <p>Loading maintenance requests...</p>
                    </div>

                ) : filteredRequests.length === 0 ? (

                    <div className="owner-maintenance-empty">
                        <div className="owner-maintenance-empty-icon">
                            <i className="bi bi-tools"></i>
                        </div>

                        <h5>No maintenance requests found</h5>

                        <p>
                            {search || statusFilter !== "all"
                                ? "Try changing your search or filter."
                                : "Tenant maintenance reports will appear here."}
                        </p>
                    </div>

                ) : (

                    <div className="owner-maintenance-list">

                        {filteredRequests.map((request) => {
                            const office = request.office_space_details || request.office_space || {};
                            const building = office.building || {};
                            const tenant = request.tenant_details || request.tenant || {};

                            const tenantName =
                                `${tenant.first_name || ""} ${tenant.last_name || ""}`.trim() ||
                                tenant.username ||
                                "Tenant";

                            const status = getStatus(request);

                            return (
                                <div
                                    className="owner-maintenance-card"
                                    key={request.id}
                                >

                                    {/* Card Header */}
                                    <div className="owner-maintenance-card-header">

                                        <div className="owner-maintenance-title">
                                            <div className="owner-maintenance-icon">
                                                <i className="bi bi-wrench-adjustable"></i>
                                            </div>

                                            <div>
                                                <h6>
                                                    {request.title ||
                                                        request.issue_title ||
                                                        request.category ||
                                                        "Maintenance Issue"}
                                                </h6>

                                                <span>
                                                    Request #{request.id}
                                                </span>
                                            </div>
                                        </div>

                                        <span
                                            className={`owner-maintenance-status ${getStatusClass(
                                                status
                                            )}`}
                                        >
                                            {formatStatus(status)}
                                        </span>

                                    </div>

                                    {/* Description */}
                                    <div className="owner-maintenance-description">
                                        <p>
                                            {request.description ||
                                                request.problem_description ||
                                                request.issue ||
                                                "No description provided."}
                                        </p>
                                    </div>

                                    {/* Details */}
                                    <div className="owner-maintenance-details">

                                        <div className="owner-maintenance-detail">
                                            <span>
                                                <i className="bi bi-person"></i>
                                                Tenant
                                            </span>

                                            <strong>{tenantName}</strong>
                                        </div>

                                        <div className="owner-maintenance-detail">
                                            <span>
                                                <i className="bi bi-building"></i>
                                                Office
                                            </span>

                                            <strong>
                                                {office.office_number
                                                    ? `Office ${office.office_number}`
                                                    : "—"}
                                            </strong>
                                        </div>

                                        <div className="owner-maintenance-detail">
                                            <span>
                                                <i className="bi bi-buildings"></i>
                                                Building
                                            </span>

                                            <strong>
                                                {building.building_name || "—"}
                                            </strong>
                                        </div>

                                        <div className="owner-maintenance-detail">
                                            <span>
                                                <i className="bi bi-calendar3"></i>
                                                Reported Date
                                            </span>

                                            <strong>
                                                {formatDate(
                                                    request.created_at ||
                                                    request.reported_at
                                                )}
                                            </strong>
                                        </div>

                                        <div className="owner-maintenance-detail">
                                            <span>
                                                <i className="bi bi-flag"></i>
                                                Priority
                                            </span>

                                            <strong className="owner-maintenance-priority">
                                                {request.priority
                                                    ? request.priority
                                                        .charAt(0)
                                                        .toUpperCase() +
                                                        request.priority.slice(1)
                                                    : "Normal"}
                                            </strong>
                                        </div>

                                    </div>

                                    {/* View Details */}
                                    <div className="owner-maintenance-card-actions">
                                        <button
                                            className="owner-maintenance-view-details-btn"
                                            onClick={() =>
                                                handleViewDetails(request)
                                            }
                                        >
                                            <i className="bi bi-eye"></i>
                                            View Details
                                        </button>
                                    </div>

                                </div>
                            );
                        })}

                    </div>
                )}

            </div>
        </div>
    );
}

export default OwnerMaintenance;
