import { Link } from 'react-router-dom'
import './Register.css'

function Register() {
    return (
        <div className="register-page">
            <div className="register-container">

                <div className="register-header">
                    <h1>Create an Account</h1>
                    <p>Join ODesk and find your perfect workspace.</p>
                </div>

                <form className="register-form">

                    <div className="register-row">
                        <div className="register-field">
                            <label>First Name</label>
                            <input type="text" placeholder="Enter first name" />
                        </div>

                        <div className="register-field">
                            <label>Last Name</label>
                            <input type="text" placeholder="Enter last name" />
                        </div>
                    </div>

                    {/* <div className="register-field">
                        <label>Username</label>
                        <input type="text" placeholder="Choose a username" />
                    </div> */}

                    <div className="register-field">
                        <label>Email Address</label>
                        <input type="email" placeholder="Enter your email" />
                    </div>

                    <div className="register-row">
                        <div className="register-field">
                            <label>Date of Birth</label>
                            <input type="date" />
                        </div>

                        <div className="register-field">
                            <label>Phone Number</label>
                            <input type="tel" placeholder="Enter phone number" />
                        </div>
                    </div>

                    <div className="register-field">
                        <label>Account Type</label>
                        <select defaultValue="">
                            <option value="" disabled>Select account type</option>
                            <option value="tenant">Tenant</option>
                            <option value="owner">Owner</option>
                        </select>
                    </div>

                    <div className="register-row">
                        <div className="register-field">
                            <label>Password</label>
                            <input type="password" placeholder="Create password" />
                        </div>

                        <div className="register-field">
                            <label>Confirm Password</label>
                            <input type="password" placeholder="Confirm password" />
                        </div>
                    </div>

                    <button type="submit" className="register-btn">
                        Create Account
                    </button>

                </form>

                <div className="register-login">
                    <p>
                        Already have an account? <Link to="/login">Login</Link>
                    </p>
                </div>

            </div>
        </div>
    )
}

export default Register
