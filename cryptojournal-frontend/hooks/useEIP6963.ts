import { useState, useEffect, useCallback } from 'react';
import { EIP6963ProviderDetail, EIP6963AnnounceProviderEvent } from '../types/wallet';

/**
 * Hook for EIP-6963 wallet discovery
 * Automatically detects and manages available wallet providers
 */
export function useEIP6963() {
  const [providers, setProviders] = useState<EIP6963ProviderDetail[]>([]);
  const [isDiscovering, setIsDiscovering] = useState(true);

  /**
   * Handle new provider announcement
   */
  const handleProviderAnnouncement = useCallback((event: EIP6963AnnounceProviderEvent) => {
    console.log('[EIP6963] Provider announced:', event.detail.info.name);
    
    setProviders(prev => {
      // Check if provider already exists
      const existingIndex = prev.findIndex(p => p.info.uuid === event.detail.info.uuid);
      
      if (existingIndex >= 0) {
        // Update existing provider
        const updated = [...prev];
        updated[existingIndex] = event.detail;
        return updated;
      } else {
        // Add new provider
        return [...prev, event.detail];
      }
    });
  }, []);

  /**
   * Request provider announcements
   */
  const requestProviders = useCallback(() => {
    console.log('[EIP6963] Requesting provider announcements...');
    
    // Clear existing providers
    setProviders([]);
    setIsDiscovering(true);
    
    // Request announcements
    window.dispatchEvent(new Event('eip6963:requestProvider'));
    
    // Stop discovering after a reasonable timeout
    setTimeout(() => {
      setIsDiscovering(false);
    }, 1000);
  }, []);

  /**
   * Get provider by UUID
   */
  const getProvider = useCallback((uuid: string): EIP6963ProviderDetail | null => {
    return providers.find(p => p.info.uuid === uuid) || null;
  }, [providers]);

  /**
   * Get provider by RDNS
   */
  const getProviderByRdns = useCallback((rdns: string): EIP6963ProviderDetail | null => {
    return providers.find(p => p.info.rdns === rdns) || null;
  }, [providers]);

  useEffect(() => {
    // Only run in browser
    if (typeof window === 'undefined') {
      return;
    }

    console.log('[EIP6963] Setting up wallet discovery...');

    // Add event listener for provider announcements
    const handleAnnouncement = (event: Event) => {
      handleProviderAnnouncement(event as EIP6963AnnounceProviderEvent);
    };

    window.addEventListener('eip6963:announceProvider', handleAnnouncement);

    // Initial provider request
    requestProviders();

    return () => {
      window.removeEventListener('eip6963:announceProvider', handleAnnouncement);
    };
  }, [handleProviderAnnouncement, requestProviders]);

  return {
    providers,
    isDiscovering,
    requestProviders,
    getProvider,
    getProviderByRdns,
  };
}
