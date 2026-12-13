import { Navigate, useParams } from 'react-router-dom'

// Keeps legacy detail links working after detail views were consolidated
// into their list pages. The `open` query parameter tells the list which
// record to expand.
function RedirectWithOpen({ to }) {
    const { id } = useParams()
    const target = id ? `${to}?open=${encodeURIComponent(id)}` : to

    return <Navigate to={target} replace />
}

export default RedirectWithOpen
