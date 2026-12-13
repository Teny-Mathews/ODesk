
import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../services/api'
import './AddBuilding.css'

function AddBuilding() {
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
    const [amenities, setAmenities] = useState([])
    const [selectedAmenities, setSelectedAmenities] = useState([])
    const [amenitiesLoading, setAmenitiesLoading] = useState(true)
    const [amenitiesError, setAmenitiesError] = useState('')
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')

    // FETCH BUILDING AMENITIES FROM DATABASE
    const fetchAmenities = useCallback(async () => {
        setAmenitiesLoading(true)
        setAmenitiesError('')

        try {
            const response = await api.get('/buildings/amenities/')

            const responseData = response.data

            // Supports normal and paginated responses
            const amenityList = Array.isArray(responseData)
                ? responseData
                : Array.isArray(responseData?.results)
                    ? responseData.results
                    : []

            const buildingAmenities = amenityList.filter(amenity => {
                const type = amenity.amenity_type?.toLowerCase()

                return type === 'building' || type === 'both'
            })

            setAmenities(buildingAmenities)

            if (amenityList.length === 0) {
                setAmenitiesError(
                    'No amenities were returned by the API. Please check the amenities database.'
                )
            } else if (buildingAmenities.length === 0) {
                setAmenitiesError(
                    'No building amenities found. Check the amenity_type field in your database.'
                )
            }

        } catch (err) {
            console.error(
                'Error fetching amenities:',
                err.response?.data || err
            )

            if (err.response?.status === 401) {
                setAmenitiesError('Please log in again to load amenities.')
            } else if (err.response?.status === 403) {
                setAmenitiesError('You do not have permission to view amenities.')
            } else {
                setAmenitiesError(
                    err.response?.data?.detail ||
                    'Unable to load amenities. Please check the backend.'
                )
            }
        } finally {
            setAmenitiesLoading(false)
        }
    }, [])

    useEffect(() => {
        Promise.resolve().then(fetchAmenities)
    }, [fetchAmenities])

    // FORM INPUT CHANGE
    const handleChange = (e) => {
        setFormData(prev => ({
            ...prev,
            [e.target.name]: e.target.value
        }))
    }

    // IMAGE SELECTION
    const handleImageChange = (e) => {
        const selectedImages = Array.from(e.target.files || [])
        setImages(prev => [...prev, ...selectedImages])
        e.target.value = ''
    }

    // DRAG AND DROP IMAGES
    const handleDrop = (e) => {
        e.preventDefault()

        const droppedImages = Array.from(e.dataTransfer.files || [])
            .filter(file => file.type.startsWith('image/'))

        setImages(prev => [...prev, ...droppedImages])
    }

    // REMOVE IMAGE
    const removeImage = (indexToRemove) => {
        setImages(prev =>
            prev.filter((_, index) => index !== indexToRemove)
        )
    }

    // AMENITY SELECTION
    const handleAmenityChange = (amenityId) => {
        setSelectedAmenities(prev =>
            prev.includes(amenityId)
                ? prev.filter(id => id !== amenityId)
                : [...prev, amenityId]
        )
    }

    // SUBMIT FORM
    const handleSubmit = async (e) => {
        e.preventDefault()

        setLoading(true)
        setError('')

        try {
            // STEP 1: CREATE BUILDING
            const response = await api.post(
                '/buildings/listcreate',
                formData
            )

            const buildingId = response.data.id

            // STEP 2: SAVE BUILDING AMENITIES
            if (selectedAmenities.length > 0) {
                await api.post(
                    `/buildings/${buildingId}/amenities/`,
                    {
                        amenities: selectedAmenities
                    }
                )
            }

            // STEP 3: UPLOAD BUILDING IMAGES
            for (const image of images) {
                const imageData = new FormData()
                imageData.append('image', image)

                await api.post(
                    `/buildings/${buildingId}/images/`,
                    imageData
                )
            }

            alert('Building added successfully!')

            navigate('/owner/buildings')

        } catch (err) {
            console.error(
                'Building creation error:',
                err.response?.data || err
            )

            const errorData = err.response?.data

            if (typeof errorData === 'string') {
                setError(errorData)
            } else if (errorData && typeof errorData === 'object') {
                const errorMessages = Object.entries(errorData)
                    .map(([field, messages]) => {
                        const message = Array.isArray(messages)
                            ? messages.join(', ')
                            : typeof messages === 'object'
                                ? JSON.stringify(messages)
                                : messages

                        return `${field}: ${message}`
                    })
                    .join('\n')

                setError(
                    errorMessages ||
                    'Failed to create building or upload images.'
                )
            } else {
                setError(
                    'Unable to connect to the server. Please try again.'
                )
            }

        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="add-building-page">

            {/* PAGE HEADER */}

            <div className="add-building-topbar">

                <div className="add-building-heading">

                    <div className="add-building-title-icon">
                        ▥
                    </div>

                    <div>
                        <h1>Add Building</h1>
                        <p>List a new building on OfficeHub</p>
                    </div>

                </div>

                <button
                    type="button"
                    className="back-buildings-btn"
                    onClick={() => navigate('/owner/buildings')}
                >
                    ← Back to Buildings
                </button>

            </div>

            <form
                className="add-building-form"
                onSubmit={handleSubmit}
            >

                <div className="add-building-columns">

                    {/* LEFT SIDE - BUILDING DETAILS */}

                    <section className="building-panel building-details-panel">

                        <div className="building-panel-heading">

                            <span className="panel-heading-icon">
                                ▦
                            </span>

                            <div>
                                <h2>Building Details</h2>
                                <p>Enter the basic information about your property.</p>
                            </div>

                        </div>

                        <div className="building-fields-grid">

                            <div className="building-field full-width">
                                <label htmlFor="building_name">
                                    Building Name <span>*</span>
                                </label>

                                <input
                                    type="text"
                                    id="building_name"
                                    name="building_name"
                                    value={formData.building_name}
                                    onChange={handleChange}
                                    placeholder="e.g. Business Tower"
                                    required
                                />
                            </div>

                            <div className="building-field full-width">
                                <label htmlFor="address">
                                    Address <span>*</span>
                                </label>

                                <input
                                    type="text"
                                    id="address"
                                    name="address"
                                    value={formData.address}
                                    onChange={handleChange}
                                    placeholder="e.g. 123 Business Street"
                                    required
                                />
                            </div>

                            <div className="building-field">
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

                            <div className="building-field">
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

                            <div className="building-field">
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

                            <div className="building-field">
                                <label htmlFor="pincode">
                                    Pincode <span>*</span>
                                </label>

                                <input
                                    type="text"
                                    id="pincode"
                                    name="pincode"
                                    value={formData.pincode}
                                    onChange={handleChange}
                                    placeholder="e.g. 682001"
                                    maxLength="10"
                                    required
                                />
                            </div>

                            <div className="building-field full-width">
                                <label htmlFor="description">
                                    Description
                                </label>

                                <textarea
                                    id="description"
                                    name="description"
                                    value={formData.description}
                                    onChange={handleChange}
                                    placeholder="Enter a short description about the building..."
                                    rows="3"
                                />
                            </div>

                        </div>

                        {/* BUILDING AMENITIES */}

                        <div className="building-amenities-block">

                            <div className="amenities-title-row">

                                <span className="amenities-title-icon">
                                    ★
                                </span>

                                <h3>Amenities</h3>

                            </div>

                            <p className="amenities-instruction">
                                Select the facilities available in your building.
                            </p>

                            {amenitiesLoading ? (
                                <p className="amenities-status">
                                    Loading amenities from database...
                                </p>
                            ) : amenities.length > 0 ? (

                                <div className="building-amenities-grid">

                                    {amenities.map(amenity => (

                                        <label
                                            key={amenity.id}
                                            className={`building-amenity-option ${
                                                selectedAmenities.includes(amenity.id)
                                                    ? 'selected'
                                                    : ''
                                            }`}
                                        >

                                            <input
                                                type="checkbox"
                                                checked={selectedAmenities.includes(amenity.id)}
                                                onChange={() => handleAmenityChange(amenity.id)}
                                            />

                                            <span>{amenity.name}</span>

                                        </label>

                                    ))}

                                </div>

                            ) : (

                                <div className="amenities-error">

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

                    {/* RIGHT SIDE - BUILDING IMAGES */}

                    <section className="building-panel building-images-panel">

                        <div className="building-panel-heading">

                            <span className="panel-heading-icon">
                                ▣
                            </span>

                            <div>
                                <h2>Building Images</h2>
                                <p>Upload photos of your property.</p>
                            </div>

                        </div>

                        <label
                            htmlFor="building-images"
                            className="building-dropzone"
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={handleDrop}
                        >

                            <span className="upload-cloud-icon">
                                ↑
                            </span>

                            <strong>Drag &amp; drop images here</strong>

                            <span>or click to upload</span>

                            <small>
                                Supports JPG, JPEG, PNG and WebP
                            </small>

                        </label>

                        <input
                            type="file"
                            id="building-images"
                            className="building-file-input"
                            accept="image/*"
                            multiple
                            onChange={handleImageChange}
                        />

                        {/* IMAGE PREVIEW */}

                        {images.length > 0 ? (

                            <div className="building-selected-images">

                                <div className="selected-images-heading">
                                    <strong>Selected Images</strong>

                                    <span>
                                        {images.length} {images.length === 1 ? 'image' : 'images'}
                                    </span>
                                </div>

                                <div className="building-image-preview">

                                    {images.map((image, index) => (

                                        <div
                                            className="building-image-preview-item"
                                            key={`${image.name}-${index}`}
                                        >

                                            <img
                                                src={URL.createObjectURL(image)}
                                                alt={`Building preview ${index + 1}`}
                                            />

                                            <button
                                                type="button"
                                                className="remove-building-image"
                                                onClick={() => removeImage(index)}
                                            >
                                                ×
                                            </button>

                                            <span title={image.name}>
                                                {image.name}
                                            </span>

                                        </div>

                                    ))}

                                </div>

                            </div>

                        ) : (

                            <div className="building-image-empty">
                                <span>▧</span>
                                <p>Your selected building photos will appear here.</p>
                            </div>

                        )}

                        <div className="building-upload-note">
                            <span>✓</span>
                            <p>You can upload multiple images for your building.</p>
                        </div>

                    </section>

                </div>

                {/* ERROR MESSAGE */}

                {error && (
                    <div className="building-form-error">
                        <strong>Unable to save building</strong>
                        <p>{error}</p>
                    </div>
                )}

                {/* FORM BUTTONS */}

                <div className="add-building-form-actions">

                    <p>
                        <span>*</span> Required fields
                    </p>

                    <div className="building-action-buttons">

                        <button
                            type="button"
                            className="cancel-building-btn"
                            onClick={() => navigate('/owner/buildings')}
                            disabled={loading}
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            className="save-building-btn"
                            disabled={loading}
                        >
                            {loading ? 'Saving Building...' : '▣  Save Building'}
                        </button>

                    </div>

                </div>

            </form>

        </div>
    )
}

export default AddBuilding
