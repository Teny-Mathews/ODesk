
function AdminDashboard() {
    return (
        <div className="admin-dashboard-content">

            {/* Welcome Section */}
            <div className="admin-welcome">
                <div>
                    <h1>Platform Overview</h1>
                    <p>
                        Monitor and manage the ODesk workspace rental platform.
                    </p>
                </div>
            </div>

            {/* Statistics */}
            <div className="admin-stats">

                <div className="admin-stat-card">
                    <div className="admin-stat-icon users-icon">♙</div>
                    <div className="admin-stat-info">
                        <p>Total Users</p>
                        <h2>1,248</h2>
                        <span>Registered platform users</span>
                    </div>
                </div>

                <div className="admin-stat-card">
                    <div className="admin-stat-icon buildings-icon">▤</div>
                    <div className="admin-stat-info">
                        <p>Total Buildings</p>
                        <h2>86</h2>
                        <span>Listed buildings</span>
                    </div>
                </div>

                <div className="admin-stat-card">
                    <div className="admin-stat-icon offices-icon">▣</div>
                    <div className="admin-stat-info">
                        <p>Office Spaces</p>
                        <h2>324</h2>
                        <span>Available and rented spaces</span>
                    </div>
                </div>

                <div className="admin-stat-card">
                    <div className="admin-stat-icon rentals-icon">⇄</div>
                    <div className="admin-stat-info">
                        <p>Active Rentals</p>
                        <h2>156</h2>
                        <span>Currently active rentals</span>
                    </div>
                </div>

            </div>

            {/* Quick Access */}
            <section className="admin-quick-section">
                <h2>Quick Access</h2>
                <p>Navigate to frequently used management sections.</p>

                <div className="admin-quick-grid">

                    <div className="admin-quick-card">
                        <span>♙</span>
                        <h3>User Management</h3>
                        <p>Manage owners and tenants</p>
                    </div>

                    <div className="admin-quick-card">
                        <span>▤</span>
                        <h3>Building Management</h3>
                        <p>View and manage buildings</p>
                    </div>

                    <div className="admin-quick-card">
                        <span>⇄</span>
                        <h3>Rental Management</h3>
                        <p>Monitor rental requests</p>
                    </div>

                    <div className="admin-quick-card">
                        <span>₹</span>
                        <h3>Payment Management</h3>
                        <p>Monitor rental payments</p>
                    </div>

                </div>
            </section>

            {/* Recent Activity */}
            <section className="admin-activity-section">
                <div className="admin-section-header">
                    <h2>Recent Platform Activity</h2>
                    <a href="#">View All</a>
                </div>

                <div className="admin-activity-list">

                    <div className="admin-activity-item">
                        <div className="activity-dot user-dot"></div>
                        <div>
                            <h4>New user registered</h4>
                            <p>A new tenant joined the platform.</p>
                        </div>
                        <span>Recently</span>
                    </div>

                    <div className="admin-activity-item">
                        <div className="activity-dot building-dot"></div>
                        <div>
                            <h4>New building added</h4>
                            <p>A building was listed by an owner.</p>
                        </div>
                        <span>Recently</span>
                    </div>

                    <div className="admin-activity-item">
                        <div className="activity-dot rental-dot"></div>
                        <div>
                            <h4>Rental request submitted</h4>
                            <p>A tenant submitted a new rental request.</p>
                        </div>
                        <span>Recently</span>
                    </div>

                </div>
            </section>

        </div>
    )
}

export default AdminDashboard
