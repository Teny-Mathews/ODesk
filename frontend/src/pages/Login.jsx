
import { Link } from 'react-router-dom'
import './Login.css'

function Login() {
    return (
        <div className="login-page">
            <div className="login-container">

                <div className="login-header">
                    <h1>Welcome Back</h1>
                    <p>Login to continue to ODesk.</p>
                </div>

                <form className="login-form">

                    <div className="login-field">
                        <label>Email or Username</label>
                        <input
                            type="text"
                            placeholder="Enter email or username"
                        />
                    </div>

                    <div className="login-field">
                        <label>Password</label>
                        <input
                            type="password"
                            placeholder="Enter your password"
                        />
                    </div>

                    <div className="login-options">
                        <Link to="/forgot-password">Forgot Password?</Link>
                    </div>

                    <button type="submit" className="login-btn">
                        Login
                    </button>

                </form>

                <div className="login-register">
                    <p>
                        Don't have an account? <Link to="/register">Register</Link>
                    </p>
                </div>

            </div>
        </div>
    )
}

export default Login
