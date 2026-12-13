import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import api from '../../services/api'
import { getMediaUrl } from '../../services/urls'
import FeaturedWorkspaceCard from '../../components/home/FeaturedWorkspaceCard'
import LocationCard from '../../components/home/LocationCard'
import {
    ArrowRightIcon,
    BuildingIcon,
    ClipboardCheckIcon,
    LayersIcon,
    SearchIcon,
    ShieldCheckIcon,
    UsersWorkflowIcon,
} from '../../components/home/HomeIcons'
import './Home.css'

function extractList(data, key) {
    if (Array.isArray(data)) return data
    if (Array.isArray(data?.results)) return data.results
    if (Array.isArray(data?.[key])) return data[key]
    return []
}

const WORKSPACE_SOLUTIONS = [
    {
        title: 'Commercial Buildings',
        description:
            'Explore verified commercial properties across cities and review building amenities.',
        cta: 'Browse Buildings',
        to: '/buildings',
        image: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1000&q=80',
        alt: 'Exterior of a modern commercial office building',
    },
    {
        title: 'Available Office Spaces',
        description:
            'Compare ready-to-rent office units by monthly rent, security deposit, and square footage.',
        cta: 'View Featured Offices',
        to: '/#featured-workspaces',
        image: 'https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=1000&q=80',
        alt: 'Bright modern corporate office interior',
    },
    {
        title: 'Tenant Rental Requests',
        description:
            'Submit rental requests online and manage active leases, payments, and maintenance.',
        cta: 'Join as Tenant',
        to: '/signup',
        image: 'https://images.unsplash.com/photo-1497215842964-222b430dc094?auto=format&fit=crop&w=1000&q=80',
        alt: 'Collaborative office workspace desks and seating',
    },
    {
        title: 'Owner Property Management',
        description:
            'List buildings, add office units with photos, and handle tenant rental requests directly.',
        cta: 'List Your Property',
        to: '/signup',
        image: 'https://images.unsplash.com/photo-1524758631624-e2822e304c36?auto=format&fit=crop&w=1000&q=80',
        alt: 'Executive conference and office suite interior',
    },
]

const WHY_ODESK_ITEMS = [
    {
        title: 'Discover Suitable Workspaces',
        description:
            'Browse commercial buildings and available office units with transparent address, city, and property details.',
        Icon: SearchIcon,
    },
    {
        title: 'Flexible Office Choices',
        description:
            'Compare available spaces by monthly rent, security deposit, floor area in sq.ft., and building or office amenities.',
        Icon: LayersIcon,
    },
    {
        title: 'Convenient Rental Requests',
        description:
            'Request an available office space directly online with your tenant account and track approval updates.',
        Icon: ClipboardCheckIcon,
    },
    {
        title: 'Direct Owner & Tenant Workflows',
        description:
            'Dedicated owner and tenant portals connect property owners directly with businesses seeking offices.',
        Icon: UsersWorkflowIcon,
    },
    {
        title: 'End-to-End Workspace Management',
        description:
            'Manage approved rentals, rental payments, maintenance requests, notifications, and reviews in one place.',
        Icon: ShieldCheckIcon,
    },
]

const HOW_IT_WORKS_STEPS = [
    {
        number: '01',
        title: 'Explore',
        description:
            'Browse commercial buildings by location, inspect available office spaces, and compare rent, area, and amenities.',
    },
    {
        number: '02',
        title: 'Request',
        description:
            'Sign in as a tenant and submit a rental request on an available office space directly to the property owner.',
    },
    {
        number: '03',
        title: 'Manage',
        description:
            'Once approved, track your active rental, handle payments, submit maintenance requests, and leave property reviews.',
    },
]

