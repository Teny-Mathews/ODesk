
import './Users.css'

function Users() {
    const users = [
        {
            id: 1,
            name: 'John Mathew',
            email: 'john@example.com',
            role: 'Owner',
            status: 'Active',
            joined: 'Nov 20, 2026'
        },
        {
            id: 2,
            name: 'Sarah Thomas',
            email: 'sarah@example.com',
            role: 'Tenant',
            status: 'Active',
            joined: 'Nov 21, 2026'
        },
        {
            id: 3,
            name: 'David Joseph',
            email: 'david@example.com',
            role: 'Owner',
            status: 'Active',
            joined: 'Nov 22, 2026'
        },
        {
            id: 4,
            name: 'Anna George',
            email: 'anna@example.com',
            role: 'Tenant',
            status: 'Inactive',
            joined: 'Nov 23, 2026'
        },
        {
            id: 5,
            name: 'Michael Paul',
            email: 'michael@example.com',
            role: 'Tenant',
            status: 'Active',
            joined: 'Nov 24, 2026'
        }
    ]

    return (
        <div className="users-page">

            <div className="users-page-header">
                <div>
                    <h1>User Management</h1>
                    <p>Manage tenants, owners and platform users.</p>
                </div>
            </div>

            {/* Summary Cards */}
            <div className="users-stats">

                <div className="users-stat-card">
                    <div className="users-stat-icon total-users-icon">♙</div>
                    <div>
                        <p>Total Users</p>
                        <h2>1,248</h2>
                    </div>
                </div>

                <div className="users-stat-card">
                    <div className="users-stat-icon owners-icon">⌂</div>
                    <div>
                        <p>Owners</p>
                        <h2>386</h2>
                    </div>
                </div>

                <div className="users-stat-card">
                    <div className="users-stat-icon tenants-icon">♧</div>
                    <div>
                        <p>Tenants</p>
                        <h2>862</h2>
                    </div>
                </div>

            </div>

        </div>
    )
}

export default Users
