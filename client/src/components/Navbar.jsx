import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import styles from "./Navbar.module.css";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/");
  }

  return (
    <header className={styles.header}>
      <nav className={styles.nav}>
        <Link className={styles.brand} to="/">The Blog</Link>
        <div className={styles.links}>
          <NavLink to="/">Explore</NavLink>
          {user ? (
            <>
              <NavLink to="/dashboard">Dashboard</NavLink>
              <NavLink to="/editor/new">Write</NavLink>
              <button className={styles.logout} onClick={handleLogout}>Log out</button>
            </>
          ) : (
            <>
              <NavLink to="/login">Log in</NavLink>
              <Link className={styles.signup} to="/register">Get started</Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
