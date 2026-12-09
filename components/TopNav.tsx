"use client";

import { signOut, useSession } from "next-auth/react";
import { useTheme } from "next-themes";
import Link from "next/link";
import { useState, useEffect, useSyncExternalStore, type MouseEvent } from "react";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { DoctorBankLogo } from "./GeminiBankLogo";

interface NavItem {
  name: string;
  href: string;
}

interface TopNavProps {
  view?: "home" | "dashboard";
}

const homeNavItems: NavItem[] = [
  { name: "Home", href: "/" },
  { name: "ADK Agents", href: "/#agents" },
  { name: "Gemini Stack", href: "/#stack" },
  { name: "About Us", href: "/#about" },
  { name: "AI Studio", href: "/chat" },
];

const workspaceNavItems: NavItem[] = [
  { name: "Home", href: "/" },
  { name: "AI Studio", href: "/chat" },
  { name: "Dashboard", href: "/dashboard" },
  { name: "Settings", href: "/settings" },
];

const emptySubscribe = () => () => {};

const scrollToTarget = (target: HTMLElement | null) => {
  const lenis = typeof window !== "undefined" ? window.__lenis : undefined;
  if (!target) {
    if (lenis) lenis.scrollTo(0, { duration: 1.1 });
    else window.scrollTo({ top: 0, behavior: "smooth" });
    return;
  }
  if (lenis) lenis.scrollTo(target, { offset: -96, duration: 1.1 });
  else target.scrollIntoView({ behavior: "smooth", block: "start" });
};

