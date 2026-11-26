
import { Routes, Route, useLocation } from 'react-router-dom'
import { useLayoutEffect } from 'react'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import Home from './pages/Home'
import Register from './pages/Register'
import Login from './pages/Login'
import AdminDashboard from './pages/AdminDashboard'
import AdminLayout from './layouts/AdminLayout'
import Users from './pages/Users'

function ScrollToSection() {
    const location = useLocation()

    useLayoutEffect(() => {
        if (location.hash) {
            const sectionId = location.hash.substring(1)
            const section = document.getElementById(sectionId)

            if (section) {
                section.scrollIntoView({ behavior: 'smooth' })
            }
        } else {
            window.scrollTo(0, 0)
        }
    }, [location.pathname, location.hash])

    return null
}

function App() {
    const location = useLocation()
    const isAdminPage = location.pathname.startsWith('/admin')

    return (
        <div>
            <ScrollToSection />

            {!isAdminPage && <Navbar />}

            <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/register" element={<Register />} />
                <Route path="/login" element={<Login />} />

                {/* Admin Routes */}
                <Route path="/admin-dashboard" element={<AdminLayout />}>
                    <Route index element={<AdminDashboard />} />
                    <Route path="users" element={<Users />} />
                    <Route path="buildings" element={<h1>Building Management</h1>} />
                    <Route path="offices" element={<h1>Office Space Management</h1>} />
                    <Route path="rentals" element={<h1>Rental Management</h1>} />
                    <Route path="payments" element={<h1>Payment Management</h1>} />
                    <Route path="reviews" element={<h1>Review Management</h1>} />
                    <Route path="maintenance" element={<h1>Maintenance Management</h1>} />
                    <Route path="settings" element={<h1>Admin Settings</h1>} />
                </Route>
            </Routes>

            {!isAdminPage && <Footer />}
        </div>
    )
}

export default App
