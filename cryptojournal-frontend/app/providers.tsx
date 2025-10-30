'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { useWallet } from '../hooks/useWallet';
import { useFHEVM } from '../hooks/useFHEVM';

// Theme context
interface ThemeContextType {
  theme: 'light' | 'dark';
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}

// App context combining wallet and FHEVM state
interface AppContextType {
  wallet: ReturnType<typeof useWallet>;
  fhevm: ReturnType<typeof useFHEVM>;
  isReady: boolean;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}

// Theme Provider
function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  useEffect(() => {
    // Check for saved theme preference or default to light mode
    const savedTheme = localStorage.getItem('cryptojournal-theme') as 'light' | 'dark';
    const systemPreference = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    
    const initialTheme = savedTheme || systemPreference;
    setTheme(initialTheme);
    
    // Apply theme to document
    if (initialTheme === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
  }, []);

  const toggleTheme = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    localStorage.setItem('cryptojournal-theme', newTheme);
    
    if (newTheme === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

// App State Provider
function AppStateProvider({ children }: { children: React.ReactNode }) {
  const wallet = useWallet();
  const fhevm = useFHEVM({ 
    autoConnect: true, 
    enableMock: true 
  });

  // Determine if the app is ready for full functionality
  const isReady = wallet.isConnected && fhevm.isReady;

  useEffect(() => {
    // Log connection status for debugging
    console.log('[App] Wallet connected:', wallet.isConnected);
    console.log('[App] FHEVM ready:', fhevm.isReady);
    console.log('[App] Chain ID:', fhevm.chainId);
    console.log('[App] Network mode:', fhevm.isMockMode ? 'mock' : 'relayer');
  }, [wallet.isConnected, fhevm.isReady, fhevm.chainId, fhevm.isMockMode]);

  return (
    <AppContext.Provider value={{ wallet, fhevm, isReady }}>
      {children}
    </AppContext.Provider>
  );
}

// Main Providers component
export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <AppStateProvider>
        {children}
      </AppStateProvider>
    </ThemeProvider>
  );
}
