
import {
  NavLink,
  Outlet,
  useNavigate,
} from "react-router-dom";

import {
  BarChart3,
  ClipboardList,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Settings,
  ShoppingBag,
  Store,
  Users,
} from "lucide-react";

import { supabase } from "../../lib/supabase";

const links = [
  ["Dashboard", "/dashboard", LayoutDashboard],
  ["Products", "/products", ShoppingBag],
  ["Categories", "/categories", FolderTree],
  ["Orders", "/orders", ClipboardList],
  ["Customers", "/customers", Users],
  ["Analytics", "/analytics", BarChart3],
] as const;

export default function AdminLayout() {
  const navigate = useNavigate();

  async function handleSignOut() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      window.alert(`Could not sign out: ${error.message}`);
      return;
    }

    navigate("/login", { replace: true });
  }

  return (
    <div className="shell">
      <aside>
        <div className="brand">
          <b>F</b>
          <div>
            <strong>Farwaz Stores</strong>
            <small>Admin Portal</small>
          </div>
        </div>

        <nav>
          {links.map(([label, path, Icon]) => (
            <NavLink key={path} to={path}>
              <Icon size={18} />
              {label}
            </NavLink>
          ))}

          <NavLink to="/settings">
            <Settings size={18} />
            Settings
          </NavLink>
        </nav>

        <div className="side-bottom">
          <button onClick={() => window.open("/", "_blank")}>
            <Store size={17} />
            View Store
          </button>

          <button onClick={() => void handleSignOut()}>
            <LogOut size={17} />
            Sign out
          </button>
        </div>
      </aside>

      <section className="main">
        <header>
          <div>
            <b>Admin Portal</b>
            <small>Manage your Farwaz Stores business</small>
          </div>

          <button
            className="profile"
            onClick={() => navigate("/profile")}
          >
            <span>F</span>
            Farwaz Admin
          </button>
        </header>

        <main>
          <Outlet />
        </main>
      </section>
    </div>
  );
}
