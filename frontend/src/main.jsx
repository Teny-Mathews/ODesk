import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import './index.css'

// Prevent browser from restoring the previous scroll position
window.history.scrollRestoration = 'manual'

// Remove the hash on page refresh so the page starts at the top
if (window.location.hash) {
    window.history.replaceState(
        null,
        '',
        window.location.pathname + window.location.search
    )
}

ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
        <BrowserRouter>
            <App />
        </BrowserRouter>
    </React.StrictMode>
)