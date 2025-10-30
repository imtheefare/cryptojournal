import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { WalletConnector } from '../wallet/WalletConnector';
import { Button } from '../ui/Button';
import { useTheme } from '../../app/providers';
import {
  HomeIcon,
  DocumentTextIcon,
  PencilSquareIcon,
  ShareIcon,
  InboxIcon,
  Cog6ToothIcon,
  MoonIcon,
  SunIcon,
  LockClosedIcon,
} from '@heroicons/react/24/outline';

const navigationItems = [
  {
    name: 'Dashboard',
    href: '/dashboard',
    icon: HomeIcon,
    description: 'Overview and stats',
  },
  {
    name: 'My Articles',
    href: '/articles',
    icon: DocumentTextIcon,
    description: 'Your encrypted articles',
  },
  {
    name: 'Write New',
    href: '/write',
    icon: PencilSquareIcon,
    description: 'Create new article',
  },
  {
    name: 'Shared with Me',
    href: '/shared',
    icon: ShareIcon,
    description: 'Articles others shared',
  },
  {
    name: 'Access Requests',
    href: '/requests',
    icon: InboxIcon,
    description: 'Pending access requests',
  },
];

const bottomItems = [
  {
    name: 'Settings',
    href: '/settings',
    icon: Cog6ToothIcon,
    description: 'App settings',
  },
];

export function Sidebar() {
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="w-64 h-screen bg-surface border-r border-glass-border flex flex-col shadow-lg">
      {/* Logo/Brand */}
      <div className="p-6 border-b border-glass-border">
        <Link href="/" className="flex items-center gap-3 group">
          <div className="h-10 w-10 bg-purple-600 rounded-lg flex items-center justify-center">
            <LockClosedIcon className="h-6 w-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-text-primary group-hover:text-primary transition-colors">
              CryptoJournal
            </h1>
            <p className="text-xs text-text-secondary">Encrypted Writing</p>
          </div>
        </Link>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-6 space-y-1 overflow-y-auto">
        {navigationItems.map((item) => {
          const isActive = pathname === item.href;
          const Icon = item.icon;

          return (
            <Link
              key={item.name}
              href={item.href}
              className={`group flex items-center gap-3 px-3 py-3 text-sm font-medium rounded-lg transition-all duration-200 ${
                isActive
                  ? 'bg-purple-600 shadow-md font-semibold'
                  : 'text-text-secondary hover:text-text-primary hover:bg-surface-elevated'
              }`}
            >
              <Icon className={`h-5 w-5 flex-shrink-0 ${isActive ? 'text-white' : ''}`} />
              <div className="flex-1 min-w-0">
                <div className={isActive ? 'text-white' : ''}>{item.name}</div>
                <div 
                  className={`text-xs mt-0.5 ${
                    isActive ? 'text-white opacity-90' : 'text-text-tertiary'
                  }`}
                >
                  {item.description}
                </div>
              </div>
            </Link>
          );
        })}
      </nav>

      {/* Bottom Section */}
      <div className="p-3 space-y-3 border-t border-glass-border">
        {/* Theme Toggle */}
        <Button
          variant="ghost"
          size="sm"
          onClick={toggleTheme}
          className="w-full justify-start"
          leftIcon={
            theme === 'light' ? 
              <MoonIcon className="h-4 w-4" /> : 
              <SunIcon className="h-4 w-4" />
          }
        >
          {theme === 'light' ? 'Dark Mode' : 'Light Mode'}
        </Button>

        {/* Bottom Navigation */}
        {bottomItems.map((item) => {
          const isActive = pathname === item.href;
          const Icon = item.icon;

          return (
            <Link
              key={item.name}
              href={item.href}
              className={`group flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition-all duration-200 ${
                isActive
                  ? 'bg-purple-600 text-white font-semibold'
                  : 'text-text-secondary hover:text-text-primary hover:bg-surface-elevated'
              }`}
            >
              <Icon className="h-4 w-4 flex-shrink-0" />
              <span>{item.name}</span>
            </Link>
          );
        })}

        {/* Wallet Connection */}
        <div className="pt-3 border-t border-glass-border">
          <WalletConnector />
        </div>
      </div>
    </div>
  );
}

export function MobileSidebar({ 
  isOpen, 
  onClose 
}: { 
  isOpen: boolean; 
  onClose: () => void; 
}) {
  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 md:hidden"
        onClick={onClose}
      />
      
      {/* Sidebar */}
      <div className="fixed inset-y-0 left-0 z-50 w-64 md:hidden">
        <Sidebar />
      </div>
    </>
  );
}
