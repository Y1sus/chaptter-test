import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <nav className="bg-white border-b shadow-sm">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
        <Link to="/" className="text-lg font-semibold tracking-tight">
          Chaptter
        </Link>
        <div className="flex items-center gap-4 text-sm">
          {user ? (
            <>
              <Link to="/dashboard" className="hover:underline">
                Dashboard
              </Link>
              <span className="text-gray-600 hidden sm:inline">{user.email}</span>
              <span
                className={`rounded px-2 py-0.5 text-xs font-medium ${
                  user.is_premium
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-gray-100 text-gray-600"
                }`}
              >
                {user.is_premium ? "Premium" : "Free"}
              </span>
              <button onClick={handleLogout} className="text-red-600 hover:underline">
                Salir
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="hover:underline">
                Iniciar sesión
              </Link>
              <Link
                to="/register"
                className="rounded bg-black px-3 py-1.5 text-white hover:bg-gray-800"
              >
                Registrarse
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
