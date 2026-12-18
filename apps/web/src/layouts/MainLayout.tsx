import { Outlet, NavLink, useLocation } from 'react-router-dom';
import { Menu, X, Crown, Users, LayoutTemplate, Settings, Globe, Film, Share2 } from 'lucide-react';
import { useState } from 'react';
import clsx from 'clsx';

export function MainLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  const navItems = [
    { path: '/', label: 'Dashboard', icon: Crown },
    { path: '/studio', label: 'Website Studio', icon: Globe },
    { path: '/guests', label: 'Guest Management', icon: Users },
    { path: '/published', label: 'Published Sites', icon: Share2 },
    { path: '/render', label: 'Video Renderer', icon: Film },
    { path: '/templates', label: 'Templates', icon: LayoutTemplate },
    { path: '/settings', label: 'Settings', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-ivory-50">
      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={clsx(
          'fixed top-0 left-0 z-50 h-full w-64 bg-white border-r border-champagne-200 transform transition-transform duration-300 ease-in-out lg:translate-x-0',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        )}
        aria-label="Main navigation"
      >
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="flex items-center justify-between h-16 px-6 border-b border-champagne-200">
            <NavLink to="/" className="flex items-center gap-3" aria-label="RoyalVows Studio Home">
              <div className="w-10 h-10 rounded-lg bg-burgundy-950 flex items-center justify-center">
                <Crown className="w-6 h-6 text-antique-gold-950" aria-hidden="true" />
              </div>
              <span className="font-heading text-xl font-semibold text-burgundy-950">RoyalVows</span>
            </NavLink>
            <button
              className="lg:hidden p-2 rounded-lg hover:bg-champagne-100 text-burgundy-700"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close sidebar"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-4 py-6 space-y-1 overflow-y-auto" aria-label="Main menu">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path || 
                (item.path !== '/' && location.pathname.startsWith(item.path));
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={clsx(
                    'flex items-center gap-3 px-4 py-3 rounded-lg text-dark-brown-700 font-body font-medium transition-colors duration-200',
                    isActive
                      ? 'bg-burgundy-50 text-burgundy-950 border-l-4 border-burgundy-950'
                      : 'hover:bg-champagne-50 hover:text-burgundy-950'
                  )}
                  aria-current={isActive ? 'page' : undefined}
                >
                  <Icon className="w-5 h-5 flex-shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>

          {/* Footer */}
          <div className="p-4 border-t border-champagne-200">
            <p className="text-xs text-champagne-500 font-body text-center">
              RoyalVows Studio v1.0.0
            </p>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main className="lg:ml-64 min-h-screen">
        {/* Top bar */}
        <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-sm border-b border-champagne-200">
          <div className="flex items-center justify-between h-16 px-6">
            <button
              className="lg:hidden p-2 rounded-lg hover:bg-champagne-100 text-burgundy-700"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
            >
              <Menu className="w-6 h-6" aria-hidden="true" />
            </button>

            <div className="flex-1 lg:flex-none" />

            <div className="flex items-center gap-4">
              <NavLink
                to="/projects/new"
                className="hidden sm:inline-flex btn-primary"
              >
                <span className="hidden sm:inline">Create Invitation</span>
                <span className="sm:hidden">New</span>
              </NavLink>
            </div>
          </div>
        </header>

        {/* Page content */}
        <div className="p-6 lg:p-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}