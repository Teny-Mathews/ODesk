
import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import api from '../../services/api'
import './AddOfficeSpace.css'

function AddOfficeSpace() {
    const { id } = useParams()
    const navigate = useNavigate()

    const [building, setBuilding] = useState(null)
    const [buildingLoading, setBuildingLoading] = useState(true)

    const [formData, setFormData] = useState({
        office_number: '',
        area_sqft: '',
        monthly_rent: '',
        security_deposit: '',
        status: 'available',
        description: '',
    })

    const [amenities, setAmenities] = useState([])
    const [selectedAmenities, setSelectedAmenities] = useState([])
    const [amenitiesLoading, setAmenitiesLoading] = useState(true)
    const [amenityError, setAmenityError] = useState('')

    const [images, setImages] = useState([])
    const [imagePreviews, setImagePreviews] = useState([])

    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')

    // Create and clean up image previews
    useEffect(() => {
        const previews = images.map((image) => ({
            name: image.name,
            url: URL.createObjectURL(image),
        }))

        // This effect owns the object URLs and releases them during cleanup.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setImagePreviews(previews)

        return () => {
            previews.forEach((preview) => {
                URL.revokeObjectURL(preview.url)
            })
        }
    }, [images])

    // Fetch building
    const fetchBuilding = useCallback(async () => {
        try {
            setBuildingLoading(true)

            const response = await api.get(
                `/buildings/detailview/${id}/`
            )

            setBuilding(response.data)

        } catch (err) {
            console.error('Error fetching building:', err)
            setError('Unable to load building details.')
        } finally {
            setBuildingLoading(false)
        }
    }, [id])

    // Fetch office amenities
    const fetchAmenities = useCallback(async () => {
        try {
            setAmenitiesLoading(true)
            setAmenityError('')

            const response = await api.get('/buildings/amenities/')

            const responseData = response.data

            const data = Array.isArray(responseData)
                ? responseData
                : responseData.results ||
                  responseData.data ||
                  responseData.amenities ||
                  []

            console.log('All amenities from API:', data)

            const officeAmenities = data.filter((amenity) => {
                const type = String(
                    amenity.amenity_type || ''
                ).toLowerCase().trim()

                return type === 'office' || type === 'both'
            })

            console.log('Filtered office amenities:', officeAmenities)

            setAmenities(officeAmenities)

            if (officeAmenities.length === 0) {
                setAmenityError(
                    'No office amenities found. Check the amenity types in your database.'
                )
            }

        } catch (err) {
            console.error('Error fetching amenities:', err)

            setAmenityError(
                err.response?.data?.detail ||
                'Unable to load amenities. Please check your connection and permissions.'
            )
        } finally {
            setAmenitiesLoading(false)
        }
    }, [])

    useEffect(() => {
        Promise.resolve().then(() => {
            fetchBuilding()
            fetchAmenities()
        })
    }, [fetchBuilding, fetchAmenities])

    // Handle form changes
    const handleChange = (e) => {
        const { name, value } = e.target

        setFormData((previousData) => ({
            ...previousData,
            [name]: value,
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

        setImages((previous) => [...previous, ...validFiles])

        e.target.value = ''
    }

    // Remove selected image
    const removeImage = (index) => {
        setImages((previous) =>
            previous.filter((_, imageIndex) => imageIndex !== index)
        )
    }

    // Add office and upload images
    const handleSubmit = async (e) => {
        e.preventDefault()

        setLoading(true)
        setError('')

        let officeId = null

        try {
            const officeData = {
                office_number: formData.office_number,
                area_sqft: formData.area_sqft,
                monthly_rent: formData.monthly_rent,
                security_deposit: formData.security_deposit,
                status: formData.status,
                description: formData.description,
            }

            // 1. Create office
            const response = await api.post(
                `/buildings/${id}/offices/`,
                officeData
            )

            officeId = response.data.id

            // 2. Assign amenities
            if (selectedAmenities.length > 0) {
                await api.post(
                    `/buildings/${id}/offices/${officeId}/amenities/`,
                    {
                        amenities: selectedAmenities,
                    }
                )
            }

            // 3. Upload images
            for (const image of images) {
                const imageData = new FormData()
                imageData.append('image', image)

                await api.post(
                    `/buildings/${id}/offices/${officeId}/images/`,
                    imageData,
                    {
                        headers: {
                            'Content-Type': 'multipart/form-data',
                        },
                    }
                )
            }

            alert('Office space added successfully!')

            navigate('/owner/offices')

        } catch (err) {
            console.error('Error adding office:', err)

            const responseData = err.response?.data

            if (officeId) {
                setError(
                    'The office was created, but saving its amenities or images failed. ' +
                    'Please check the office before trying again.'
                )
            } else if (responseData && typeof responseData === 'object') {
                const errorMessages = Object.entries(responseData)
                    .map(([field, messages]) => {
                        const message = Array.isArray(messages)
                            ? messages.join(', ')
                            : String(messages)

                        return `${field}: ${message}`
                    })
                    .join('\n')

                setError(errorMessages || 'Failed to add office space.')
            } else {
                setError('Unable to connect to the server. Please try again.')
            }
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="add-office-space-page">

            {/* Header */}
            <div className="add-office-space-header">
                <div>
                    <p className="add-office-space-eyebrow">
                        PROPERTY MANAGEMENT
                    </p>

                    <h1>Add Office Space</h1>

                    <p>Create a new office space in your property.</p>
                </div>

                <button
                    type="button"
                    className="add-office-back-btn"
                    onClick={() => navigate('/owner/offices')}
                >
                    ← Back to My Offices
                </button>
            </div>

            {/* Selected Building */}
            <div className="selected-building-card">
                <div className="selected-building-icon">🏢</div>

                <div className="selected-building-info">
                    <span className="selected-building-label">
                        SELECTED BUILDING
                    </span>

                    {buildingLoading ? (
                        <h2>Loading building details...</h2>
                    ) : building ? (
                        <>
                            <h2>{building.building_name}</h2>

                            <div className="selected-building-location">
                                📍 {[
                                    building.city,
                                    building.district,
                                    building.state
                                ].filter(Boolean).join(', ')}
                            </div>

                            <p className="selected-building-address">
                                {building.address}
                                {building.pincode && ` - ${building.pincode}`}
                            </p>
                        </>
                    ) : (
                        <h2>Building #{id}</h2>
                    )}
                </div>

                <div className="selected-building-badge">
                    ✓ Building Selected
                </div>
            </div>

            {/* Form Card */}
            <div className="add-office-space-card">

                <div className="add-office-space-card-header">
                    <div className="add-office-space-icon">🚪</div>

                    <div>
                        <h2>Office Information</h2>
                        <p>
                            Add office details, facilities and photographs
                            {building?.building_name
                                ? ` for ${building.building_name}.`
                                : ' for your selected building.'}
                        </p>
                    </div>
                </div>

                {error && (
                    <div className="add-office-space-error">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit}>

                    <div className="office-form-layout">

                        {/* LEFT COLUMN */}
                        <div className="office-form-left">

                            {/* Office Details */}
                            <section className="office-form-section">

                                <div className="office-section-heading">
                                    <span className="office-section-number">
                                        01
                                    </span>

                                    <div>
                                        <h3>Office Details</h3>
                                        <p>Basic information about your office</p>
                                    </div>
                                </div>

                                <div className="add-office-form-grid">

                                    <div className="add-office-form-group">
                                        <label htmlFor="office_number">
                                            Office Number <span>*</span>
                                        </label>

                                        <input
                                            type="text"
                                            id="office_number"
                                            name="office_number"
                                            value={formData.office_number}
                                            onChange={handleChange}
                                            placeholder="e.g. A-101"
                                            required
                                        />
                                    </div>

                                    <div className="add-office-form-group">
                                        <label htmlFor="area_sqft">
                                            Area (sq. ft.) <span>*</span>
                                        </label>

                                        <input
                                            type="number"
                                            id="area_sqft"
                                            name="area_sqft"
                                            value={formData.area_sqft}
                                            onChange={handleChange}
                                            placeholder="e.g. 600"
                                            min="1"
                                            required
                                        />
                                    </div>

                                    <div className="add-office-form-group">
                                        <label htmlFor="monthly_rent">
                                            Monthly Rent (₹) <span>*</span>
                                        </label>

                                        <input
                                            type="number"
                                            id="monthly_rent"
                                            name="monthly_rent"
                                            value={formData.monthly_rent}
                                            onChange={handleChange}
                                            placeholder="e.g. 18000"
                                            min="1"
                                            required
                                        />
                                    </div>

                                    <div className="add-office-form-group">
                                        <label htmlFor="security_deposit">
                                            Security Deposit (₹) <span>*</span>
                                        </label>

                                        <input
                                            type="number"
                                            id="security_deposit"
                                            name="security_deposit"
                                            value={formData.security_deposit}
                                            onChange={handleChange}
                                            placeholder="e.g. 36000"
                                            min="0"
                                            required
                                        />
                                    </div>

                                    <div className="add-office-form-group">
                                        <label htmlFor="status">
                                            Office Status
                                        </label>

                                        <select
                                            id="status"
                                            name="status"
                                            value={formData.status}
                                            onChange={handleChange}
                                        >
                                            <option value="available">
                                                Available
                                            </option>

                                            <option value="maintenance">
                                                Maintenance
                                            </option>
                                        </select>
                                    </div>

                                    <div className="add-office-form-group office-description-group">
                                        <label htmlFor="description">
                                            Description
                                        </label>

                                        <textarea
                                            id="description"
                                            name="description"
                                            value={formData.description}
                                            onChange={handleChange}
                                            placeholder="Describe the office space, facilities and features..."
                                            rows="3"
                                            maxLength="500"
                                        />

                                        <small className="office-description-count">
                                            {formData.description.length}/500
                                        </small>
                                    </div>

                                </div>
                            </section>

                            {/* Office Amenities */}
                            <section className="office-form-section office-amenities-section">

                                <div className="office-section-heading">
                                    <span className="office-section-number">
                                        02
                                    </span>

                                    <div>
                                        <h3>Office Amenities</h3>
                                        <p>Select facilities available in this office</p>
                                    </div>
                                </div>

                                {amenitiesLoading ? (
                                    <div className="office-amenities-message">
                                        Loading office amenities...
                                    </div>
                                ) : amenities.length > 0 ? (
                                    <>
                                        <div className="office-amenities-grid">
                                            {amenities.map((amenity) => (
                                                <label
                                                    className={`office-amenity-option ${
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

                                                    <span className="office-amenity-check">
                                                        ✓
                                                    </span>

                                                    <span className="office-amenity-name">
                                                        {amenity.name}
                                                    </span>
                                                </label>
                                            ))}
                                        </div>

                                        <p className="office-amenities-hint">
                                            {selectedAmenities.length} amenities selected
                                        </p>
                                    </>
                                ) : (
                                    <div className="office-amenities-message office-amenities-error">
                                        {amenityError || 'No office amenities available.'}
                                    </div>
                                )}

                            </section>

                        </div>

                        {/* RIGHT COLUMN */}
                        <div className="office-form-right">

                            <section className="office-form-section office-images-section">

                                <div className="office-section-heading">
                                    <span className="office-section-number">
                                        03
                                    </span>

                                    <div>
                                        <h3>Office Images</h3>
                                        <p>Showcase your office space</p>
                                    </div>
                                </div>

                                <div className="office-upload-area">

                                    <input
                                        type="file"
                                        id="office-images"
                                        accept="image/*"
                                        multiple
                                        onChange={handleImageChange}
                                    />

                                    <label htmlFor="office-images">
                                        <span className="office-upload-icon">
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
                                    <div className="office-image-preview">
                                        {imagePreviews.map((preview, index) => (
                                            <div
                                                className="office-image-preview-item"
                                                key={`${preview.name}-${index}`}
                                            >
                                                <img
                                                    src={preview.url}
                                                    alt={preview.name}
                                                />

                                                <button
                                                    type="button"
                                                    className="office-image-remove"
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
                                    <div className="office-image-empty">
                                        <span>▧</span>
                                        <p>Your selected images will appear here.</p>
                                    </div>
                                )}

                                <div className="office-upload-note">
                                    <span>✓</span>
                                    You can upload multiple images
                                </div>

                            </section>

                        </div>

                    </div>

                    {/* Actions */}
                    <div className="add-office-form-actions">

                        <button
                            type="button"
                            className="add-office-cancel-btn"
                            onClick={() => navigate('/owner/offices')}
                            disabled={loading}
                        >
                            ← Cancel
                        </button>

                        <button
                            type="submit"
                            className="add-office-submit-btn"
                            disabled={
                                loading ||
                                buildingLoading ||
                                !building ||
                                amenitiesLoading
                            }
                        >
                            {loading ? 'Saving...' : '＋ Add Office Space'}
                        </button>

                    </div>

                </form>
            </div>
        </div>
    )
}

export default AddOfficeSpace