export default function TopNav({ view = "home" }: TopNavProps) {
  const { data: session } = useSession();
  const { resolvedTheme, setTheme } = useTheme();
  const pathname = usePathname();
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const [adminCheck, setAdminCheck] = useState<{ email: string; isAdmin: boolean } | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [hashTab, setHashTab] = useState<string | null>(null);

  useEffect(() => {
    const email = session?.user?.email;
    if (!email) return;
    let cancelled = false;
    fetch("/api/admin/me", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled) setAdminCheck({ email, isAdmin: !!data?.isAdmin });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [session?.user?.email]);

  const isAdmin = !!session?.user?.email && adminCheck?.email === session.user.email && adminCheck.isAdmin;

  const baseItems =
    view === "dashboard"
      ? workspaceNavItems
      : session?.user
        ? [...homeNavItems, { name: "Dashboard", href: "/dashboard" }]
        : homeNavItems;

  const navItems: NavItem[] = isAdmin ? [...baseItems, { name: "Admin", href: "/admin" }] : baseItems;

  const routeTab =
    pathname === "/chat"
      ? "AI Studio"
      : pathname === "/dashboard"
        ? "Dashboard"
        : pathname === "/settings"
          ? "Settings"
          : pathname === "/admin"
            ? "Admin"
            : hashTab ?? "Home";

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    const mql = window.matchMedia("(min-width: 768px)");
    const onResize = () => mql.matches && setMenuOpen(false);
    window.addEventListener("keydown", onKey);
    mql.addEventListener("change", onResize);
    return () => {
      window.removeEventListener("keydown", onKey);
      mql.removeEventListener("change", onResize);
    };
  }, [menuOpen]);

  const handleNavClick = (e: MouseEvent<HTMLAnchorElement>, item: NavItem) => {
    setHashTab(item.name);
    setMenuOpen(false);
    if (pathname !== "/") return;

    if (item.href === "/") {
      e.preventDefault();
      scrollToTarget(null);
      window.history.replaceState(null, "", "/");
      return;
    }

    const id = item.href.split("#")[1];
    const el = id ? document.getElementById(id) : null;
    if (!el) return;
    e.preventDefault();
    scrollToTarget(el);
    window.history.replaceState(null, "", `/#${id}`);
  };

  const initial = session?.user?.name?.charAt(0).toUpperCase() || "U";
  const isDark = mounted && resolvedTheme === "dark";

  return (
    <div
      className="fixed top-3 md:top-5 inset-x-0 z-50 flex justify-center px-3 md:px-6 pointer-events-none"
      style={{ paddingTop: "env(safe-area-inset-top, 0px)" }}
    >
      <nav
        aria-label="Main Navigation"
        className="pointer-events-auto relative w-full max-w-[1160px] rounded-full bg-surface-container/85 dark:bg-surface-container/80 backdrop-blur-xl border border-outline shadow-lg shadow-black/5 px-3 sm:px-4 py-2 flex items-center justify-between gap-2"
      >
        <Link href="/" className="flex items-center gap-2.5 pl-1 pr-2 shrink-0 group">
          <DoctorBankLogo size={34} />
          <div className="flex items-center gap-2">
            <span className="font-bold text-sm sm:text-base tracking-tight text-foreground">
              Doctor Bank <span className="gemini-gradient-text font-extrabold">AI</span>
            </span>
            <span className="hidden lg:inline-flex items-center rounded-full bg-surface-high border border-outline px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-brand-primary">
              Gemini
            </span>
          </div>
        </Link>

        <div className="hidden md:flex items-center gap-1">
          {navItems.map((item) => {
            const active = routeTab === item.name;
            return (
              <Link
                key={item.name}
                href={item.href}
                onClick={(e) => handleNavClick(e, item)}
                className={`relative px-4 py-2 rounded-full text-sm font-semibold transition-colors ${
                  active ? "text-foreground" : "text-brand-muted hover:text-foreground"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="m3NavIndicator"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-surface-high border border-outline -z-10"
                  />
                )}
                {item.name}
              </Link>
            );
          })}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {mounted && (
            <button
              type="button"
              onClick={() => setTheme(isDark ? "light" : "dark")}
              aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
              title={isDark ? "Light mode" : "Dark mode"}
              className="w-9 h-9 rounded-full border border-outline bg-surface-high hover:bg-surface-variant flex items-center justify-center text-foreground touch-target"
            >
              {isDark ? (
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
                </svg>
              ) : (
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                </svg>
              )}
            </button>
          )}

          {session?.user ? (
            <>
              <Link
                href="/settings"
                className="hidden sm:inline-flex items-center rounded-full border border-outline bg-surface-high hover:bg-surface-variant px-3.5 py-1.5 text-xs font-semibold text-foreground"
              >
                Settings
              </Link>
              <button
                type="button"
                onClick={() => signOut({ callbackUrl: "/" })}
                className="hidden md:inline-flex items-center rounded-full px-3 py-1.5 text-xs font-semibold text-brand-muted hover:text-foreground"
              >
                Sign out
              </button>
              <Link
                href="/dashboard"
                title={session.user.name || "Dashboard"}
                className="w-9 h-9 rounded-full overflow-hidden border border-outline gemini-gradient-bg flex items-center justify-center text-white font-bold text-sm shadow-sm touch-target"
              >
                {session.user.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={session.user.image}
                    alt={session.user.name || "User"}
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  initial
                )}
              </Link>
            </>
          ) : (
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 rounded-full gemini-gradient-bg text-white px-4 py-2 text-xs sm:text-sm font-semibold shadow-sm hover:opacity-95 touch-target"
            >
              Sign in
            </Link>
          )}

          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            className="md:hidden w-9 h-9 rounded-full border border-outline bg-surface-high flex items-center justify-center text-foreground touch-target"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              {menuOpen ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
            </svg>
          </button>
        </div>

        <AnimatePresence>
          {menuOpen && (
            <motion.div
              initial={{ opacity: 0, y: -8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.98 }}
              transition={{ duration: 0.18 }}
              className="md:hidden absolute left-0 right-0 top-full mt-2 rounded-3xl bg-surface-container/95 backdrop-blur-xl border border-outline shadow-2xl p-3 flex flex-col gap-1"
            >
              {navItems.map((item) => {
                const active = routeTab === item.name;
                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    onClick={(e) => handleNavClick(e, item)}
                    className={`px-4 py-3 rounded-2xl text-sm font-semibold touch-target ${
                      active
                        ? "bg-surface-high text-brand-primary border border-outline"
                        : "text-foreground hover:bg-surface-high/60"
                    }`}
                  >
                    {item.name}
                  </Link>
                );
              })}
              {session?.user && (
                <div className="mt-1 pt-2 border-t border-outline flex items-center justify-between px-2">
                  <Link
                    href="/settings"
                    onClick={() => setMenuOpen(false)}
                    className="text-sm font-semibold text-foreground px-3 py-2"
                  >
                    Settings
                  </Link>
                  <button
                    type="button"
                    onClick={() => signOut({ callbackUrl: "/" })}
                    className="text-sm font-semibold text-red-500 px-3 py-2"
                  >
                    Sign out
                  </button>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </nav>
    </div>
  );
}
