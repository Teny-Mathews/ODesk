import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../services/api'
import { getMediaUrl } from '../../services/urls'
import { isRentalCurrent } from '../../utils/rentalPresentation'
import './TenantMaintenance.css'

function TenantMaintenance() {
    const navigate = useNavigate()

    const [requests, setRequests] = useState([])
    const [rentals, setRentals] = useState([])
    const [loading, setLoading] = useState(true)
    const [submitting, setSubmitting] = useState(false)
    const [cancellingId, setCancellingId] = useState(null)
    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')
    const [showForm, setShowForm] = useState(false)

    const [formData, setFormData] = useState({
        office_space: '',
        title: '',
        description: '',
        category: 'other',
        priority: 'medium',
        image: null
    })

    const fetchData = async () => {
        try {
            const [maintenanceResponse, rentalResponse] = await Promise.all([
                api.get('/maintenance/my-requests/'),
                api.get('/rentals/myrentals/')
            ])

            setRequests(maintenanceResponse.data)
            setRentals(rentalResponse.data)
        } catch (error) {
            console.error(error)
            setError('Failed to load maintenance requests.')
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        Promise.resolve().then(fetchData)
    }, [])

    const approvedRentals = rentals.filter(
        rental => isRentalCurrent(rental)
    )

    const handleChange = (e) => {
        const { name, value } = e.target

        setFormData({
            ...formData,
            [name]: value
        })
    }

    const handleImageChange = (e) => {
        setFormData({
            ...formData,
            image: e.target.files[0] || null
        })
    }

    const resetForm = () => {
        setFormData({
            office_space: '',
            title: '',
            description: '',
            category: 'other',
            priority: 'medium',
            image: null
        })

        setShowForm(false)
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError('')
        setSuccess('')
        setSubmitting(true)

        const data = new FormData()
        data.append('office_space', formData.office_space)
        data.append('title', formData.title)
        data.append('description', formData.description)
        data.append('category', formData.category)
        data.append('priority', formData.priority)

        if (formData.image) {
            data.append('image', formData.image)
        }

        try {
            await api.post('/maintenance/create/', data)

            setSuccess('Maintenance request submitted successfully.')
            resetForm()
            await fetchData()
        } catch (error) {
            console.error(error)

            const errorData = error.response?.data
            const errorMessage = typeof errorData === 'object'
                ? Object.values(errorData).flat().join(' ')
                : errorData

            setError(errorMessage || 'Failed to submit maintenance request.')
        } finally {
            setSubmitting(false)
        }
    }

    const handleCancelRequest = async (request) => {
        if (!window.confirm('Are you sure you want to cancel this maintenance request?')) {
            return
        }

        setError('')
        setSuccess('')
        setCancellingId(request.id)

        try {
            await api.patch(`/maintenance/cancel/${request.id}/`)
            setSuccess('Maintenance request cancelled successfully.')
            await fetchData()
        } catch (cancelError) {
            setError(
                cancelError.response?.data?.error ||
                cancelError.response?.data?.detail ||
                'Failed to cancel maintenance request.'
            )
        } finally {
            setCancellingId(null)
        }
    }

    const getStatusClass = (status) => {
        return status?.toLowerCase().replace(/_/g, '-')
    }

    const getPriorityClass = (priority) => {
        return priority?.toLowerCase()
    }

    // Navigate to Maintenance Details
    const handleViewDetails = (request) => {
        navigate(`/tenant/maintenance/${request.id}`, {
            state: { request }
        })
    }

    if (loading) {
        return (
            <div className="tenant-maintenance-page">
                <p>Loading maintenance requests...</p>
            </div>
        )
    }

    return (
        <div className="tenant-maintenance-page">

            {/* Header */}
            <div className="tenant-maintenance-header">
                <div>
                    <h2>Maintenance Requests</h2>
                    <p>Report issues and track office maintenance updates.</p>
                </div>

                <button
                    className="btn btn-primary"
                    onClick={() => {
                        setError('')
                        setSuccess('')
                        setShowForm(!showForm)
                    }}
                >
                    {showForm ? 'Close Form' : '+ New Request'}
                </button>
            </div>

            {/* Alerts */}
            {error && (
                <div className="alert alert-danger">
                    {error}
                </div>
            )}

            {success && (
                <div className="alert alert-success">
                    {success}
                </div>
            )}

            {/* Create Form */}
            {showForm && (
                <div className="tenant-maintenance-form-card">
                    <h5>Submit Maintenance Request</h5>

                    <form onSubmit={handleSubmit}>

                        <div className="mb-3">
                            <label className="form-label">
                                Office Space
                            </label>

                            <select
                                name="office_space"
                                className="form-select"
                                value={formData.office_space}
                                onChange={handleChange}
                                required
                            >
                                <option value="">Select rented office</option>

                                {approvedRentals.map(rental => (
                                    <option
                                        key={rental.id}
                                        value={rental.office_space}
                                    >
                                        Rental #{rental.id} - {
                                            rental.office_space_details?.building?.building_name || 'Building'
                                        }, Office {
                                            rental.office_space_details?.office_number || rental.office_space
                                        }
                                    </option>
                                ))}
                            </select>

                            {approvedRentals.length === 0 && (
                                <small className="text-muted">
                                    You need an active rental to submit a maintenance request.
                                </small>
                            )}
                        </div>

                        <div className="mb-3">
                            <label className="form-label">
                                Request Title
                            </label>

                            <input
                                type="text"
                                name="title"
                                className="form-control"
                                placeholder="e.g. AC not working"
                                value={formData.title}
                                onChange={handleChange}
                                maxLength="200"
                                required
                            />
                        </div>

                        <div className="mb-3">
                            <label className="form-label">
                                Category
                            </label>

                            <select
                                name="category"
                                className="form-select"
                                value={formData.category}
                                onChange={handleChange}
                                required
                            >
                                <option value="plumbing">Plumbing</option>
                                <option value="electrical">Electrical</option>
                                <option value="ac_hvac">AC / HVAC</option>
                                <option value="furniture">Furniture</option>
                                <option value="cleaning">Cleaning</option>
                                <option value="internet">Internet</option>
                                <option value="other">Other</option>
                            </select>
                        </div>

                        <div className="mb-3">
                            <label className="form-label">
                                Priority
                            </label>

                            <select
                                name="priority"
                                className="form-select"
                                value={formData.priority}
                                onChange={handleChange}
                                required
                            >
                                <option value="low">Low</option>
                                <option value="medium">Medium</option>
                                <option value="high">High</option>
                                <option value="urgent">Urgent</option>
                            </select>
                        </div>

                        <div className="mb-3">
                            <label className="form-label">
                                Description
                            </label>

                            <textarea
                                name="description"
                                className="form-control"
                                rows="4"
                                placeholder="Describe the maintenance issue..."
                                value={formData.description}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="mb-3">
                            <label className="form-label">
                                Image (Optional)
                            </label>

                            <input
                                type="file"
                                className="form-control"
                                accept="image/*"
                                onChange={handleImageChange}
                            />
                        </div>

                        <div className="tenant-maintenance-form-actions">
                            <button
                                type="button"
                                className="btn btn-outline-secondary"
                                onClick={resetForm}
                                disabled={submitting}
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                className="btn btn-primary"
                                disabled={submitting || approvedRentals.length === 0}
                            >
                                {submitting ? 'Submitting...' : 'Submit Request'}
                            </button>
                        </div>

                    </form>
                </div>
            )}

            {/* Summary Cards */}
            <div className="tenant-maintenance-stats">
                <div className="tenant-maintenance-stat-card">
                    <span>Total Requests</span>
                    <h3>{requests.length}</h3>
                </div>

                <div className="tenant-maintenance-stat-card">
                    <span>Pending</span>
                    <h3>
                        {requests.filter(r => r.status?.toLowerCase() === 'pending').length}
                    </h3>
                </div>

                <div className="tenant-maintenance-stat-card">
                    <span>In Progress</span>
                    <h3>
                        {requests.filter(r => r.status?.toLowerCase() === 'in_progress').length}
                    </h3>
                </div>

                <div className="tenant-maintenance-stat-card">
                    <span>Completed</span>
                    <h3>
                        {requests.filter(r => r.status?.toLowerCase() === 'completed').length}
                    </h3>
                </div>
            </div>

            {/* Requests List */}
            {requests.length === 0 ? (
                <div className="tenant-maintenance-empty">
                    <h5>No maintenance requests</h5>
                    <p>You haven't submitted any maintenance requests yet.</p>
                </div>
            ) : (
                <div className="tenant-maintenance-list">

                    {requests.map(request => (
                        <div
                            className="tenant-maintenance-card"
                            key={request.id}
                        >
                            <div className="tenant-maintenance-card-header">
                                <div>
                                    <span className="tenant-maintenance-category">
                                        {request.category?.replace(/_/g, ' ')}
                                    </span>

                                    <h5>{request.title}</h5>

                                    <small>
                                        Submitted on {request.created_at
                                            ? new Date(request.created_at).toLocaleDateString()
                                            : 'N/A'}
                                    </small>
                                </div>

                                <span className={`tenant-maintenance-status ${getStatusClass(request.status)}`}>
                                    {request.status?.replace(/_/g, ' ')}
                                </span>
                            </div>

                            <p className="tenant-maintenance-description">
                                {request.description}
                            </p>

                            <div className="tenant-maintenance-card-details">
                                <div>
                                    <span>Office</span>
                                    <strong>
                                        {request.office_space_details?.office_number || request.office_space}
                                    </strong>
                                </div>

                                <div>
                                    <span>Priority</span>
                                    <strong className={`tenant-maintenance-priority ${getPriorityClass(request.priority)}`}>
                                        {request.priority}
                                    </strong>
                                </div>
                            </div>

                            {request.image && (
                                <div className="tenant-maintenance-image">
                                    <img
                                        src={getMediaUrl(request.image)}
                                        alt="Maintenance issue"
                                    />
                                </div>
                            )}

                            {/* View Details Button */}
                            <div className="tenant-maintenance-card-actions">
                                <button
                                    type="button"
                                    className="btn btn-primary btn-sm"
                                    onClick={() => handleViewDetails(request)}
                                >
                                    View Details
                                </button>
                                {request.status?.toLowerCase() === 'pending' && (
                                    <button
                                        type="button"
                                        className="btn btn-outline-danger btn-sm"
                                        onClick={() => handleCancelRequest(request)}
                                        disabled={cancellingId !== null}
                                    >
                                        {cancellingId === request.id
                                            ? 'Cancelling...'
                                            : 'Cancel Request'}
                                    </button>
                                )}
                            </div>

                        </div>
                    ))}

                </div>
            )}

        </div>
    )
}

export default TenantMaintenance
