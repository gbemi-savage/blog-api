import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import styles from "./Navbar.module.css";

export default function Navbar() {
  const { user, logout } = useAuth();

  return (
    <header className={styles.header}>
      <nav className={styles.nav}>
        <Link to="/" className={styles.logo}>
          Ink<span>well.</span>
        </Link>

        <div className={styles.links}>
          <Link to="/">Explore</Link>

          {user ? (
            <>
              <Link to="/dashboard">Dashboard</Link>
              <Link to="/editor/new" className={styles.signup}>
                Write
              </Link>
              <button onClick={logout} className={styles.logout}>
                Log out
              </button>
            </>
          ) : (
            <>
              <Link to="/login">Log in</Link>
              <Link to="/register" className={styles.signup}>
                Get started
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
