
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import api from '../../services/api'
import { getMediaUrl } from '../../services/urls'
import './TenantMaintenanceDetails.css'

function TenantMaintenanceDetails() {
    const navigate = useNavigate()
    const { id } = useParams()

    const [request, setRequest] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')
    const [cancelling, setCancelling] = useState(false)

    useEffect(() => {
        const fetchRequest = async () => {
            try {
                const response = await api.get(`/maintenance/detail/${id}/`)
                setRequest(response.data)
            } catch (fetchError) {
                setError(
                    fetchError.response?.data?.error ||
                    'Unable to load maintenance request.'
                )
            } finally {
                setLoading(false)
            }
        }

        fetchRequest()
    }, [id])

    const handleCancelRequest = async () => {
        if (!window.confirm('Are you sure you want to cancel this maintenance request?')) {
            return
        }

        setError('')
        setSuccess('')
        setCancelling(true)

        try {
            const response = await api.patch(`/maintenance/cancel/${id}/`)
            setRequest(response.data)
            setSuccess('Maintenance request cancelled successfully.')
        } catch (cancelError) {
            setError(
                cancelError.response?.data?.error ||
                cancelError.response?.data?.detail ||
                'Failed to cancel maintenance request.'
            )
        } finally {
            setCancelling(false)
        }
    }

    const formatDate = (date) => {
        if (!date) return 'N/A'

        return new Date(date).toLocaleString('en-IN', {
            day: '2-digit',
            month: 'long',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        })
    }

    const getStatusClass = (status) => {
        return status?.toLowerCase().replace(/_/g, '-')
    }

    const getPriorityClass = (priority) => {
        return priority?.toLowerCase()
    }

    const getOffice = (office) => {
        if (typeof office === 'object' && office !== null) {
            return office.office_number || `Office #${office.id}`
        }

        return office || 'N/A'
    }

    if (loading) {
        return (
            <div className="tenant-maintenance-details-page">
                <p>Loading maintenance request...</p>
            </div>
        )
    }

    if (!request) {
        return (
            <div className="tenant-maintenance-details-page">
                <div className="tenant-maintenance-details-empty">
                    <h4>Request details unavailable</h4>
                    <p>{error || 'Request details are unavailable.'}</p>

                    <button
                        className="btn btn-primary"
                        onClick={() => navigate('/tenant/maintenance')}
                    >
                        Back to Maintenance
                    </button>
                </div>
            </div>
        )
    }

    const office = request.office_space_details || {}
    const building = office.building || {}
    const tenant = request.tenant_details || {}

    return (
        <div className="tenant-maintenance-details-page">

            <div className="tenant-maintenance-details-header">
                <button
                    className="btn btn-outline-secondary btn-sm"
                    onClick={() => navigate('/tenant/maintenance')}
                >
                    ← Back to Maintenance
                </button>

                <h2>Maintenance Details</h2>
                <p>Full information about your maintenance request.</p>
            </div>

            {error && (
                <div className="alert alert-danger" role="alert">
                    {error}
                </div>
            )}
            {success && (
                <div className="alert alert-success" role="status">
                    {success}
                </div>
            )}

            <div className="tenant-maintenance-details-card">

                {/* Request Header */}
                <div className="tenant-maintenance-details-card-header">
                    <div>
                        <span className="tenant-maintenance-details-category">
                            {request.category?.replace(/_/g, ' ') || 'Other'}
                        </span>

                        <h4>{request.title}</h4>
                        <small>Request #{request.id}</small>
                    </div>

                    <span className={`tenant-maintenance-details-status ${getStatusClass(request.status)}`}>
                        {request.status?.replace(/_/g, ' ') || 'Unknown'}
                    </span>
                </div>

                {/* Description */}
                <div className="tenant-maintenance-details-section">
                    <h5>Issue Description</h5>
                    <p className="tenant-maintenance-details-description">
                        {request.description || 'No description provided.'}
                    </p>
                </div>

                {/* Request Information */}
                <div className="tenant-maintenance-details-section">
                    <h5>Request Information</h5>

                    <div className="tenant-maintenance-details-grid">
                        <div>
                            <span>Request ID</span>
                            <strong>#{request.id}</strong>
                        </div>

                        <div>
                            <span>Category</span>
                            <strong className="text-capitalize">
                                {request.category?.replace(/_/g, ' ') || 'N/A'}
                            </strong>
                        </div>

                        <div>
                            <span>Priority</span>
                            <strong className={`tenant-maintenance-details-priority ${getPriorityClass(request.priority)}`}>
                                {request.priority || 'N/A'}
                            </strong>
                        </div>

                        <div>
                            <span>Status</span>
                            <strong className="text-capitalize">
                                {request.status?.replace(/_/g, ' ') || 'N/A'}
                            </strong>
                        </div>

                        <div>
                            <span>Office Space</span>
                            <strong>{getOffice(office.id ? office : request.office_space)}</strong>
                        </div>

                        <div>
                            <span>Building</span>
                            <strong>{building.building_name || 'N/A'}</strong>
                        </div>

                        <div>
                            <span>Tenant</span>
                            <strong>
                                {[tenant.first_name, tenant.last_name].filter(Boolean).join(' ') || tenant.username || 'You'}
                            </strong>
                        </div>

                        <div>
                            <span>Submitted On</span>
                            <strong>{formatDate(request.created_at)}</strong>
                        </div>

                        <div>
                            <span>Last Updated</span>
                            <strong>{formatDate(request.updated_at)}</strong>
                        </div>
                    </div>
                </div>

                {/* Uploaded Image */}
                {request.image && (
                    <div className="tenant-maintenance-details-section">
                        <h5>Attached Image</h5>

                        <div className="tenant-maintenance-details-image">
                            <img
                                src={getMediaUrl(request.image)}
                                alt="Maintenance issue"
                            />
                        </div>
                    </div>
                )}

                {request.status?.toLowerCase() === 'pending' && (
                    <button
                        type="button"
                        className="btn btn-outline-danger"
                        onClick={handleCancelRequest}
                        disabled={cancelling}
                    >
                        {cancelling ? 'Cancelling...' : 'Cancel Request'}
                    </button>
                )}

            </div>
        </div>
    )
}

export default TenantMaintenanceDetails
