
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'

// ==========================================================================
// 1. PUBLIC PAGES
// ==========================================================================
import Home from './pages/public/Home'
import About from './pages/public/About'
import Contact from './pages/public/Contact'
import Buildings from './pages/public/Buildings'
import BuildingDetails from './pages/public/BuildingDetails'
import OfficeDetails from './pages/public/OfficeDetails'

// ==========================================================================
// 2. AUTHENTICATION PAGES
// ==========================================================================
import SignUp from './pages/auth/SignUp'
import SignIn from './pages/auth/SignIn'
import ForgotPassword from './pages/auth/ForgotPassword'
import ResetPassword from './pages/auth/ResetPassword'

// ==========================================================================
// 3. SHARED ACCOUNT PAGES
// ==========================================================================
import Profile from './pages/account/Profile'
import EditProfile from './pages/account/EditProfile'
import ChangePassword from './pages/account/ChangePassword'

// ==========================================================================
// 4. TENANT PAGES
// ==========================================================================
import TenantDashboard from './pages/tenant/TenantDashboard'
import TenantMyRentals from './pages/tenant/TenantMyRentals'
import TenantReviews from './pages/tenant/TenantReviews'
import TenantNotifications from './pages/tenant/TenantNotifications'
import TenantPayments from './pages/tenant/TenantPayments'
import TenantMaintenance from './pages/tenant/TenantMaintenance'
import TenantMaintenanceDetails from './pages/tenant/TenantMaintenanceDetails'
import TenantRentalDetails from './pages/tenant/TenantRentalDetails'
import TenantPaymentDetails from './pages/tenant/TenantPaymentDetails'
import TenantBrowseBuildings from './pages/tenant/TenantBrowseBuildings'
import TenantBuildingDetails from './pages/tenant/TenantBuildingDetails'
import TenantOfficeDetails from './pages/tenant/TenantOfficeDetails'
import TenantRentOffice from './pages/tenant/TenantRentOffice'

// ==========================================================================
// 5. OWNER PAGES
// ==========================================================================
import OwnerDashboard from './pages/owner/OwnerDashboard'
import OwnerBuildings from './pages/owner/OwnerBuildings'
import AddBuilding from './pages/owner/AddBuilding'
import OwnerBuildingDetails from './pages/owner/OwnerBuildingDetails'
import AddOfficeSpace from './pages/owner/AddOfficeSpace'
import EditBuilding from './pages/owner/EditBuilding'
import EditOfficeSpace from './pages/owner/EditOfficeSpace'
import MyOffices from './pages/owner/MyOffices'
import OwnerOfficeDetails from './pages/owner/OfficeDetails'
import OwnerRentals from './pages/owner/OwnerRentals'
import OwnerPayments from './pages/owner/OwnerPayments'
import OwnerReviews from './pages/owner/OwnerReviews'
import OwnerMaintenance from './pages/owner/OwnerMaintenance'
import OwnerNotifications from './pages/owner/OwnerNotifications'
import OwnerRentalDetails from './pages/owner/OwnerRentalDetails'
import OwnerPaymentDetails from './pages/owner/OwnerPaymentDetails'
import OwnerMaintenanceDetails from './pages/owner/OwnerMaintenanceDetails'

// ==========================================================================
// 6. LAYOUTS & COMPONENTS
// ==========================================================================
import MainLayout from './layouts/MainLayout'
import TenantLayout from './layouts/TenantLayout'
import OwnerLayout from './layouts/OwnerLayout'
import ProtectedRoute from './components/ProtectedRoute'
import RedirectWithOpen from './components/common/RedirectWithOpen'

