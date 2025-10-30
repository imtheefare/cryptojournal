'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useWallet } from '../../hooks/useWallet';
import { Button } from '../ui/Button';
import { WalletIcon, Bars3Icon, XMarkIcon, LockClosedIcon } from '@heroicons/react/24/outline';

export function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { isConnected, account, connect, disconnect, availableProviders } = useWallet();

  const formatAddress = (address: string) => {
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  const handleConnect = async () => {
    if (availableProviders.length > 0) {
      await connect(availableProviders[0].info.uuid);
    } else {
      window.open('https://metamask.io/', '_blank');
    }
  };

  return (
    <nav className="sticky top-0 z-50 glass border-b border-glass-border backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 group">
            <div className="h-8 w-8 bg-gradient-to-br from-primary to-secondary rounded-lg flex items-center justify-center">
              <LockClosedIcon className="h-5 w-5 text-white" />
            </div>
            <span className="text-xl font-bold text-text-primary group-hover:text-primary transition-colors">
              CryptoJournal
            </span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-4">
            <Link 
              href="/dashboard" 
              className="text-text-secondary hover:text-text-primary transition-colors px-3 py-2 rounded-md text-sm font-medium"
            >
              Dashboard
            </Link>
            <Link 
              href="/write" 
              className="text-text-secondary hover:text-text-primary transition-colors px-3 py-2 rounded-md text-sm font-medium"
            >
              Write
            </Link>
            
            {/* Wallet Connection */}
            {isConnected && account ? (
              <div className="flex items-center gap-3">
                <Button
                  variant="secondary"
                  size="sm"
                  leftIcon={<WalletIcon className="h-4 w-4" />}
                >
                  {formatAddress(account)}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={disconnect}
                >
                  Disconnect
                </Button>
              </div>
            ) : (
              <Button
                size="sm"
                onClick={handleConnect}
                leftIcon={<WalletIcon className="h-4 w-4" />}
              >
                Connect Wallet
              </Button>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            className="md:hidden p-2 rounded-md text-text-secondary hover:text-text-primary hover:bg-surface-elevated transition-colors"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            {mobileMenuOpen ? (
              <XMarkIcon className="h-6 w-6" />
            ) : (
              <Bars3Icon className="h-6 w-6" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-glass-border">
          <div className="px-4 py-4 space-y-3">
            <Link 
              href="/dashboard" 
              className="block text-text-secondary hover:text-text-primary transition-colors py-2"
              onClick={() => setMobileMenuOpen(false)}
            >
              Dashboard
            </Link>
            <Link 
              href="/write" 
              className="block text-text-secondary hover:text-text-primary transition-colors py-2"
              onClick={() => setMobileMenuOpen(false)}
            >
              Write
            </Link>
            <div className="pt-3 border-t border-glass-border">
              {isConnected && account ? (
                <div className="space-y-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    className="w-full"
                    leftIcon={<WalletIcon className="h-4 w-4" />}
                  >
                    {formatAddress(account)}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-full"
                    onClick={() => {
                      disconnect();
                      setMobileMenuOpen(false);
                    }}
                  >
                    Disconnect
                  </Button>
                </div>
              ) : (
                <Button
                  size="sm"
                  className="w-full"
                  onClick={() => {
                    handleConnect();
                    setMobileMenuOpen(false);
                  }}
                  leftIcon={<WalletIcon className="h-4 w-4" />}
                >
                  Connect Wallet
                </Button>
              )}
            </div>
          </div>
        </div>
      )}
    </nav>
  );
}
