import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Search, Bell, Menu, Plus, User, LogOut, Map, Heart, Calendar, Home, Settings, ChevronDown } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useNotifications } from "@/hooks/useApi";
import { useCurrency, currencyFlags, currencyNames, supportedCurrencies } from "@/utils/formatCurrency";

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [currencyMenuOpen, setCurrencyMenuOpen] = useState(false);
  const { currency, setCurrency, symbol, flag } = useCurrency();
  const { data: notifications = [] } = useNotifications();
  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const handleLogout = () => {
    logout();
    setUserMenuOpen(false);
    navigate("/");
  };

  return (
    <nav className="sticky top-0 z-50 border-b border-border/60 bg-background/85 backdrop-blur-xl supports-[backdrop-filter]:bg-background/70">
      <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-3 px-4 lg:h-18 lg:px-8">
        <Link to="/" className="flex shrink-0 items-center gap-3 rounded-2xl px-2 py-1 transition-colors hover:bg-accent/60">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-secondary text-sm font-black text-primary-foreground shadow-card">
            SV
          </div>
          <div className="leading-tight">
            <p
              className="text-xl text-foreground sm:text-2xl"
              style={{ fontFamily: '"Segoe Script", "Lucida Handwriting", cursive' }}
            >
              Splits<span className="text-primary">Villa</span>
            </p>
            <p className="hidden text-xs text-muted-foreground sm:block">Plan. Split. Go.</p>
          </div>
        </Link>

        <button
          onClick={() => navigate("/search?focus=1")}
          className="hidden shrink-0 items-center gap-3 rounded-full border border-border/70 bg-card/80 px-5 py-2 text-left shadow-card transition-all hover:border-primary/30 hover:shadow-card-hover md:flex md:w-[264px] lg:w-[304px] xl:w-[328px]"
          aria-label="Search properties"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-sm">
            <Search className="h-4 w-4" />
          </span>
          <span className="flex flex-col items-start leading-tight">
            <span className="whitespace-nowrap text-sm font-semibold text-foreground">Search properties</span>
            <span className="whitespace-nowrap text-xs text-muted-foreground">Find stays, dates, and guests</span>
          </span>
        </button>

        <div className="flex shrink-0 items-center gap-1 lg:gap-2">
          <Link
            to="/become-host"
            className="hidden shrink-0 whitespace-nowrap rounded-full px-5 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-accent/80 md:block"
          >
            Become a Host
          </Link>

          {/* Desktop navigation links */}
          {isAuthenticated && (
            <>
              <div className="group relative hidden lg:block">
                <button
                  type="button"
                  className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-accent/80 group-focus-within:bg-accent/80"
                  aria-label="Open dashboard options"
                >
                  Dashboard
                  <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform group-hover:rotate-180 group-focus-within:rotate-180" />
                </button>

                <div className="invisible absolute left-0 top-11 z-50 w-56 rounded-2xl border border-border/80 bg-card/95 p-2 opacity-0 shadow-2xl backdrop-blur-sm transition-all group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
                  <Link
                    to="/dashboard"
                    className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-accent"
                  >
                    <Home className="h-4 w-4" /> Traveller Dashboard
                  </Link>
                  <Link
                    to="/host"
                    className="mt-1 flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-accent"
                  >
                    <Plus className="h-4 w-4" /> Host Dashboard
                  </Link>
                </div>
              </div>
              <Link
                to="/dashboard/trips"
                className="hidden shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-accent/80 lg:block"
              >
                Trips
              </Link>
              <Link
                to="/wishlist"
                className="hidden shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-accent/80 lg:block"
              >
                Wishlist
              </Link>
              <Link
                to="/bookings"
                className="hidden shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-accent/80 lg:block"
              >
                Bookings
              </Link>
            </>
          )}

          {/* Currency Switcher */}
          <div className="relative">
            <button
              onClick={() => {
                setCurrencyMenuOpen(!currencyMenuOpen);
                setUserMenuOpen(false);
              }}
              className="flex items-center gap-1.5 rounded-full border border-border/80 bg-card/80 px-2.5 py-1.5 text-xs font-bold text-foreground transition-all hover:border-primary/40 hover:bg-accent shadow-xs"
              aria-label="Change currency"
            >
              <span className="text-sm">{flag}</span>
              <span className="hidden sm:inline">{currency}</span>
              <span className="text-muted-foreground font-normal">({symbol})</span>
            </button>

            {currencyMenuOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setCurrencyMenuOpen(false)} />
                <div className="absolute right-0 top-12 z-50 w-52 overflow-hidden rounded-2xl border border-border/80 bg-card/95 py-2 shadow-2xl backdrop-blur-md">
                  <div className="border-b border-border/60 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    Select Currency
                  </div>
                  <div className="max-h-64 overflow-y-auto">
                    {supportedCurrencies.map((c) => (
                      <button
                        key={c}
                        onClick={() => {
                          setCurrency(c);
                          setCurrencyMenuOpen(false);
                        }}
                        className={`flex w-full items-center justify-between px-3.5 py-2 text-left text-xs font-semibold transition-colors hover:bg-accent ${
                          currency === c ? "bg-primary/10 text-primary font-bold" : "text-foreground"
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <span className="text-base">{currencyFlags[c]}</span>
                          <span>{c}</span>
                          <span className="text-[11px] text-muted-foreground font-normal">({currencyNames[c]})</span>
                        </span>
                        <span className="text-muted-foreground">{currency === c ? "✓" : ""}</span>
                      </button>
                    ))}
                  </div>
                  <div className="border-t border-border/60 px-3 py-1.5 text-center text-[10px] text-muted-foreground">
                    * Indicative rates only
                  </div>
                </div>
              </>
            )}
          </div>

          {isAuthenticated && (
            <button
              onClick={() => navigate("/notifications")}
              className="relative rounded-full p-2.5 transition-colors hover:bg-accent"
              aria-label="Notifications"
            >
              <Bell className="h-5 w-5 text-foreground" />
              {unreadCount > 0 && (
                <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                  {unreadCount}
                </span>
              )}
            </button>
          )}

          {/* User menu */}
          <div className="relative">
            <button
              onClick={() => {
                setUserMenuOpen(!userMenuOpen);
                setCurrencyMenuOpen(false);
              }}
              className="flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 transition-all hover:border-primary/30 hover:shadow-card"
              aria-label="Open user menu"
            >
              <Menu className="h-4 w-4 text-foreground" />
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-muted">
                {user ? (
                  <span className="text-sm font-semibold text-foreground">{user.name[0]}</span>
                ) : (
                  <User className="h-4 w-4 text-muted-foreground" />
                )}
              </div>
            </button>

            {userMenuOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setUserMenuOpen(false)} />
                <div className="absolute right-0 top-14 z-50 max-h-96 w-56 overflow-y-auto rounded-2xl border border-border/70 bg-card py-2 shadow-2xl">
                  {isAuthenticated ? (
                    <>
                      <div className="sticky top-0 border-b border-border bg-card px-4 py-3">
                        <p className="font-semibold text-foreground">{user?.name}</p>
                        <p className="text-xs text-muted-foreground">{user?.email}</p>
                      </div>
                      <Link
                        to="/dashboard"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-3 px-4 py-2.5 text-sm text-foreground transition-colors hover:bg-accent"
                      >
                        <Home className="h-4 w-4" /> Dashboard
                      </Link>
                      <Link
                        to="/become-host"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-3 px-4 py-2.5 text-sm text-foreground transition-colors hover:bg-accent"
                      >
                        <Plus className="h-4 w-4" /> Become a Host
                      </Link>
                      <Link
                        to="/dashboard/trips"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-3 px-4 py-2.5 text-sm text-foreground transition-colors hover:bg-accent"
                      >
                        <Map className="h-4 w-4" /> My Trips
                      </Link>
                      <Link
                        to="/wishlist"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-3 px-4 py-2.5 text-sm text-foreground transition-colors hover:bg-accent"
                      >
                        <Heart className="h-4 w-4" /> Wishlist
                      </Link>
                      <Link
                        to="/bookings"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-3 px-4 py-2.5 text-sm text-foreground transition-colors hover:bg-accent"
                      >
                        <Calendar className="h-4 w-4" /> Bookings
                      </Link>
                      <Link
                        to="/notifications"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-3 px-4 py-2.5 text-sm text-foreground transition-colors hover:bg-accent"
                      >
                        <Bell className="h-4 w-4" /> Notifications
                      </Link>
                      <Link
                        to="/settings"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-3 px-4 py-2.5 text-sm text-foreground transition-colors hover:bg-accent"
                      >
                        <Settings className="h-4 w-4" /> Settings
                      </Link>
                      <button
                        onClick={handleLogout}
                        className="flex w-full items-center gap-3 px-4 py-2.5 text-sm text-foreground transition-colors hover:bg-accent"
                      >
                        <LogOut className="h-4 w-4" /> Log out
                      </button>
                    </>
                  ) : (
                    <>
                      <Link
                        to="/login"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-3 px-4 py-2.5 text-sm text-foreground transition-colors hover:bg-accent"
                      >
                        <User className="h-4 w-4" /> Log in
                      </Link>
                      <Link
                        to="/register"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-3 px-4 py-2.5 text-sm text-foreground transition-colors hover:bg-accent"
                      >
                        <Plus className="h-4 w-4" /> Sign up
                      </Link>
                    </>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