function Home() {
    const { hash } = useLocation()

    const [buildings, setBuildings] = useState([])
    const [buildingsLoading, setBuildingsLoading] = useState(true)
    const [buildingsError, setBuildingsError] = useState('')

    const [featuredOffices, setFeaturedOffices] = useState([])
    const [featuredLoading, setFeaturedLoading] = useState(true)
    const [featuredError, setFeaturedError] = useState('')

    const fetchMarketplaceData = useCallback(async () => {
        setBuildingsLoading(true)
        setFeaturedLoading(true)
        setBuildingsError('')
        setFeaturedError('')

        const [buildingResult, officeResult] = await Promise.allSettled([
            api.get('/buildings/browse/'),
            api.get('/buildings/offices/browse/'),
        ])

        if (buildingResult.status === 'fulfilled') {
            setBuildings(extractList(buildingResult.value.data, 'buildings'))
        } else {
            const err = buildingResult.reason
            setBuildings([])
            setBuildingsError(
                err?.response?.data?.detail ||
                err?.response?.data?.error ||
                'Unable to load buildings and locations. Please try again.'
            )
        }
        setBuildingsLoading(false)

        if (officeResult.status === 'fulfilled') {
            setFeaturedOffices(extractList(officeResult.value.data, 'offices'))
        } else {
            const err = officeResult.reason
            setFeaturedOffices([])
            setFeaturedError(
                err?.response?.data?.detail ||
                err?.response?.data?.error ||
                'Unable to load available offices. Please try again.'
            )
        }
        setFeaturedLoading(false)
    }, [])

    useEffect(() => {
        Promise.resolve().then(fetchMarketplaceData)
    }, [fetchMarketplaceData])

    useEffect(() => {
        if (!hash) return
        const targetId = hash.replace('#', '')
        const element = document.getElementById(targetId)
        if (element) {
            element.scrollIntoView({ behavior: 'smooth', block: 'start' })
        }
    }, [hash])

    const locations = useMemo(() => {
        const officeCountsByBuildingId = new Map()
        featuredOffices.forEach((office) => {
            const buildingId = office.building?.id || office.building
            if (buildingId == null) return
            const key = String(buildingId)
            officeCountsByBuildingId.set(key, (officeCountsByBuildingId.get(key) || 0) + 1)
        })

        const cityMap = new Map()
        buildings.forEach((building) => {
            const cityName = (building.city || '').trim()
            if (!cityName) return

            const key = cityName.toLowerCase()
            const existing = cityMap.get(key) || {
                city: cityName,
                district: building.district || '',
                state: building.state || '',
                buildingCount: 0,
                availableOfficeCount: 0,
                image: '',
            }

            existing.buildingCount += 1
            existing.availableOfficeCount +=
                officeCountsByBuildingId.get(String(building.id)) || 0

            if (!existing.image) {
                const buildingImg = getMediaUrl(building.images?.[0]?.image)
                if (buildingImg) {
                    existing.image = buildingImg
                } else {
                    const matchingOffice = featuredOffices.find(
                        (office) => String(office.building?.id || office.building) === String(building.id)
                    )
                    existing.image = getMediaUrl(matchingOffice?.images?.[0]?.image)
                }
            }

            cityMap.set(key, existing)
        })

        return Array.from(cityMap.values())
            .sort((a, b) =>
                b.availableOfficeCount - a.availableOfficeCount ||
                b.buildingCount - a.buildingCount
            )
            .slice(0, 6)
    }, [buildings, featuredOffices])

    const statistics = useMemo(() => {
        const uniqueCities = new Set(
            buildings
                .map((building) => (building.city || '').trim().toLowerCase())
                .filter(Boolean)
        )

        return [
            {
                label: 'Commercial Buildings',
                value: buildingsLoading
                    ? '...'
                    : buildingsError
                        ? '—'
                        : buildings.length.toLocaleString('en-IN'),
            },
            {
                label: 'Available Offices',
                value: featuredLoading
                    ? '...'
                    : featuredError
                        ? '—'
                        : featuredOffices.length.toLocaleString('en-IN'),
            },
            {
                label: 'Cities & Locations',
                value: buildingsLoading
                    ? '...'
                    : buildingsError
                        ? '—'
                        : uniqueCities.size.toLocaleString('en-IN'),
            },
        ]
    }, [
        buildings,
        buildingsLoading,
        buildingsError,
        featuredOffices,
        featuredLoading,
        featuredError,
    ])

    const spotlightBuilding = useMemo(() => {
        if (!buildings.length) return null
        return (
            buildings.find((building) => Boolean(getMediaUrl(building.images?.[0]?.image))) ||
            buildings[0]
        )
    }, [buildings])

    const spotlightOfficeCount = useMemo(() => {
        if (!spotlightBuilding) return 0
        return featuredOffices.filter(
            (office) => String(office.building?.id || office.building) === String(spotlightBuilding.id)
        ).length
    }, [featuredOffices, spotlightBuilding])

    const spotlightImage = spotlightBuilding
        ? getMediaUrl(spotlightBuilding.images?.[0]?.image)
        : ''

    const displayedOffices = featuredOffices.slice(0, 6)

    return (
        <div className="home-page">
            {/* 1. Full-Width Corporate Hero */}
            <section className="hero-section">
                <div className="hero-media-backdrop">
                    <img
                        src="https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=1600&q=85"
                        alt="Modern corporate office interior"
                        className="hero-background-image"
                    />
                    <div className="hero-overlay" aria-hidden="true" />
                </div>

                <div className="hero-inner">
                    <div className="hero-content">
                        <span className="hero-eyebrow">ODESK WORKSPACE MARKETPLACE</span>
                        <h1>Corporate office spaces built for modern teams</h1>
                        <p>
                            Discover commercial buildings, compare available office spaces by
                            rent, area, and amenities, and connect directly with property owners
                            through ODesk.
                        </p>

                        <div className="hero-actions">
                            <Link to="/buildings" className="hero-primary-btn">
                                <span>Explore Workspaces</span>
                                <ArrowRightIcon className="btn-arrow-icon" />
                            </Link>
                            <Link to="/signup" className="hero-secondary-btn">
                                List Your Property
                            </Link>
                        </div>
                    </div>
                </div>
            </section>

            {/* 2. Real-Time ODesk Statistics Strip */}
            <section className="stats-strip-section" aria-label="Platform statistics">
                <div className="stats-strip-container">
                    <div className="stats-strip-intro">
                        <span className="section-eyebrow">LIVE MARKETPLACE INVENTORY</span>
                        <h2>Verified spaces ready for your business</h2>
                    </div>

                    <div className="stats-strip-grid">
                        {statistics.map((stat) => (
                            <div className="stat-item" key={stat.label}>
                                <strong>{stat.value}</strong>
                                <span>{stat.label}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* 3. Explore Workspace Solutions (Horizontal Row) */}
            <section className="solutions-section">
                <div className="home-section-container">
                    <div className="section-header-row">
                        <div>
                            <span className="section-eyebrow">WORKSPACE SOLUTIONS</span>
                            <h2>Built for tenants and property owners</h2>
                            <p>
                                Explore available buildings, compare office spaces, or manage
                                your commercial properties from one platform.
                            </p>
                        </div>

                        <Link to="/buildings" className="section-inline-link">
                            <span>Explore Directory</span>
                            <ArrowRightIcon className="btn-arrow-icon" />
                        </Link>
                    </div>

                    <div className="solutions-row">
                        {WORKSPACE_SOLUTIONS.map((solution) => (
                            <article className="solution-card" key={solution.title}>
                                <div className="solution-card-media">
                                    <img
                                        src={solution.image}
                                        alt={solution.alt}
                                        loading="lazy"
                                    />
                                </div>
                                <div className="solution-card-body">
                                    <h3>{solution.title}</h3>
                                    <p>{solution.description}</p>
                                    <Link to={solution.to} className="solution-card-link">
                                        <span>{solution.cta}</span>
                                        <ArrowRightIcon className="btn-arrow-icon" />
                                    </Link>
                                </div>
                            </article>
                        ))}
                    </div>
                </div>
            </section>

            {/* 4. Explore Locations */}
            <section id="locations" className="locations-section">
                <div className="home-section-container">
                    <div className="section-header-row">
                        <div>
                            <span className="section-eyebrow">EXPLORE LOCATIONS</span>
                            <h2>Offices across active cities</h2>
                            <p>
                                Locations and availability calculated directly from active
                                commercial buildings on ODesk.
                            </p>
                        </div>

                        <Link to="/buildings" className="section-inline-link">
                            <span>All Buildings</span>
                            <ArrowRightIcon className="btn-arrow-icon" />
                        </Link>
                    </div>

                    {buildingsLoading ? (
                        <div className="home-state-box" role="status" aria-live="polite">
                            <p>Loading active locations...</p>
                        </div>
                    ) : buildingsError ? (
                        <div className="home-state-box" role="alert">
                            <p>{buildingsError}</p>
                            <button
                                type="button"
                                className="home-retry-btn"
                                onClick={fetchMarketplaceData}
                            >
                                Try Again
                            </button>
                        </div>
                    ) : locations.length === 0 ? (
                        <div className="home-state-box">
                            <p>No active building locations are listed yet.</p>
                        </div>
                    ) : (
                        <div className="locations-grid">
                            {locations.map((location) => (
                                <LocationCard key={location.city} location={location} />
                            ))}
                        </div>
                    )}
                </div>
            </section>

            {/* 5. Featured Workspaces (Live Office Browsing API) */}
            <section id="featured-workspaces" className="featured-section">
                <div className="home-section-container">
                    <div className="section-header-row">
                        <div>
                            <span className="section-eyebrow">FEATURED WORKSPACES</span>
                            <h2>Latest available office spaces</h2>
                            <p>
                                Browse real available offices with monthly rent, area, and
                                building location details.
                            </p>
                        </div>

                        <Link to="/buildings" className="section-inline-link">
                            <span>View All Spaces</span>
                            <ArrowRightIcon className="btn-arrow-icon" />
                        </Link>
                    </div>

                    {featuredLoading ? (
                        <div className="home-state-box" role="status" aria-live="polite">
                            <p>Loading featured workspaces...</p>
                        </div>
                    ) : featuredError ? (
                        <div className="home-state-box" role="alert">
                            <p>{featuredError}</p>
                            <button
                                type="button"
                                className="home-retry-btn"
                                onClick={fetchMarketplaceData}
                            >
                                Try Again
                            </button>
                        </div>
                    ) : displayedOffices.length === 0 ? (
                        <div className="home-state-box">
                            <p>No available offices to feature right now.</p>
                        </div>
                    ) : (
                        <div className="featured-grid">
                            {displayedOffices.map((office) => (
                                <FeaturedWorkspaceCard key={office.id} office={office} />
                            ))}
                        </div>
                    )}
                </div>
            </section>

            {/* 6. Featured Workspace Promotional Banner */}
            <section className="spotlight-banner-section">
                <div className="home-section-container">
                    <div className="spotlight-banner">
                        <div className="spotlight-banner-content">
                            <span className="spotlight-eyebrow">
                                {spotlightBuilding ? 'FEATURED PROPERTY' : 'FOR PROPERTY OWNERS & TEAMS'}
                            </span>
                            <h2>
                                {spotlightBuilding
                                    ? spotlightBuilding.building_name
                                    : 'Streamlined office discovery and property management'}
                            </h2>
                            <p>
                                {spotlightBuilding
                                    ? spotlightBuilding.description ||
                                      `Located in ${[spotlightBuilding.city, spotlightBuilding.state].filter(Boolean).join(', ')}. Explore this commercial building and review available office suites.`
                                    : 'Whether you are searching for your next corporate office or managing commercial buildings, ODesk keeps listings, requests, and leases organized.'}
                            </p>

                            {spotlightBuilding && (
                                <div className="spotlight-meta">
                                    <span>
                                        {[spotlightBuilding.city, spotlightBuilding.district, spotlightBuilding.state]
                                            .filter(Boolean)
                                            .join(', ')}
                                    </span>
                                    <span aria-hidden="true">·</span>
                                    <span>
                                        {spotlightOfficeCount}{' '}
                                        {spotlightOfficeCount === 1 ? 'Available Office' : 'Available Offices'}
                                    </span>
                                </div>
                            )}

                            <div className="spotlight-actions">
                                <Link
                                    to={spotlightBuilding ? `/buildings/${spotlightBuilding.id}` : '/buildings'}
                                    className="spotlight-primary-btn"
                                >
                                    <span>
                                        {spotlightBuilding ? 'View Building Details' : 'Browse Buildings'}
                                    </span>
                                    <ArrowRightIcon className="btn-arrow-icon" />
                                </Link>
                                <Link to="/signup" className="spotlight-secondary-btn">
                                    List Your Property
                                </Link>
                            </div>
                        </div>

                        <div className="spotlight-banner-media">
                            {spotlightImage ? (
                                <img
                                    src={spotlightImage}
                                    alt={spotlightBuilding?.building_name || 'Featured commercial building'}
                                    loading="lazy"
                                />
                            ) : (
                                <div className="spotlight-media-fallback">
                                    <img
                                        src="https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1200&q=80"
                                        alt="Commercial office building architecture"
                                        loading="lazy"
                                    />
                                    <span className="spotlight-fallback-mark">
                                        <BuildingIcon className="spotlight-fallback-icon" />
                                    </span>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </section>

            {/* 7. Why Choose ODesk */}
            <section className="why-section">
                <div className="home-section-container">
                    <div className="section-header-centered">
                        <span className="section-eyebrow">WHY CHOOSE ODESK</span>
                        <h2>Designed for transparent office leasing</h2>
                        <p>
                            Everything tenants and property owners need to discover spaces,
                            handle rental requests, and manage ongoing office leases.
                        </p>
                    </div>

                    <div className="why-grid">
                        {WHY_ODESK_ITEMS.map(({ title, description, Icon }) => (
                            <article className="why-card" key={title}>
                                <div className="why-icon-box">
                                    <Icon className="why-icon-svg" />
                                </div>
                                <h3>{title}</h3>
                                <p>{description}</p>
                            </article>
                        ))}
                    </div>
                </div>
            </section>

            {/* 8. How ODesk Works */}
            <section id="how-it-works" className="how-section">
                <div className="home-section-container">
                    <div className="section-header-centered">
                        <span className="section-eyebrow">HOW ODESK WORKS</span>
                        <h2>From workspace search to active management</h2>
                        <p>
                            A clear three-step workflow connecting businesses with available
                            commercial office spaces.
                        </p>
                    </div>

                    <div className="how-grid">
                        {HOW_IT_WORKS_STEPS.map((step) => (
                            <article className="how-card" key={step.number}>
                                <span className="how-number">{step.number}</span>
                                <h3>{step.title}</h3>
                                <p>{step.description}</p>
                            </article>
                        ))}
                    </div>
                </div>
            </section>

            {/* 9. Bottom Promotional CTA */}
            <section className="home-cta-section">
                <div className="home-section-container">
                    <div className="home-cta-box">
                        <div className="home-cta-copy">
                            <span className="spotlight-eyebrow">GET STARTED WITH ODESK</span>
                            <h2>Ready to find your next corporate workspace?</h2>
                            <p>
                                Browse available commercial buildings and office suites, or create
                                an owner account to list your property on ODesk.
                            </p>
                        </div>

                        <div className="home-cta-actions">
                            <Link to="/buildings" className="spotlight-primary-btn">
                                <span>Explore Workspaces</span>
                                <ArrowRightIcon className="btn-arrow-icon" />
                            </Link>
                            <Link to="/contact" className="spotlight-secondary-btn">
                                Contact Us
                            </Link>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    )
}

export default Home
