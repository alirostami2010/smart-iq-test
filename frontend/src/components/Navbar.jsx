import { NavLink } from 'react-router-dom';

export default function Navbar() {
  return (
    <nav className="navbar">
      <NavLink to="/" className="nav-brand">
        🧠 تیزهوشان
      </NavLink>

      <div className="nav-links">
        <NavLink to="/" end>
          خانه
        </NavLink>
        <NavLink to="/test">
          آزمون
        </NavLink>
        <NavLink to="/chat">
          چت با AI
        </NavLink>
        <NavLink to="/rank">
          رتبه‌بندی
        </NavLink>
      </div>

      <button className="btn-nav-login" type="button">
        ورود
      </button>
    </nav>
  );
}
