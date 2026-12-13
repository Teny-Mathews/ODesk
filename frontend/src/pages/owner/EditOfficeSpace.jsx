
import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import api from '../../services/api'
import { getMediaUrl } from '../../services/urls'
import { getOfficeRentalPresentation } from '../../utils/rentalPresentation'
import './EditOfficeSpace.css'

const getImageUrl = getMediaUrl

function EditOfficeSpace() {

    const navigate = useNavigate()
    const { id, officeId } = useParams()

    const [building, setBuilding] = useState(null)
    const [officePresentation, setOfficePresentation] = useState(null)
    const [buildingLoading, setBuildingLoading] = useState(true)

    const [formData, setFormData] = useState({
        office_number: '',
        area_sqft: '',
        monthly_rent: '',
        security_deposit: '',
        status: 'available',
        description: ''
    })

    const [amenities, setAmenities] = useState([])
    const [selectedAmenities, setSelectedAmenities] = useState([])
    const [amenitiesLoading, setAmenitiesLoading] = useState(true)
    const [amenityError, setAmenityError] = useState('')

    const [existingImages, setExistingImages] = useState([])
    const [selectedImages, setSelectedImages] = useState([])
    const [imagePreviews, setImagePreviews] = useState([])

    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState('')
    const [deletingImageId, setDeletingImageId] = useState(null)

    // Create and clean up image previews
    useEffect(() => {

        const previews = selectedImages.map((image) => ({
            name: image.name,
            url: URL.createObjectURL(image)
        }))

        // This effect owns the object URLs and releases them during cleanup.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setImagePreviews(previews)

        return () => {
            previews.forEach((preview) => {
                URL.revokeObjectURL(preview.url)
            })
        }

    }, [selectedImages])

    // Fetch building details
    const fetchBuilding = useCallback(async () => {

        try {

            setBuildingLoading(true)

            const response = await api.get(
                `/buildings/detailview/${id}/`
            )

            setBuilding(response.data)

        } catch (err) {

            console.error('Error fetching building:', err)

        } finally {

            setBuildingLoading(false)

        }
    }, [id])

    // Fetch office details
    const fetchOffice = useCallback(async () => {

        try {

            setLoading(true)
            setError('')

            const [response, rentalsResponse] = await Promise.all([
                api.get(`/buildings/${id}/offices/${officeId}/`),
                api.get('/rentals/owner-requests/')
            ])

            const rentals = Array.isArray(rentalsResponse.data)
                ? rentalsResponse.data
                : rentalsResponse.data?.results || []

            setOfficePresentation(
                getOfficeRentalPresentation(response.data, rentals)
            )

            setFormData({
                office_number: response.data.office_number || '',
                area_sqft: response.data.area_sqft || '',
                monthly_rent: response.data.monthly_rent || '',
                security_deposit: response.data.security_deposit || '',
                status: response.data.status || 'available',
                description: response.data.description || ''
            })

        } catch (err) {

            console.error('Error fetching office:', err)

            setError('Unable to load office details.')

        } finally {

            setLoading(false)

        }
    }, [id, officeId])

    // Fetch office amenities and existing selections
    const fetchAmenities = useCallback(async () => {

        try {

            setAmenitiesLoading(true)
            setAmenityError('')

            // Get all available amenities
            const response = await api.get('/buildings/amenities/')

            const responseData = response.data

            const data = Array.isArray(responseData)
                ? responseData
                : responseData.results ||
                  responseData.data ||
                  responseData.amenities ||
                  []

            const officeAmenities = data.filter((amenity) => {

                const type = String(
                    amenity.amenity_type || ''
                ).toLowerCase().trim()

                return type === 'office' || type === 'both'

            })

            setAmenities(officeAmenities)

            // Get amenities currently assigned to this office
            const assignedResponse = await api.get(
                `/buildings/${id}/offices/${officeId}/amenities/`
            )

            const assignedData = assignedResponse.data

            const assignedAmenities = Array.isArray(assignedData)
                ? assignedData
                : assignedData.amenities || []

            const assignedIds = assignedAmenities.map((amenity) =>
                typeof amenity === 'object'
                    ? amenity.id
                    : amenity
            )

            setSelectedAmenities(assignedIds)

            if (officeAmenities.length === 0) {
                setAmenityError('No office amenities available.')
            }

        } catch (err) {

            console.error('Error fetching office amenities:', err)

            setAmenityError(
                err.response?.data?.detail ||
                'Unable to load office amenities.'
            )

        } finally {

            setAmenitiesLoading(false)

        }
    }, [id, officeId])

    // Fetch existing images
    const fetchImages = useCallback(async () => {

        try {

            const response = await api.get(
                `/buildings/${id}/offices/${officeId}/images/`
            )

            const images = Array.isArray(response.data)
                ? response.data
                : response.data.results || []

            setExistingImages(images)

        } catch (err) {

            console.error('Error fetching images:', err)

        }
    }, [id, officeId])

    // Fetch all required information
    useEffect(() => {
        Promise.resolve().then(() => {
            fetchBuilding()
            fetchOffice()
            fetchImages()
            fetchAmenities()
        })
    }, [fetchAmenities, fetchBuilding, fetchImages, fetchOffice])

    // Handle form changes
    const handleChange = (e) => {

        const { name, value } = e.target

        setFormData((previousData) => ({
            ...previousData,
            [name]: value
        }))

    }

    // Select or deselect amenities
    const handleAmenityChange = (amenityId) => {

        setSelectedAmenities((previous) =>
            previous.includes(amenityId)
                ? previous.filter((item) => item !== amenityId)
                : [...previous, amenityId]
        )

    }

    // Handle image selection
    const handleImageChange = (e) => {

        const selectedFiles = Array.from(e.target.files || [])

        const validFiles = selectedFiles.filter((file) =>
            file.type.startsWith('image/')
        )

        if (validFiles.length !== selectedFiles.length) {
            setError('Please select valid image files only.')
        } else {
            setError('')
        }

        setSelectedImages((previous) => [
            ...previous,
            ...validFiles
        ])

        e.target.value = ''

    }

    // Remove newly selected image
    const removeImage = (index) => {

        setSelectedImages((previous) =>
            previous.filter((_, imageIndex) => imageIndex !== index)
        )

    }

    // Delete existing image
    const handleDeleteImage = async (imageId) => {

        const confirmDelete = window.confirm(
            'Are you sure you want to delete this image?'
        )

        if (!confirmDelete) {
            return
        }

        try {

            setDeletingImageId(imageId)

            await api.delete(
                `/buildings/${id}/offices/${officeId}/images/${imageId}/`
            )

            setExistingImages((previous) =>
                previous.filter((image) => image.id !== imageId)
            )

        } catch (err) {

            console.error('Error deleting image:', err)

            alert('Unable to delete image.')

        } finally {

            setDeletingImageId(null)

        }
    }

    // Update office details, amenities and images
    const handleSubmit = async (e) => {

        e.preventDefault()

        setSaving(true)
        setError('')

        try {

            // 1. Update office details
            await api.put(
                `/buildings/${id}/offices/${officeId}/`,
                formData
            )

            // 2. Update office amenities
            await api.put(
                `/buildings/${id}/offices/${officeId}/amenities/`,
                {
                    amenities: selectedAmenities
                }
            )

            // 3. Upload new images
            for (const image of selectedImages) {

                const imageData = new FormData()

                imageData.append('image', image)

                await api.post(
                    `/buildings/${id}/offices/${officeId}/images/`,
                    imageData,
                    {
                        headers: {
                            'Content-Type': 'multipart/form-data'
                        }
                    }
                )

            }

            alert('Office space updated successfully!')

            navigate(`/owner/buildings/${id}`)

        } catch (err) {

            console.error('Error updating office:', err)
            console.error('API response:', err.response?.data)

            const responseData = err.response?.data

            if (responseData && typeof responseData === 'object') {

                const errorMessages = Object.entries(responseData)
                    .map(([field, messages]) => {

                        const message = Array.isArray(messages)
                            ? messages.join(', ')
                            : String(messages)

                        return `${field}: ${message}`

                    })
                    .join('\n')

                setError(
                    errorMessages || 'Unable to update office space.'
                )

            } else {

                setError(
                    'Unable to update office space. Please try again.'
                )

            }

            fetchImages()

        } finally {

            setSaving(false)

        }
    }

    if (loading) {

        return (
            <div className="edit-office-space-page">
                <div className="edit-office-loading">
                    <div className="edit-office-loader"></div>
                    <p>Loading office details...</p>
                </div>
            </div>
        )

    }

    return (

        <div className="edit-office-space-page">

            {/* Header */}
            <div className="edit-office-space-header">

                <div>

                    <p className="edit-office-space-eyebrow">
                        PROPERTY MANAGEMENT
                    </p>

                    <h1>Edit Office Space</h1>

                    <p>
                        Update office details, facilities and photographs.
                    </p>

                </div>

                <button
                    type="button"
                    className="edit-office-back-btn"
                    onClick={() => navigate(`/owner/buildings/${id}`)}
                >
                    ← Back to Building
                </button>

            </div>

            {/* Selected Building */}
            <div className="edit-selected-building-card">

                <div className="edit-selected-building-icon">
                    🏢
                </div>

                <div className="edit-selected-building-info">

                    <span className="edit-selected-building-label">
                        SELECTED BUILDING
                    </span>

                    {buildingLoading ? (

                        <h2>Loading building details...</h2>

                    ) : building ? (

                        <>
                            <h2>{building.building_name}</h2>

                            <div className="edit-selected-building-location">
                                📍 {[
                                    building.city,
                                    building.district,
                                    building.state
                                ].filter(Boolean).join(', ')}
                            </div>

                            <p className="edit-selected-building-address">
                                {building.address}
                                {building.pincode && ` - ${building.pincode}`}
                            </p>
                        </>

                    ) : (

                        <h2>Building #{id}</h2>

                    )}

                </div>

                <div className="edit-selected-building-badge">
                    ✓ Editing Office
                </div>

            </div>

            {/* Main Form Card */}
            <div className="edit-office-space-card">

                <div className="edit-office-space-card-header">

                    <div className="edit-office-space-icon">
                        🚪
                    </div>

                    <div>
                        <h2>Office Information</h2>

                        <p>
                            Manage office details, amenities and photographs
                            for this property.
                        </p>
                    </div>

                </div>

                {error && (
                    <div className="edit-office-space-error">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit}>

                    <div className="edit-office-form-layout">

                        {/* LEFT COLUMN */}
                        <div className="edit-office-form-left">

                            {/* Office Details */}
                            <section className="edit-office-form-section">

                                <div className="edit-office-section-heading">

                                    <span className="edit-office-section-number">
                                        01
                                    </span>

                                    <div>
                                        <h3>Office Details</h3>
                                        <p>Update the basic office information</p>
                                    </div>

                                </div>

                                <div className="edit-office-form-grid">

                                    <div className="edit-office-form-group">

                                        <label htmlFor="edit_office_number">
                                            Office Number <span>*</span>
                                        </label>

                                        <input
                                            type="text"
                                            id="edit_office_number"
                                            name="office_number"
                                            value={formData.office_number}
                                            onChange={handleChange}
                                            placeholder="e.g. A-101"
                                            required
                                        />

                                    </div>

                                    <div className="edit-office-form-group">

                                        <label htmlFor="edit_area_sqft">
                                            Area (sq. ft.) <span>*</span>
                                        </label>

                                        <input
                                            type="number"
                                            id="edit_area_sqft"
                                            name="area_sqft"
                                            value={formData.area_sqft}
                                            onChange={handleChange}
                                            placeholder="e.g. 600"
                                            min="1"
                                            required
                                        />

                                    </div>

                                    <div className="edit-office-form-group">

                                        <label htmlFor="edit_monthly_rent">
                                            Monthly Rent (₹) <span>*</span>
                                        </label>

                                        <input
                                            type="number"
                                            id="edit_monthly_rent"
                                            name="monthly_rent"
                                            value={formData.monthly_rent}
                                            onChange={handleChange}
                                            placeholder="e.g. 18000"
                                            min="1"
                                            step="0.01"
                                            required
                                        />

                                    </div>

                                    <div className="edit-office-form-group">

                                        <label htmlFor="edit_security_deposit">
                                            Security Deposit (₹) <span>*</span>
                                        </label>

                                        <input
                                            type="number"
                                            id="edit_security_deposit"
                                            name="security_deposit"
                                            value={formData.security_deposit}
                                            onChange={handleChange}
                                            placeholder="e.g. 36000"
                                            min="0"
                                            step="0.01"
                                            required
                                        />

                                    </div>

                                    <div className="edit-office-form-group">

                                        <label htmlFor="edit_status">
                                            Office Status
                                        </label>

                                        <select
                                            id="edit_status"
                                            name="status"
                                            value={formData.status}
                                            onChange={handleChange}
                                        >
                                            <option value="available">
                                                Available
                                            </option>

                                            <option value="rented">
                                                {officePresentation?.phase === 'reserved'
                                                    ? officePresentation.label
                                                    : 'Rented'}
                                            </option>

                                            <option value="maintenance">
                                                Maintenance
                                            </option>
                                        </select>

                                    </div>

                                    <div className="edit-office-form-group edit-office-description-group">

                                        <label htmlFor="edit_description">
                                            Description
                                        </label>

                                        <textarea
                                            id="edit_description"
                                            name="description"
                                            value={formData.description}
                                            onChange={handleChange}
                                            placeholder="Describe the office space, facilities and features..."
                                            rows="3"
                                            maxLength="500"
                                        />

                                        <small className="edit-office-description-count">
                                            {formData.description.length}/500
                                        </small>

                                    </div>

                                </div>

                            </section>

                            {/* Office Amenities */}
                            <section className="edit-office-form-section edit-office-amenities-section">

                                <div className="edit-office-section-heading">

                                    <span className="edit-office-section-number">
                                        02
                                    </span>

                                    <div>
                                        <h3>Office Amenities</h3>
                                        <p>Update the facilities available in this office</p>
                                    </div>

                                </div>

                                {amenitiesLoading ? (

                                    <div className="edit-office-amenities-message">
                                        Loading office amenities...
                                    </div>

                                ) : amenities.length > 0 ? (

                                    <>

                                        <div className="edit-office-amenities-grid">

                                            {amenities.map((amenity) => (

                                                <label
                                                    className={`edit-office-amenity-option ${
                                                        selectedAmenities.includes(amenity.id)
                                                            ? 'selected'
                                                            : ''
                                                    }`}
                                                    key={amenity.id}
                                                >

                                                    <input
                                                        type="checkbox"
                                                        checked={selectedAmenities.includes(amenity.id)}
                                                        onChange={() =>
                                                            handleAmenityChange(amenity.id)
                                                        }
                                                    />

                                                    <span className="edit-office-amenity-check">
                                                        ✓
                                                    </span>

                                                    <span className="edit-office-amenity-name">
                                                        {amenity.name}
                                                    </span>

                                                </label>

                                            ))}

                                        </div>

                                        <p className="edit-office-amenities-hint">
                                            {selectedAmenities.length} amenities selected
                                        </p>

                                    </>

                                ) : (

                                    <div className="edit-office-amenities-message edit-office-amenities-error">
                                        {amenityError || 'No office amenities available.'}
                                    </div>

                                )}

                            </section>

                        </div>

                        {/* RIGHT COLUMN */}
                        <div className="edit-office-form-right">

                            {/* Existing Images */}
                            <section className="edit-office-form-section edit-office-images-section">

                                <div className="edit-office-section-heading">

                                    <span className="edit-office-section-number">
                                        03
                                    </span>

                                    <div>
                                        <h3>Current Office Images</h3>
                                        <p>Manage your existing photographs</p>
                                    </div>

                                </div>

                                {existingImages.length > 0 ? (

                                    <div className="edit-office-existing-images">

                                        {existingImages.map((image) => (

                                            <div
                                                className="edit-office-existing-image"
                                                key={image.id}
                                            >

                                                <img
                                                    src={getImageUrl(image)}
                                                    alt={image.caption || 'Office'}
                                                />

                                                <button
                                                    type="button"
                                                    className="edit-office-delete-image"
                                                    onClick={() => handleDeleteImage(image.id)}
                                                    disabled={deletingImageId === image.id || saving}
                                                >
                                                    {deletingImageId === image.id
                                                        ? 'Deleting...'
                                                        : '× Remove'}
                                                </button>

                                            </div>

                                        ))}

                                    </div>

                                ) : (

                                    <div className="edit-office-image-empty">
                                        <span>▧</span>
                                        <p>No existing office images available.</p>
                                    </div>

                                )}

                            </section>

                            {/* Upload New Images */}
                            <section className="edit-office-form-section edit-office-images-section">

                                <div className="edit-office-section-heading">

                                    <span className="edit-office-section-number">
                                        04
                                    </span>

                                    <div>
                                        <h3>Add New Images</h3>
                                        <p>Upload additional office photographs</p>
                                    </div>

                                </div>

                                <div className="edit-office-upload-area">

                                    <input
                                        type="file"
                                        id="edit-office-images"
                                        accept="image/*"
                                        multiple
                                        onChange={handleImageChange}
                                    />

                                    <label htmlFor="edit-office-images">

                                        <span className="edit-office-upload-icon">

                                            <svg
                                                viewBox="0 0 24 24"
                                                fill="none"
                                                stroke="currentColor"
                                                strokeWidth="1.8"
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                            >
                                                <path d="M12 16V4" />
                                                <path d="m7 9 5-5 5 5" />
                                                <path d="M20 16.5v2A1.5 1.5 0 0 1 18.5 20h-13A1.5 1.5 0 0 1 4 18.5v-2" />
                                            </svg>

                                        </span>

                                        <strong>Drag & drop images here</strong>

                                        <span>or click to browse</span>

                                        <small>Supports JPG, PNG and WEBP</small>

                                    </label>

                                </div>

                                {imagePreviews.length > 0 ? (

                                    <div className="edit-office-image-preview">

                                        {imagePreviews.map((preview, index) => (

                                            <div
                                                className="edit-office-image-preview-item"
                                                key={`${preview.name}-${index}`}
                                            >

                                                <img
                                                    src={preview.url}
                                                    alt={preview.name}
                                                />

                                                <button
                                                    type="button"
                                                    className="edit-office-image-remove"
                                                    onClick={() => removeImage(index)}
                                                    aria-label="Remove image"
                                                >
                                                    ×
                                                </button>

                                                <span>{preview.name}</span>

                                            </div>

                                        ))}

                                    </div>

                                ) : (

                                    <div className="edit-office-new-image-empty">
                                        <span>▧</span>
                                        <p>Your newly selected images will appear here.</p>
                                    </div>

                                )}

                                <div className="edit-office-upload-note">
                                    <span>✓</span>
                                    New images will be added without removing existing images.
                                </div>

                            </section>

                        </div>

                    </div>

                    {/* Form Actions */}
                    <div className="edit-office-form-actions">

                        <button
                            type="button"
                            className="edit-office-cancel-btn"
                            onClick={() => navigate(`/owner/buildings/${id}`)}
                            disabled={saving}
                        >
                            ← Cancel
                        </button>

                        <button
                            type="submit"
                            className="edit-office-submit-btn"
                            disabled={saving || amenitiesLoading}
                        >
                            {saving ? 'Saving Changes...' : '✓ Update Office Space'}
                        </button>

                    </div>

                </form>

            </div>

        </div>

    )

}

export default EditOfficeSpace