function App() {
    return (
        <BrowserRouter>
            <Routes>

                {/* ================= PUBLIC ROUTES ================= */}

                <Route
                    path="/"
                    element={
                        <MainLayout>
                            <Home />
                        </MainLayout>
                    }
                />

                <Route
                    path="/about"
                    element={
                        <MainLayout>
                            <About />
                        </MainLayout>
                    }
                />

                <Route
                    path="/contact"
                    element={
                        <MainLayout>
                            <Contact />
                        </MainLayout>
                    }
                />

                <Route
                    path="/buildings"
                    element={
                        <MainLayout>
                            <Buildings />
                        </MainLayout>
                    }
                />

                <Route
                    path="/buildings/:id"
                    element={
                        <MainLayout>
                            <BuildingDetails />
                        </MainLayout>
                    }
                />

                <Route
                    path="/offices/:id"
                    element={
                        <MainLayout>
                            <OfficeDetails />
                        </MainLayout>
                    }
                />

                {/* ================= AUTH ROUTES ================= */}

                <Route
                    path="/signup"
                    element={
                        <MainLayout>
                            <SignUp />
                        </MainLayout>
                    }
                />

                <Route
                    path="/signin"
                    element={
                        <MainLayout>
                            <SignIn />
                        </MainLayout>
                    }
                />

                <Route
                    path="/forgot-password"
                    element={
                        <MainLayout>
                            <ForgotPassword />
                        </MainLayout>
                    }
                />

                <Route
                    path="/reset-password"
                    element={
                        <MainLayout>
                            <ResetPassword />
                        </MainLayout>
                    }
                />

                {/* ================= REDIRECTS ================= */}

                <Route
                    path="/register"
                    element={<Navigate to="/signup" replace />}
                />

                <Route
                    path="/login"
                    element={<Navigate to="/signin" replace />}
                />

                <Route
                    path="/owner"
                    element={<Navigate to="/owner/dashboard" replace />}
                />

                {/* ================= PROTECTED ROUTES ================= */}

                {/* --- TENANT ROUTES --- */}
                <Route element={<ProtectedRoute requiredRole="tenant" />}>

                    <Route path="/tenant" element={<TenantLayout />}>

                        <Route
                            index
                            element={<TenantDashboard />}
                        />

                        <Route
                            path="dashboard"
                            element={<TenantDashboard />}
                        />

                        {/* My Rentals */}
                        <Route
                            path="my-rentals"
                            element={<TenantMyRentals />}
                        />

                        <Route
                            path="my-rentals/:id"
                            element={<TenantRentalDetails />}
                        />

                        {/* Legacy route: redirect into the unified rentals view */}
                        <Route
                            path="my-rented-offices"
                            element={<Navigate to="/tenant/my-rentals?filter=active" replace />}
                        />

                        {/* Browse Buildings */}
                        <Route
                            path="browse-buildings"
                            element={<TenantBrowseBuildings />}
                        />

                        <Route
                            path="buildings/:id"
                            element={<TenantBuildingDetails />}
                        />

                        {/* Office Details */}
                        <Route
                            path="offices/:id"
                            element={<TenantOfficeDetails />}
                        />

                        {/* Rent Office */}
                        <Route
                            path="rent-office/:id"
                            element={<TenantRentOffice />}
                        />

                        {/* Payments */}
                        <Route
                            path="payments"
                            element={<TenantPayments />}
                        />

                        <Route
                            path="payments/:id"
                            element={<TenantPaymentDetails />}
                        />

                        {/* Reviews */}
                        <Route
                            path="reviews"
                            element={<TenantReviews />}
                        />

                        {/* Maintenance */}
                        <Route
                            path="maintenance"
                            element={<TenantMaintenance />}
                        />

                        <Route
                            path="maintenance/:id"
                            element={<TenantMaintenanceDetails />}
                        />

                        {/* Notifications */}
                        <Route
                            path="notifications"
                            element={<TenantNotifications />}
                        />

                        <Route
                            path="notifications/:id"
                            element={<RedirectWithOpen to="/tenant/notifications" />}
                        />

                        {/* Account */}
                        <Route
                            path="profile"
                            element={<Profile />}
                        />

                        <Route
                            path="profile/edit"
                            element={<EditProfile />}
                        />

                        <Route
                            path="change-password"
                            element={<ChangePassword />}
                        />

                    </Route>

                </Route>

                {/* --- OWNER ROUTES --- */}
                <Route element={<ProtectedRoute requiredRole="owner" />}>

                    <Route path="/owner" element={<OwnerLayout />}>

                        <Route
                            index
                            element={<OwnerDashboard />}
                        />

                        <Route
                            path="dashboard"
                            element={<OwnerDashboard />}
                        />

                        {/* Buildings */}
                        <Route
                            path="buildings"
                            element={<OwnerBuildings />}
                        />

                        <Route
                            path="buildings/add"
                            element={<AddBuilding />}
                        />

                        <Route
                            path="buildings/:id"
                            element={<OwnerBuildingDetails />}
                        />

                        <Route
                            path="buildings/:id/edit"
                            element={<EditBuilding />}
                        />

                        {/* Offices */}
                        <Route
                            path="offices"
                            element={<MyOffices />}
                        />

                        <Route
                            path="buildings/:id/offices/add"
                            element={<AddOfficeSpace />}
                        />

                        <Route
                            path="buildings/:id/offices/:officeId"
                            element={<OwnerOfficeDetails />}
                        />

                        <Route
                            path="buildings/:id/offices/:officeId/edit"
                            element={<EditOfficeSpace />}
                        />

                        {/* Rentals */}
                        <Route
                            path="rentals"
                            element={<OwnerRentals />}
                        />

                        <Route
                            path="rentals/:id"
                            element={<OwnerRentalDetails />}
                        />

                        {/* Legacy rental routes: redirect into the unified view */}
                        <Route
                            path="rental-requests"
                            element={<Navigate to="/owner/rentals?filter=requests" replace />}
                        />

                        <Route
                            path="rental-requests/:id"
                            element={<OwnerRentalDetails />}
                        />

                        <Route
                            path="my-rentals"
                            element={<Navigate to="/owner/rentals?filter=active" replace />}
                        />

                        <Route
                            path="my-rentals/:id"
                            element={<OwnerRentalDetails />}
                        />

                        {/* Payments */}
                        <Route
                            path="payments"
                            element={<OwnerPayments />}
                        />

                        <Route
                            path="payments/:id"
                            element={<OwnerPaymentDetails />}
                        />

                        {/* Reviews */}
                        <Route
                            path="reviews"
                            element={<OwnerReviews />}
                        />

                        <Route
                            path="reviews/:id"
                            element={<RedirectWithOpen to="/owner/reviews" />}
                        />

                        {/* Maintenance */}
                        <Route
                            path="maintenance"
                            element={<OwnerMaintenance />}
                        />

                        <Route
                            path="maintenance/:id"
                            element={<OwnerMaintenanceDetails />}
                        />

                        {/* Notifications */}
                        <Route
                            path="notifications"
                            element={<OwnerNotifications />}
                        />

                        <Route
                            path="notifications/:id"
                            element={<RedirectWithOpen to="/owner/notifications" />}
                        />

                        {/* Account */}
                        <Route
                            path="profile"
                            element={<Profile />}
                        />

                        <Route
                            path="profile/edit"
                            element={<EditProfile />}
                        />

                        <Route
                            path="change-password"
                            element={<ChangePassword />}
                        />

                    </Route>

                </Route>

                {/* ================= 404 ROUTE ================= */}

                <Route
                    path="*"
                    element={
                        <MainLayout>
                            <div style={{ padding: '4rem', textAlign: 'center' }}>
                                <h1 style={{ fontSize: '3rem', marginBottom: '1rem' }}>404</h1>
                                <p style={{ fontSize: '1.25rem', color: '#718078' }}>
                                    Oops! The page you are looking for does not exist.
                                </p>
                                <Navigate to="/" replace />
                            </div>
                        </MainLayout>
                    }
                />

            </Routes>
        </BrowserRouter>
    )
}

export default App
