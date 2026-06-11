import { ReactNode, useState } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "../lib/auth";
import {
  LayoutDashboard, Users, BookOpen, ClipboardCheck, BarChart3,
  GraduationCap, LogOut, Menu, X, Users2, ChevronRight, KeyRound,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "../lib/utils";
import ChangePasswordModal from "./change-password";

const navItems = [
  { icon: LayoutDashboard, label: "Dashboard", href: "/dashboard" },
  { icon: Users, label: "Students", href: "/students" },
  { icon: BookOpen, label: "Subjects", href: "/subjects" },
  { icon: ClipboardCheck, label: "Attendance", href: "/attendance" },
  { icon: BarChart3, label: "Grades", href: "/grades" },
];

const adminItems = [
  { icon: Users2, label: "Faculty", href: "/faculty" },
];

export default function Layout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const [location] = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showChangePassword, setShowChangePassword] = useState(false);

  const handleLogout = async () => {
    await logout();
    toast.success("Logged out successfully");
  };

  const allNavItems = user?.role === "admin" ? [...navItems, ...adminItems] : navItems;

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="px-6 py-5 border-b border-sidebar-border">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-sidebar-primary rounded-lg flex items-center justify-center flex-shrink-0">
            <GraduationCap className="w-5 h-5 text-sidebar-primary-foreground" />
          </div>
          <div>
            <h1 className="text-sidebar-foreground font-bold text-base leading-tight">Student Hub</h1>
            <p className="text-sidebar-foreground/50 text-xs capitalize">{user?.role === "admin" ? "College Head" : user?.role}</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {allNavItems.map((item) => {
          const isActive = location === item.href || (item.href === "/dashboard" && location === "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setSidebarOpen(false)}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
                isActive
                  ? "bg-sidebar-primary text-sidebar-primary-foreground"
                  : "text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent"
              )}
            >
              <item.icon className="w-4 h-4 flex-shrink-0" />
              {item.label}
              {isActive && <ChevronRight className="w-3 h-3 ml-auto opacity-60" />}
            </Link>
          );
        })}
      </nav>

      <div className="px-3 py-4 border-t border-sidebar-border space-y-0.5">
        <div className="px-3 py-2">
          <p className="text-sidebar-foreground text-sm font-medium truncate">{user?.name}</p>
          <p className="text-sidebar-foreground/50 text-xs capitalize">{user?.role === "admin" ? "College Head" : "Teacher"}</p>
        </div>
        <button
          onClick={() => { setSidebarOpen(false); setShowChangePassword(true); }}
          className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent transition-colors w-full"
        >
          <KeyRound className="w-4 h-4" />
          Change Password
        </button>
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent transition-colors w-full"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <>
      <div className="min-h-screen bg-background flex">
        <aside className="hidden lg:flex w-60 bg-sidebar flex-col flex-shrink-0">
          <SidebarContent />
        </aside>

        {sidebarOpen && (
          <div className="lg:hidden fixed inset-0 z-50 flex">
            <div className="fixed inset-0 bg-black/60" onClick={() => setSidebarOpen(false)} />
            <aside className="relative z-50 w-60 bg-sidebar flex flex-col h-full shadow-xl">
              <div className="flex items-center justify-between px-4 py-3 lg:hidden">
                <button onClick={() => setSidebarOpen(false)} className="p-1.5 rounded-lg text-sidebar-foreground/70 hover:bg-sidebar-accent ml-auto">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <SidebarContent />
            </aside>
          </div>
        )}

        <div className="flex-1 flex flex-col min-w-0">
          <header className="lg:hidden bg-card border-b border-border px-4 py-3 flex items-center justify-between sticky top-0 z-30">
            <div className="flex items-center gap-2">
              <GraduationCap className="w-6 h-6 text-primary" />
              <span className="font-bold text-foreground">Student Hub</span>
            </div>
            <button onClick={() => setSidebarOpen(true)} className="p-2 rounded-lg hover:bg-muted transition-colors">
              <Menu className="w-5 h-5 text-foreground" />
            </button>
          </header>
          <main className="flex-1 overflow-auto p-4 sm:p-6">{children}</main>
        </div>
      </div>

      {showChangePassword && <ChangePasswordModal onClose={() => setShowChangePassword(false)} />}
    </>
  );
}
