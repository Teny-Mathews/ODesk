const configuredApiBaseUrl = import.meta.env.VITE_API_BASE_URL

export const API_BASE_URL = (
    configuredApiBaseUrl || 'http://127.0.0.1:8000'
).replace(/\/+$/, '')

export function getMediaUrl(image) {
    const imagePath = typeof image === 'string'
        ? image
        : image?.image || image?.image_url || image?.url || ''

    if (!imagePath || typeof imagePath !== 'string') return ''

    if (/^(?:[a-z][a-z\d+.-]*:)?\/\//i.test(imagePath)) {
        return imagePath
    }

    try {
        return new URL(imagePath, `${API_BASE_URL}/`).href
    } catch {
        return ''
    }
}
