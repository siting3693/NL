"use client";

import { ArrowRight, Menu, X } from "lucide-react";
import { useRef, useState } from "react";
import Link from "next/link";
import { signOut } from "firebase/auth";
import { useRouter } from "next/navigation";
import { getFirebaseClient } from "@/lib/firebase/client";
import { useAuth } from "@/lib/auth/use-auth";

const navigation = [
  { href: "#home", label: "Home" },
  { href: "#features", label: "Features" },
  { href: "#how-it-works", label: "How it works" },
  { href: "#why-nl-bizflow", label: "Why NL BizFlow" },
];

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const router = useRouter();
  const { loading, authenticated, user, logout } = useAuth();

  function closeMenu() {
    setMenuOpen(false);
  }

  async function handleLogout() {
    closeMenu();
    const loggedOut = await logout();
    if (loggedOut) {
      await signOut(getFirebaseClient().auth);
      router.replace("/");
      router.refresh();
    }
  }

  return (
    <header
      className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur-sm"
      onKeyDown={(event) => {
        if (event.key === "Escape" && menuOpen) {
          closeMenu();
          menuButtonRef.current?.focus();
        }
      }}
    >
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex min-h-16 items-center justify-between gap-5">
          <a
            href="#home"
            className="inline-flex min-w-0 items-center gap-2.5 rounded-lg"
            aria-label="NL BizFlow home"
            onClick={closeMenu}
          >
            <span
              aria-hidden="true"
              className="grid size-9 shrink-0 grid-cols-2 gap-1 rounded-xl bg-dark p-2"
            >
              <span className="rounded-sm bg-primary" />
              <span className="rounded-sm bg-surface" />
              <span className="rounded-sm bg-surface" />
              <span className="rounded-sm bg-primary" />
            </span>
            <span className="font-heading text-base font-bold tracking-tight text-dark sm:text-lg">
              NL BizFlow
            </span>
          </a>

          <nav aria-label="Main navigation" className="hidden items-center gap-6 md:flex">
            {navigation.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="rounded-md text-sm font-medium text-muted-foreground transition-colors hover:text-dark"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="hidden items-center gap-2 md:flex">
            {loading ? null : authenticated ? (
              <>
                <Link
                  href="/account"
                  className="inline-flex min-h-9 items-center rounded-xl px-3 text-sm font-semibold text-foreground hover:bg-light-grey"
                >
                  {user?.displayName?.split(" ")[0] ?? "Account"}
                </Link>
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  className="inline-flex min-h-9 items-center rounded-xl border border-border px-3 text-sm font-semibold text-foreground hover:bg-light-grey"
                >
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/sign-in"
                  className="inline-flex min-h-9 items-center rounded-xl px-3 text-sm font-semibold text-foreground hover:bg-light-grey"
                >
                  Sign in
                </Link>
                <Link
                  href="/sign-in"
                  className="inline-flex min-h-9 items-center gap-2 rounded-xl border border-primary bg-primary px-3 text-sm font-semibold text-primary-foreground"
                >
                  Get started
                  <ArrowRight aria-hidden="true" className="size-4" />
                </Link>
              </>
            )}
          </div>

          <button
            ref={menuButtonRef}
            type="button"
            className="inline-flex size-11 items-center justify-center rounded-xl border border-border bg-surface text-dark transition-colors hover:bg-light-grey focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring md:hidden"
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? (
              <X aria-hidden="true" className="size-5" />
            ) : (
              <Menu aria-hidden="true" className="size-5" />
            )}
          </button>
        </div>

        <nav
          id="mobile-navigation"
          aria-label="Mobile navigation"
          hidden={!menuOpen}
          className="space-y-3 border-t border-border py-4 md:hidden"
        >
          <div className="flex flex-col">
            {navigation.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="rounded-lg px-3 py-3 text-sm font-medium text-foreground hover:bg-light-grey"
                onClick={closeMenu}
              >
                {item.label}
              </a>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2 border-t border-border pt-3">
            {loading ? null : authenticated ? (
              <>
                <Link
                  href="/account"
                  onClick={closeMenu}
                  className="inline-flex min-h-11 items-center justify-center rounded-xl border border-border text-sm font-semibold"
                >
                  Account
                </Link>
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  className="inline-flex min-h-11 items-center justify-center rounded-xl border border-border text-sm font-semibold"
                >
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/sign-in"
                  onClick={closeMenu}
                  className="inline-flex min-h-11 items-center justify-center rounded-xl border border-border text-sm font-semibold"
                >
                  Sign in
                </Link>
                <Link
                  href="/sign-in"
                  onClick={closeMenu}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-primary bg-primary text-sm font-semibold text-primary-foreground"
                >
                  Get started
                  <ArrowRight aria-hidden="true" className="size-4" />
                </Link>
              </>
            )}
          </div>
        </nav>
      </div>
    </header>
  );
}
