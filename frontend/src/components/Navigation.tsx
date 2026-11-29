import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
export default function Navigation() {
  const { user } = useAuth()
  return <header className="nav"><a className="brand" href="#home">KNOWORA</a>
    <nav><a href="#home">Home</a><a href="#about">About</a><a href="#how">How It Works</a></nav>
    <div className="nav-auth">{user ? <Link className="btn primary sm" to="/chat">Open chat</Link>
      : <><Link to="/login">Login</Link><Link className="btn primary sm" to="/signup">Get Started</Link></>}</div></header>
}
