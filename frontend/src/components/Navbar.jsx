import { Bell, CheckSquare, ChevronRight, Layers3, LayoutDashboard, Menu, Settings2, SlidersHorizontal, UserRound, X, FolderKanban } from "lucide-react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import api from "../api/axios";

const links = [
  { to: "/dashboard", label: "Overview", Icon: LayoutDashboard, section: "WORKSPACE" },
  { to: "/workspaces", label: "My Workspaces", Icon: Layers3, section: "WORKSPACE" },
  { to: "/my-projects", label: "My Projects", Icon: FolderKanban, section: "WORKSPACE" },
  { to: "/my-tasks", label: "My Tasks", Icon: CheckSquare, section: "WORKSPACE" },
  { to: "/notifications", label: "Inbox", Icon: Bell, section: "PERSONAL" },
  { to: "/settings/notifications", label: "Notifications", Icon: Settings2, section: "PERSONAL" },
  { to: "/settings/account", label: "Personal account", Icon: UserRound, section: "PERSONAL" },
  { to: "/settings/website", label: "Website settings", Icon: SlidersHorizontal, section: "PERSONAL" },
];

function pageTitle(pathname) {
  if (pathname === "/dashboard") return "Overview";
  if (pathname === "/my-tasks") return "My Tasks";
  if (pathname === "/my-projects") return "My Projects";
  if (pathname === "/workspaces") return "My Workspaces";
  if (pathname === "/notifications") return "Inbox";
  if (pathname === "/settings/notifications") return "Notification settings";
  if (pathname === "/settings/account") return "Personal account";
  if (pathname === "/settings/website") return "Website settings";
  if (pathname.includes("/activity")) return "Workspace activity";
  if (pathname.includes("/members")) return "Members";
  if (pathname.includes("/permissions")) return "Project permissions";
  if (pathname.includes("/tasks")) return "Task board";
  if (pathname.startsWith("/workspaces/") && pathname.split("/").filter(Boolean).length === 2) return "Workspace";
  return "TeamFlow";
}

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    let active = true;
    api.get("/notifications")
      .then((response) => {
        if (active) setUnreadCount((response.data.data.notifications || []).filter((item) => !item.isRead).length);
      })
      .catch(() => { if (active) setUnreadCount(0); });
    return () => { active = false; };
  }, [location.pathname]);

  const closeMenu = () => setMenuOpen(false);
  const handleLogout = async () => {
    try {
      await logout();
      navigate("/login", { replace: true });
    } finally {
      closeMenu();
    }
  };

  return (
    <>
      <header className="app-header">
        <div className="sidebar-brand-row">
          <NavLink to="/dashboard" className="brand" onClick={closeMenu}>
            <span className="brand-mark">T</span><span>TeamFlow</span>
          </NavLink>
          <button type="button" className="nav-menu-toggle" aria-label="Toggle navigation" aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)}>
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
        <nav className={`sidebar-nav ${menuOpen ? "sidebar-nav-open" : ""}`} aria-label="Main navigation">
          <p className="sidebar-section-label">WORKSPACE</p>
          {links.filter((link) => link.section === "WORKSPACE").map(({ to, label, Icon }) => (
            <NavLink key={to} to={to} className={({ isActive }) => `sidebar-link${isActive ? " sidebar-link-active" : ""}`} onClick={closeMenu}>
              <Icon size={18} strokeWidth={1.8} aria-hidden="true" /><span>{label}</span>
            </NavLink>
          ))}
          <p className="sidebar-section-label sidebar-section-spaced">PERSONAL</p>
          {links.filter((link) => link.section === "PERSONAL").map(({ to, label, Icon }) => (
            <NavLink key={to} to={to} className={({ isActive }) => `sidebar-link${isActive ? " sidebar-link-active" : ""}`} onClick={closeMenu}>
              <Icon size={18} strokeWidth={1.8} aria-hidden="true" /><span>{label}</span>
              {to === "/notifications" && unreadCount > 0 && <span className="sidebar-count">{unreadCount > 99 ? "99+" : unreadCount}</span>}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-user">
            <span className="sidebar-user-avatar">{user?.name?.charAt(0)?.toUpperCase() || "U"}</span>
            <span className="sidebar-user-copy"><strong>{user?.name || "Account"}</strong><small>{user?.email || ""}</small></span>
          </div>
          <button type="button" className="button-secondary sidebar-logout" onClick={handleLogout}>Log out</button>
        </div>
      </header>
      <div className="app-topbar">
        <div className="topbar-context"><span className="topbar-kicker">TEAMFLOW</span><ChevronRight size={14} className="topbar-chevron" /><strong>{pageTitle(location.pathname)}</strong></div>
        <div className="topbar-account"><span className="topbar-status"><span /> Workspace</span><span className="topbar-avatar">{user?.name?.charAt(0)?.toUpperCase() || "U"}</span></div>
      </div>
      {menuOpen && <button className="sidebar-backdrop" aria-label="Close navigation" onClick={closeMenu} />}
    </>
  );
}
