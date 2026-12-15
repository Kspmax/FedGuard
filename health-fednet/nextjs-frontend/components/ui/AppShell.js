'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Menu, X, LogOut } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ScrollArea } from '@/components/ui/ScrollArea';
import { Button } from '@/components/ui/Button';
import ThemeToggle from '@/components/ThemeToggle';

/**
 * Creative Tim UI AppShell: w-64 bg-muted/30 border-r sidebar + ScrollArea nav + sticky header.
 * Black & White primary surface system with semantic status badges.
 */
export function AppShell({
  brandHref = '/',
  brandTitle = 'FedGuard',
  brandTag = 'ABDM',
  navSections = [],
  user,
  onLogout,
  pageTitle,
  topbarActions,
  children,
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const sidebarContent = (
    <div className="flex h-full flex-col bg-muted/30">
      <div className="flex h-16 shrink-0 items-center justify-between border-b px-5">
        <Link href={brandHref} className="flex items-center gap-2.5 text-foreground no-underline">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <svg className="h-4 w-4" viewBox="0 0 32 32" fill="none" aria-hidden="true">
              <path d="M16 6v20M6 16h20" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
              <circle cx="16" cy="16" r="4" fill="currentColor" fillOpacity=".25" />
            </svg>
          </div>
          <span className="text-sm font-semibold tracking-tight">
            {brandTitle}
            {brandTag && (
              <span className="ml-1.5 rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold text-muted-foreground">
                {brandTag}
              </span>
            )}
          </span>
        </Link>

        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="rounded-md p-1 text-muted-foreground hover:text-foreground lg:hidden cursor-pointer"
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <ScrollArea className="flex-1">
        <nav className="space-y-4 p-3" aria-label="Primary navigation">
          {navSections.map((section, sIdx) => (
            <div key={section.label} className="space-y-1">
              {sIdx > 0 && <div className="clinical-divider-subtle mb-3" aria-hidden="true" />}
              <div className="px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                {section.label}
              </div>
              {section.items.map((item) => {
                const classes = cn(
                  'flex w-full items-center justify-between gap-2.5 rounded-md px-3 py-2 text-xs font-medium transition-colors no-underline',
                  item.active
                    ? 'bg-background text-foreground shadow-xs border'
                    : 'text-muted-foreground hover:bg-background/70 hover:text-foreground border border-transparent'
                );

                const inner = (
                  <>
                    <span className="flex items-center gap-2.5 truncate">
                      {item.icon}
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.badge !== undefined && (
                      <span
                        className={cn(
                          'rounded-full px-2 py-0.5 text-[10px] font-semibold',
                          item.badgeClass || 'bg-secondary text-secondary-foreground'
                        )}
                      >
                        {item.badge}
                      </span>
                    )}
                  </>
                );

                return item.href.startsWith('#') ? (
                  <a
                    key={item.id || item.label}
                    href={item.href}
                    id={item.id}
                    onClick={() => setMobileOpen(false)}
                    className={classes}
                  >
                    {inner}
                  </a>
                ) : (
                  <Link
                    key={item.id || item.label}
                    href={item.href}
                    id={item.id}
                    aria-current={item.active ? 'page' : undefined}
                    onClick={() => setMobileOpen(false)}
                    className={classes}
                  >
                    {inner}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
      </ScrollArea>

      {user && (
        <div className="shrink-0 space-y-2.5 border-t p-3">
          <div className="flex items-center gap-2.5 rounded-lg border bg-background px-2.5 py-2">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
              {user.avatar || 'A'}
            </div>
            <div className="min-w-0">
              <div className="truncate text-xs font-semibold text-foreground">{user.name}</div>
              <div className="truncate text-[11px] text-muted-foreground">{user.role}</div>
            </div>
          </div>

          {onLogout && (
            <Button variant="danger" size="sm" className="w-full" onClick={onLogout}>
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </Button>
          )}
        </div>
      )}
    </div>
  );

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r lg:block sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileOpen(false)}
        >
          <aside className="h-full w-64 border-r bg-background" onClick={(e) => e.stopPropagation()}>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header
          className="sticky top-0 z-30 border-b bg-background/85 backdrop-blur-md"
          role="banner"
        >
          <div className="mx-auto flex min-h-16 max-w-7xl flex-wrap items-center justify-between gap-2.5 px-4 py-2 sm:px-6">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="rounded-md border bg-background p-1.5 text-foreground hover:bg-accent lg:hidden cursor-pointer"
                aria-label="Open navigation"
              >
                <Menu className="h-5 w-5" />
              </button>
              <h1 className="truncate text-sm font-semibold tracking-tight sm:text-base" id="page-title">
                {pageTitle}
              </h1>
            </div>

            <div className="flex items-center gap-2 flex-wrap justify-end">
              {topbarActions}
              <ThemeToggle />
            </div>
          </div>
          <div className="clinical-divider" aria-hidden="true" />
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 p-4 sm:p-6" id="main-content">
          {children}
        </main>
      </div>
    </div>
  );
}
