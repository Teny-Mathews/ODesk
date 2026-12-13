
import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import api from '../../services/api'
import { getMediaUrl } from '../../services/urls'
import './EditBuilding.css'

const getImageUrl = getMediaUrl

function EditBuilding() {
    const { id } = useParams()
    const navigate = useNavigate()

    const [formData, setFormData] = useState({
        building_name: '',
        address: '',
        city: '',
        district: '',
        state: '',
        pincode: '',
        description: ''
    })

    const [images, setImages] = useState([])
    const [selectedImages, setSelectedImages] = useState([])
    const [imagePreviews, setImagePreviews] = useState([])

    const [amenities, setAmenities] = useState([])
    const [selectedAmenities, setSelectedAmenities] = useState([])
    const [amenitiesLoading, setAmenitiesLoading] = useState(true)
    const [amenitiesError, setAmenitiesError] = useState('')

    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState('')
    const [imageError, setImageError] = useState('')
    const [deletingImageId, setDeletingImageId] = useState(null)

    // CREATE PREVIEWS FOR NEW IMAGES
    useEffect(() => {
        const previews = selectedImages.map(image => ({
            name: image.name,
            url: URL.createObjectURL(image)
        }))

        // This effect owns the object URLs and releases them during cleanup.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setImagePreviews(previews)

        return () => {
            previews.forEach(preview => {
                URL.revokeObjectURL(preview.url)
            })
        }
    }, [selectedImages])

    // FETCH BUILDING DETAILS
    const fetchBuilding = useCallback(async () => {
        try {
            const response = await api.get(
                `/buildings/detailview/${id}/`
            )

            setFormData({
                building_name: response.data.building_name || '',
                address: response.data.address || '',
                city: response.data.city || '',
                district: response.data.district || '',
                state: response.data.state || '',
                pincode: response.data.pincode || '',
                description: response.data.description || ''
            })

        } catch (err) {
            console.error(
                'Error fetching building:',
                err.response?.data || err
            )

            setError('Failed to load building information.')
        } finally {
            setLoading(false)
        }
    }, [id])

    // FETCH EXISTING BUILDING IMAGES
    const fetchImages = useCallback(async () => {
        try {
            const response = await api.get(
                `/buildings/${id}/images/`
            )

            const imageData = Array.isArray(response.data)
                ? response.data
                : response.data?.results || []

            setImages(imageData)

        } catch (err) {
            console.error(
                'Error fetching building images:',
                err.response?.data || err
            )

            setImageError('Unable to load building images.')
        }
    }, [id])

    // FETCH AMENITIES AND CURRENT BUILDING AMENITIES
    const fetchAmenities = useCallback(async () => {
        setAmenitiesLoading(true)
        setAmenitiesError('')

        try {
            const [amenityResponse, assignedResponse] = await Promise.all([
                api.get('/buildings/amenities/'),
                api.get(`/buildings/${id}/amenities/`)
            ])

            const amenityData = amenityResponse.data

            const amenityList = Array.isArray(amenityData)
                ? amenityData
                : amenityData?.results || []

            const buildingAmenities = amenityList.filter(amenity => {
                const type = amenity.amenity_type?.toLowerCase()

                return type === 'building' || type === 'both'
            })

            setAmenities(buildingAmenities)

            // The building amenity endpoint returns the assigned amenity IDs.
            const assignedData = assignedResponse.data

            let assignedIds = []

            if (Array.isArray(assignedData)) {
                assignedIds = assignedData.map(item =>
                    typeof item === 'object' ? item.id : item
                )
            } else if (Array.isArray(assignedData?.amenities)) {
                assignedIds = assignedData.amenities.map(item =>
                    typeof item === 'object' ? item.id : item
                )
            }

            setSelectedAmenities(
                assignedIds.filter(id => id !== undefined && id !== null)
            )

            if (buildingAmenities.length === 0) {
                setAmenitiesError(
                    'No building amenities are available in the database.'
                )
            }

        } catch (err) {
            console.error(
                'Error fetching building amenities:',
                err.response?.data || err
            )

            setAmenitiesError(
                err.response?.data?.detail ||
                'Unable to load amenities. Please check the backend endpoint.'
            )
        } finally {
            setAmenitiesLoading(false)
        }
    }, [id])

    useEffect(() => {
        Promise.resolve().then(() => {
            fetchBuilding()
            fetchImages()
            fetchAmenities()
        })
    }, [fetchAmenities, fetchBuilding, fetchImages])

    // HANDLE TEXT INPUTS
    const handleChange = (e) => {
        const { name, value } = e.target

        setFormData(previousData => ({
            ...previousData,
            [name]: value
        }))
    }

    // SELECT NEW IMAGES
    const handleImageChange = (e) => {
        const files = Array.from(e.target.files || [])

        const validFiles = files.filter(file =>
            file.type.startsWith('image/')
        )

        if (validFiles.length !== files.length) {
            setImageError('Please select valid image files only.')
        } else {
            setImageError('')
        }

        setSelectedImages(previousImages => [
            ...previousImages,
            ...validFiles
        ])

        e.target.value = ''
    }

    // DRAG AND DROP IMAGES
    const handleDrop = (e) => {
        e.preventDefault()

        const files = Array.from(e.dataTransfer.files || [])

        const validFiles = files.filter(file =>
            file.type.startsWith('image/')
        )

        if (validFiles.length !== files.length) {
            setImageError('Only image files are accepted.')
        } else {
            setImageError('')
        }

        setSelectedImages(previousImages => [
            ...previousImages,
            ...validFiles
        ])
    }

    // REMOVE NEW IMAGE BEFORE UPLOADING
    const handleRemoveSelectedImage = (indexToRemove) => {
        setSelectedImages(previousImages =>
            previousImages.filter((_, index) => index !== indexToRemove)
        )
    }

    // AMENITY SELECTION
    const handleAmenityChange = (amenityId) => {
        setSelectedAmenities(previous =>
            previous.includes(amenityId)
                ? previous.filter(id => id !== amenityId)
                : [...previous, amenityId]
        )
    }

    // DELETE EXISTING IMAGE
    const handleDeleteImage = async (imageId) => {
        const confirmDelete = window.confirm(
            'Are you sure you want to delete this image?'
        )

        if (!confirmDelete) return

        setDeletingImageId(imageId)
        setImageError('')

        try {
            await api.delete(
                `/buildings/${id}/images/${imageId}/`
            )

            setImages(previousImages =>
                previousImages.filter(image => image.id !== imageId)
            )

        } catch (err) {
            console.error(
                'Error deleting image:',
                err.response?.data || err
            )

            setImageError(
                'Failed to delete image. Please try again.'
            )
        } finally {
            setDeletingImageId(null)
        }
    }

    // SAVE BUILDING DETAILS, AMENITIES AND IMAGES
    const handleSubmit = async (e) => {
        e.preventDefault()

        setSaving(true)
        setError('')
        setImageError('')

        try {
            // STEP 1: UPDATE BUILDING DETAILS
            await api.put(
                `/buildings/detailview/${id}/`,
                formData
            )

            // STEP 2: UPDATE BUILDING AMENITIES
            await api.put(
                `/buildings/${id}/amenities/`,
                {
                    amenities: selectedAmenities
                }
            )

            // STEP 3: UPLOAD NEW IMAGES
            for (const image of selectedImages) {
                const imageData = new FormData()
                imageData.append('image', image)

                await api.post(
                    `/buildings/${id}/images/`,
                    imageData
                )
            }

            alert('Building updated successfully!')

            navigate(`/owner/buildings/${id}`)

        } catch (err) {
            console.error(
                'Error updating building:',
                err.response?.data || err
            )

            const responseData = err.response?.data

            if (responseData && typeof responseData === 'object') {
                const errorMessages = Object.entries(responseData)
                    .map(([field, messages]) => {
                        const message = Array.isArray(messages)
                            ? messages.join(', ')
                            : typeof messages === 'object'
                                ? JSON.stringify(messages)
                                : String(messages)

                        return `${field}: ${message}`
                    })
                    .join('\n')

                setError(
                    errorMessages || 'Failed to update building.'
                )
            } else {
                setError(
                    'Unable to update building. Please try again.'
                )
            }

            await fetchImages()

        } finally {
            setSaving(false)
        }
    }

    if (loading) {
        return (
            <div className="edit-building-page">
                <div className="edit-building-loading">
                    <div className="edit-building-loader"></div>
                    <p>Loading building information...</p>
                </div>
            </div>
        )
    }

    return (
        <div className="edit-building-page">

            {/* PAGE HEADER */}

            <div className="edit-building-topbar">

                <div className="edit-building-heading">

                    <div className="edit-building-title-icon">
                        ▥
                    </div>

                    <div>
                        <h1>Edit Building</h1>
                        <p>Update your building information and photos.</p>
                    </div>

                </div>

                <button
                    type="button"
                    className="edit-building-back-btn"
                    onClick={() => navigate(`/owner/buildings/${id}`)}
                >
                    ← Back to Building
                </button>

            </div>

            <form
                className="edit-building-form"
                onSubmit={handleSubmit}
            >

                <div className="edit-building-columns">

                    {/* LEFT PANEL - BUILDING DETAILS */}

                    <section className="edit-building-panel edit-building-details-panel">

                        <div className="edit-building-panel-heading">

                            <span className="edit-panel-heading-icon">
                                ▦
                            </span>

                            <div>
                                <h2>Building Details</h2>
                                <p>Update the basic information about your property.</p>
                            </div>

                        </div>

                        <div className="edit-building-fields-grid">

                            <div className="edit-building-field full-width">
                                <label htmlFor="building_name">
                                    Building Name <span>*</span>
                                </label>

                                <input
                                    type="text"
                                    id="building_name"
                                    name="building_name"
                                    value={formData.building_name}
                                    onChange={handleChange}
                                    placeholder="e.g. Green Tower Business Centre"
                                    required
                                />
                            </div>

                            <div className="edit-building-field full-width">
                                <label htmlFor="address">
                                    Street Address <span>*</span>
                                </label>

                                <input
                                    type="text"
                                    id="address"
                                    name="address"
                                    value={formData.address}
                                    onChange={handleChange}
                                    placeholder="Building number, street name and area"
                                    required
                                />
                            </div>

                            <div className="edit-building-field">
                                <label htmlFor="city">
                                    City <span>*</span>
                                </label>

                                <input
                                    type="text"
                                    id="city"
                                    name="city"
                                    value={formData.city}
                                    onChange={handleChange}
                                    placeholder="Enter city"
                                    required
                                />
                            </div>

                            <div className="edit-building-field">
                                <label htmlFor="district">
                                    District <span>*</span>
                                </label>

                                <input
                                    type="text"
                                    id="district"
                                    name="district"
                                    value={formData.district}
                                    onChange={handleChange}
                                    placeholder="Enter district"
                                    required
                                />
                            </div>

                            <div className="edit-building-field">
                                <label htmlFor="state">
                                    State <span>*</span>
                                </label>

                                <input
                                    type="text"
                                    id="state"
                                    name="state"
                                    value={formData.state}
                                    onChange={handleChange}
                                    placeholder="Enter state"
                                    required
                                />
                            </div>

                            <div className="edit-building-field">
                                <label htmlFor="pincode">
                                    Pincode <span>*</span>
                                </label>

                                <input
                                    type="text"
                                    id="pincode"
                                    name="pincode"
                                    value={formData.pincode}
                                    onChange={handleChange}
                                    placeholder="Enter pincode"
                                    maxLength="10"
                                    required
                                />
                            </div>

                            <div className="edit-building-field full-width">
                                <label htmlFor="description">
                                    Building Description
                                </label>

                                <textarea
                                    id="description"
                                    name="description"
                                    value={formData.description}
                                    onChange={handleChange}
                                    placeholder="Describe your building, facilities and other important details..."
                                    rows="3"
                                />
                            </div>

                        </div>

                        {/* BUILDING AMENITIES */}

                        <div className="edit-building-amenities-block">

                            <div className="edit-amenities-title-row">
                                <span className="edit-amenities-title-icon">
                                    ★
                                </span>

                                <h3>Building Amenities</h3>
                            </div>

                            <p className="edit-amenities-instruction">
                                Update the facilities available in your building.
                            </p>

                            {amenitiesLoading ? (
                                <p className="edit-amenities-status">
                                    Loading amenities...
                                </p>
                            ) : amenities.length > 0 ? (

                                <div className="edit-building-amenities-grid">

                                    {amenities.map(amenity => (

                                        <label
                                            key={amenity.id}
                                            className={`edit-building-amenity-option ${
                                                selectedAmenities.includes(amenity.id)
                                                    ? 'selected'
                                                    : ''
                                            }`}
                                        >

                                            <input
                                                type="checkbox"
                                                checked={selectedAmenities.includes(amenity.id)}
                                                onChange={() =>
                                                    handleAmenityChange(amenity.id)
                                                }
                                            />

                                            <span>{amenity.name}</span>

                                        </label>

                                    ))}

                                </div>

                            ) : (

                                <div className="edit-amenities-error">
                                    <p>
                                        {amenitiesError || 'No building amenities available.'}
                                    </p>

                                    <button
                                        type="button"
                                        onClick={fetchAmenities}
                                    >
                                        Retry Loading
                                    </button>
                                </div>

                            )}

                        </div>

                    </section>

                    {/* RIGHT PANEL - BUILDING IMAGES */}

                    <section className="edit-building-panel edit-building-images-panel">

                        <div className="edit-building-panel-heading">

                            <span className="edit-panel-heading-icon">
                                ▣
                            </span>

                            <div>
                                <h2>Building Images</h2>
                                <p>Manage your existing and new property photos.</p>
                            </div>

                        </div>

                        {/* EXISTING IMAGES */}

                        <div className="edit-existing-images">

                            <div className="edit-image-section-title">
                                <h3>Current Photos</h3>
                                <span>{images.length} uploaded</span>
                            </div>

                            {imageError && (
                                <div className="edit-building-image-error">
                                    {imageError}
                                </div>
                            )}

                            {images.length > 0 ? (

                                <div className="edit-building-current-grid">

                                    {images.map(image => (

                                        <div
                                            className="edit-building-current-item"
                                            key={image.id}
                                        >

                                            <img
                                                src={getImageUrl(image)}
                                                alt={image.caption || 'Building'}
                                            />

                                            <button
                                                type="button"
                                                className="edit-building-image-delete"
                                                onClick={() =>
                                                    handleDeleteImage(image.id)
                                                }
                                                disabled={
                                                    deletingImageId === image.id
                                                }
                                            >
                                                {deletingImageId === image.id
                                                    ? 'Deleting...'
                                                    : '× Remove'}
                                            </button>

                                        </div>

                                    ))}

                                </div>

                            ) : (

                                <div className="edit-building-no-images">
                                    <span>▧</span>
                                    <strong>No photos uploaded</strong>
                                    <p>Add new photos using the upload area below.</p>
                                </div>

                            )}

                        </div>

                        {/* UPLOAD NEW IMAGES */}

                        <div className="edit-building-upload-section">

                            <div className="edit-image-section-title">
                                <h3>Add New Photos</h3>
                            </div>

                            <label
                                htmlFor="edit-building-images"
                                className="edit-building-dropzone"
                                onDragOver={e => e.preventDefault()}
                                onDrop={handleDrop}
                            >

                                <span className="edit-upload-cloud-icon">
                                    ↑
                                </span>

                                <strong>Drag &amp; drop images here</strong>

                                <span>or click to browse</span>

                                <small>
                                    Supports JPG, JPEG, PNG and WebP
                                </small>

                            </label>

                            <input
                                type="file"
                                id="edit-building-images"
                                className="edit-building-file-input"
                                accept="image/*"
                                multiple
                                onChange={handleImageChange}
                            />

                            {/* NEW IMAGE PREVIEWS */}

                            {imagePreviews.length > 0 ? (

                                <div className="edit-building-new-images">

                                    <div className="edit-image-section-title">
                                        <h3>Selected Photos</h3>
                                        <span>{imagePreviews.length} selected</span>
                                    </div>

                                    <div className="edit-building-preview-grid">

                                        {imagePreviews.map((preview, index) => (

                                            <div
                                                className="edit-building-preview-item"
                                                key={`${preview.name}-${index}`}
                                            >

                                                <img
                                                    src={preview.url}
                                                    alt={preview.name}
                                                />

                                                <button
                                                    type="button"
                                                    className="edit-building-preview-remove"
                                                    onClick={() =>
                                                        handleRemoveSelectedImage(index)
                                                    }
                                                >
                                                    ×
                                                </button>

                                                <span title={preview.name}>
                                                    {preview.name}
                                                </span>

                                            </div>

                                        ))}

                                    </div>

                                </div>

                            ) : (

                                <div className="edit-building-image-empty">
                                    <span>▧</span>
                                    <p>New photos will appear here after selection.</p>
                                </div>

                            )}

                            <div className="edit-building-upload-note">
                                <span>✓</span>
                                <p>You can keep existing photos and add more images.</p>
                            </div>

                        </div>

                    </section>

                </div>

                {/* GENERAL ERROR */}

                {error && (
                    <div className="edit-building-error">
                        <strong>Unable to update building</strong>
                        <p>{error}</p>
                    </div>
                )}

                {/* FORM ACTIONS */}

                <div className="edit-building-form-footer">

                    <p>
                        <span>*</span> Required fields
                    </p>

                    <div className="edit-building-form-actions">

                        <button
                            type="button"
                            className="edit-building-cancel-btn"
                            onClick={() => navigate(`/owner/buildings/${id}`)}
                            disabled={saving}
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            className="edit-building-submit-btn"
                            disabled={saving}
                        >
                            {saving ? 'Saving Changes...' : '✓  Save Changes'}
                        </button>

                    </div>

                </div>

            </form>

        </div>
    )
}

export default EditBuilding
