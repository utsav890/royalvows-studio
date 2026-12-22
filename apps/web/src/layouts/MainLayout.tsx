import { Outlet, NavLink, useLocation } from 'react-router-dom';
import {
  Menu,
  X,
  Crown,
  Users,
  LayoutTemplate,
  Settings,
  Globe,
  Film,
  Share2,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import clsx from 'clsx';

export function MainLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [desktopCollapsed, setDesktopCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('rv_sidebar_collapsed') === '1';
    } catch {
      return false;
    }
  });
  const location = useLocation();

  useEffect(() => {
    if (!sidebarOpen) return;
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSidebarOpen(false);
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [sidebarOpen]);

  const toggleDesktopSidebar = () => {
    setDesktopCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('rv_sidebar_collapsed', next ? '1' : '0');
      } catch {
        // ignore
      }
      return next;
    });
  };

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
    <div className="min-h-screen bg-rv-canvas-grey">
      <a href="#main-content" className="skip-link">Skip to content</a>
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
          'fixed top-0 left-0 z-50 h-full bg-rv-soft-white border-r border-rv-border transform transition-all duration-300 ease-in-out lg:translate-x-0',
          desktopCollapsed ? 'w-64 lg:w-[76px]' : 'w-64',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        )}
        aria-label="Main navigation"
      >
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className={clsx('flex items-center h-16 border-b border-champagne-200', desktopCollapsed ? 'justify-between lg:justify-center px-4 lg:px-2' : 'justify-between px-5')}>
            <NavLink to="/" className="flex items-center gap-3 min-w-0" aria-label="RoyalVows Studio Home">
              <div className="w-10 h-10 rounded-lg bg-burgundy-950 flex items-center justify-center shrink-0">
                <Crown className="w-6 h-6 text-antique-gold-950" aria-hidden="true" />
              </div>
              <span className={clsx('font-heading text-xl font-semibold text-burgundy-950 truncate', desktopCollapsed && 'lg:hidden')}>
                RoyalVows
              </span>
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
          <nav className={clsx('flex-1 py-6 space-y-1 overflow-y-auto', desktopCollapsed ? 'px-4 lg:px-2.5' : 'px-4')} aria-label="Main menu">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path || 
                (item.path !== '/' && location.pathname.startsWith(item.path));
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  title={desktopCollapsed ? item.label : undefined}
                  className={clsx(
                    'flex items-center gap-3 py-3 rounded-lg text-dark-brown-700 font-body font-medium transition-colors duration-200',
                    desktopCollapsed ? 'px-4 lg:px-0 lg:justify-center' : 'px-4',
                    isActive
                      ? 'bg-burgundy-50 text-burgundy-950 border-l-4 border-burgundy-950'
                      : 'hover:bg-champagne-50 hover:text-burgundy-950'
                  )}
                  aria-current={isActive ? 'page' : undefined}
                >
                  <Icon className="w-5 h-5 flex-shrink-0" aria-hidden="true" />
                  <span className={clsx(desktopCollapsed && 'lg:hidden')}>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>

          {/* Footer */}
          <div className="p-3 border-t border-champagne-200 flex items-center justify-between gap-2">
            <p className={clsx('text-xs text-champagne-500 font-body truncate', desktopCollapsed && 'lg:hidden')}>
              RoyalVows Studio v1.0.0
            </p>
            <button
              type="button"
              onClick={toggleDesktopSidebar}
              className="hidden lg:inline-flex p-2 rounded-lg hover:bg-champagne-100 text-burgundy-800 mx-auto"
              title={desktopCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-label={desktopCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {desktopCollapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main
        id="main-content"
        tabIndex={-1}
        className={clsx('min-h-screen transition-all duration-300', desktopCollapsed ? 'lg:ml-[76px]' : 'lg:ml-64')}
      >
        {/* Top bar */}
        <header className="sticky top-0 z-30 bg-rv-soft-white border-b border-rv-border">
          <div className="flex items-center justify-between h-[60px] px-6">
            <div className="flex items-center gap-2">
              <button
                className="lg:hidden p-2 rounded-lg hover:bg-champagne-100 text-burgundy-700"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open menu"
              >
                <Menu className="w-6 h-6" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={toggleDesktopSidebar}
                className="hidden lg:inline-flex p-2 rounded-lg hover:bg-champagne-100 text-burgundy-800"
                title={desktopCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                aria-label={desktopCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              >
                {desktopCollapsed ? <PanelLeftOpen className="w-5 h-5" /> : <PanelLeftClose className="w-5 h-5" />}
              </button>
            </div>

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