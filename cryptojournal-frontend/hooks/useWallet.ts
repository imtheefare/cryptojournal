import { useState, useEffect, useCallback, useRef } from 'react';
import { BrowserProvider, JsonRpcSigner } from 'ethers';
import { useEIP6963 } from './useEIP6963';
import { 
  WalletState, 
  WalletActions, 
  UseWalletReturn, 
  WalletPersistentData,
  NetworkConfig,
  DecryptionSignatureStorage
} from '../types/wallet';
import { SUPPORTED_NETWORKS, NETWORK_NAMES, RPC_URLS } from '../fhevm/constants';

// Storage keys
const WALLET_STORAGE_KEY = 'cryptojournal_wallet';
const DECRYPTION_SIGNATURES_KEY = 'fhevm.decryptionSignature';

/**
 * Network configurations for common networks
 */
const NETWORK_CONFIGS: Record<number, NetworkConfig> = {
  [SUPPORTED_NETWORKS.SEPOLIA]: {
    chainId: SUPPORTED_NETWORKS.SEPOLIA,
    chainName: 'Sepolia Testnet',
    nativeCurrency: {
      name: 'Sepolia Ether',
      symbol: 'SEP',
      decimals: 18,
    },
    rpcUrls: [RPC_URLS[SUPPORTED_NETWORKS.SEPOLIA] || 'https://sepolia.infura.io/v3/'],
    blockExplorerUrls: ['https://sepolia.etherscan.io'],
  },
};

/**
 * Main wallet management hook with EIP-6963 support and persistent state
 */
export function useWallet(): UseWalletReturn {
  // EIP-6963 providers
  const { providers, isDiscovering, getProvider, getProviderByRdns } = useEIP6963();

  // Wallet state
  const [state, setState] = useState<WalletState>({
    isConnected: false,
    isConnecting: false,
    account: null,
    chainId: null,
    provider: null,
    signer: null,
    error: null,
  });

  const [isReconnecting, setIsReconnecting] = useState(false);
  
  // Keep track of event listeners to avoid duplicates
  const eventListenersRef = useRef<boolean>(false);

  /**
   * Update wallet state
   */
  const updateState = useCallback((updates: Partial<WalletState>) => {
    setState(prev => ({ ...prev, ...updates }));
  }, []);

  /**
   * Get persistent wallet data from localStorage
   */
  const getPersistentData = useCallback((): WalletPersistentData => {
    try {
      const stored = localStorage.getItem(WALLET_STORAGE_KEY);
      if (stored) {
        return JSON.parse(stored);
      }
    } catch (error) {
      console.warn('[Wallet] Failed to parse stored wallet data:', error);
    }
    
    return {
      lastConnectorId: null,
      lastAccounts: [],
      lastChainId: null,
      connected: false,
    };
  }, []);

  /**
   * Save persistent wallet data to localStorage
   */
  const savePersistentData = useCallback((data: Partial<WalletPersistentData>) => {
    try {
      const current = getPersistentData();
      const updated = { ...current, ...data };
      localStorage.setItem(WALLET_STORAGE_KEY, JSON.stringify(updated));
    } catch (error) {
      console.warn('[Wallet] Failed to save wallet data:', error);
    }
  }, [getPersistentData]);

  /**
   * Clear persistent wallet data
   */
  const clearPersistentData = useCallback(() => {
    try {
      localStorage.removeItem(WALLET_STORAGE_KEY);
    } catch (error) {
      console.warn('[Wallet] Failed to clear wallet data:', error);
    }
  }, []);

  /**
   * Get decryption signatures from storage
   */
  const getDecryptionSignatures = useCallback((): DecryptionSignatureStorage => {
    try {
      const stored = localStorage.getItem(DECRYPTION_SIGNATURES_KEY);
      return stored ? JSON.parse(stored) : {};
    } catch (error) {
      console.warn('[Wallet] Failed to parse decryption signatures:', error);
      return {};
    }
  }, []);

  /**
   * Clear decryption signature for specific account or all accounts
   */
  const clearDecryptionSignature = useCallback((userAddress?: string) => {
    try {
      if (userAddress) {
        const signatures = getDecryptionSignatures();
        delete signatures[userAddress];
        localStorage.setItem(DECRYPTION_SIGNATURES_KEY, JSON.stringify(signatures));
      } else {
        localStorage.removeItem(DECRYPTION_SIGNATURES_KEY);
      }
    } catch (error) {
      console.warn('[Wallet] Failed to clear decryption signatures:', error);
    }
  }, [getDecryptionSignatures]);

  /**
   * Handle account changes
   */
  const handleAccountsChanged = useCallback((accounts: string[]) => {
    console.log('[Wallet] Accounts changed:', accounts);
    
    if (accounts.length === 0) {
      // User disconnected - clear state
      updateState({
        isConnected: false,
        account: null,
      });
      clearPersistentData();
      clearDecryptionSignature();
    } else if (accounts[0] !== state.account) {
      // Account switched
      const newAccount = accounts[0];
      updateState({ account: newAccount });
      savePersistentData({ lastAccounts: accounts });
      
      // Clear old decryption signature if account changed
      if (state.account) {
        clearDecryptionSignature(state.account);
      }
    }
  }, [state.account, updateState, savePersistentData, clearPersistentData, clearDecryptionSignature]);

  /**
   * Handle chain changes
   */
  const handleChainChanged = useCallback((chainIdHex: string) => {
    const chainId = parseInt(chainIdHex, 16);
    console.log('[Wallet] Chain changed:', chainId);
    
    updateState({ chainId });
    savePersistentData({ lastChainId: chainId });
    
    // Clear decryption signatures when chain changes (security measure)
    if (state.account) {
      clearDecryptionSignature(state.account);
    }
  }, [updateState, savePersistentData, state.account, clearDecryptionSignature]);

  /**
   * Handle connection
   */
  const handleConnect = useCallback((connectInfo: { chainId: string }) => {
    const chainId = parseInt(connectInfo.chainId, 16);
    console.log('[Wallet] Connected:', chainId);
    updateState({ chainId });
  }, [updateState]);

  /**
   * Handle disconnection
   */
  const handleDisconnect = useCallback((error: { code: number; message: string }) => {
    console.log('[Wallet] Disconnected:', error);
    // Don't call disconnect here to avoid circular dependency
    // The disconnect will be handled elsewhere
  }, []);

  /**
   * Setup event listeners for the provider
   */
  const setupEventListeners = useCallback((provider: any) => {
    if (!provider || eventListenersRef.current) {
      return;
    }

    console.log('[Wallet] Setting up event listeners...');
    
    provider.on('accountsChanged', handleAccountsChanged);
    provider.on('chainChanged', handleChainChanged);
    provider.on('connect', handleConnect);
    provider.on('disconnect', handleDisconnect);
    
    eventListenersRef.current = true;
  }, [handleAccountsChanged, handleChainChanged, handleConnect, handleDisconnect]);

  /**
   * Remove event listeners from the provider
   */
  const removeEventListeners = useCallback((provider: any) => {
    if (!provider || !eventListenersRef.current) {
      return;
    }

    console.log('[Wallet] Removing event listeners...');
    
    // Try to remove listeners from the underlying provider
    // Note: Some providers (like ethers.js BrowserProvider) don't support removeListener
    // for all event types, so we silently ignore errors
    const attemptRemove = (event: string, handler: any) => {
      try {
        if (provider.removeListener) {
          provider.removeListener(event, handler);
        } else if (provider.off) {
          provider.off(event, handler);
        }
      } catch (error) {
        // Silently ignore - provider may have different event API
      }
    };
    
    attemptRemove('accountsChanged', handleAccountsChanged);
    attemptRemove('chainChanged', handleChainChanged);
    attemptRemove('connect', handleConnect);
    attemptRemove('disconnect', handleDisconnect);
    
    eventListenersRef.current = false;
  }, [handleAccountsChanged, handleChainChanged, handleConnect, handleDisconnect]);

  /**
   * Connect to wallet
   */
  const connect = useCallback(async (providerUuid?: string) => {
    if (state.isConnecting) {
      return;
    }

    updateState({ isConnecting: true, error: null });

    try {
      let providerDetail;

      if (providerUuid) {
        providerDetail = getProvider(providerUuid);
        if (!providerDetail) {
          throw new Error('Selected wallet provider not found');
        }
      } else {
        // Try to find MetaMask or use the first available provider
        providerDetail = getProviderByRdns('io.metamask') || providers[0];
        if (!providerDetail) {
          throw new Error('No wallet providers available');
        }
      }

      console.log('[Wallet] Connecting to:', providerDetail.info.name);

      // Request accounts
      const accounts = await providerDetail.provider.request({
        method: 'eth_requestAccounts',
      });

      if (!accounts || accounts.length === 0) {
        throw new Error('No accounts returned from wallet');
      }

      // Get chain ID
      const chainIdHex = await providerDetail.provider.request({
        method: 'eth_chainId',
      });
      const chainId = parseInt(chainIdHex, 16);

      // Create ethers provider and signer
      const ethersProvider = new BrowserProvider(providerDetail.provider);
      const signer = await ethersProvider.getSigner();

      // Setup event listeners
      setupEventListeners(providerDetail.provider);

      // Update state
      updateState({
        isConnected: true,
        isConnecting: false,
        account: accounts[0],
        chainId,
        provider: ethersProvider,
        signer,
        error: null,
      });

      // Save persistent data - use RDNS instead of UUID for stable identification
      savePersistentData({
        lastConnectorId: providerDetail.info.rdns || providerDetail.info.uuid,
        lastAccounts: accounts,
        lastChainId: chainId,
        connected: true,
      });

      console.log('[Wallet] Connected successfully:', accounts[0]);

    } catch (error) {
      console.error('[Wallet] Connection failed:', error);
      updateState({
        isConnecting: false,
        error: error as Error,
      });
    }
  }, [
    state.isConnecting, 
    updateState, 
    getProvider, 
    getProviderByRdns, 
    providers, 
    setupEventListeners, 
    savePersistentData
  ]);


  /**
   * Switch network
   */
  const switchNetwork = useCallback(async (targetChainId: number) => {
    if (!state.provider?.provider) {
      throw new Error('No wallet connected');
    }

    const chainIdHex = `0x${targetChainId.toString(16)}`;

    try {
      await state.provider.provider.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: chainIdHex }],
      });
    } catch (error: any) {
      // If chain doesn't exist, try to add it
      if (error.code === 4902) {
        const networkConfig = NETWORK_CONFIGS[targetChainId];
        if (networkConfig) {
          await addNetwork(networkConfig);
        } else {
          throw new Error(`Network ${targetChainId} is not supported`);
        }
      } else {
        throw error;
      }
    }
  }, [state.provider]);

  /**
   * Add network to wallet
   */
  const addNetwork = useCallback(async (networkConfig: NetworkConfig) => {
    if (!state.provider?.provider) {
      throw new Error('No wallet connected');
    }

    await state.provider.provider.request({
      method: 'wallet_addEthereumChain',
      params: [
        {
          chainId: `0x${networkConfig.chainId.toString(16)}`,
          chainName: networkConfig.chainName,
          nativeCurrency: networkConfig.nativeCurrency,
          rpcUrls: networkConfig.rpcUrls,
          blockExplorerUrls: networkConfig.blockExplorerUrls,
        },
      ],
    });
  }, [state.provider]);

  /**
   * Disconnect wallet
   */
  const disconnect = useCallback(() => {
    console.log('[Wallet] Disconnecting wallet...');

    // Remove event listeners - only if we have the underlying provider
    if (state.provider?.provider) {
      removeEventListeners(state.provider.provider);
    }

    // Clear state
    updateState({
      isConnected: false,
      isConnecting: false,
      account: null,
      chainId: null,
      provider: null,
      signer: null,
      error: null,
    });

    // Clear persistent data
    clearPersistentData();
    
    // Clear all decryption signatures
    clearDecryptionSignature();

  }, [state.provider, removeEventListeners, updateState, clearPersistentData, clearDecryptionSignature]);

  /**
   * Auto-reconnect on page load
   */
  const autoReconnect = useCallback(async () => {
    const persistentData = getPersistentData();
    
    if (!persistentData.connected || !persistentData.lastConnectorId) {
      return;
    }

    console.log('[Wallet] Attempting auto-reconnect...');
    console.log('[Wallet] Stored connector ID:', persistentData.lastConnectorId);
    console.log('[Wallet] Available providers:', providers.length);
    
    setIsReconnecting(true);

    try {
      // Wait a bit for providers to be discovered
      await new Promise(resolve => setTimeout(resolve, 500));
      
      // Try to find provider by RDNS or UUID
      let providerDetail = providers.find(p => p.info.rdns === persistentData.lastConnectorId) ||
                          providers.find(p => p.info.uuid === persistentData.lastConnectorId);
      
      if (!providerDetail) {
        console.log('[Wallet] Previous wallet provider not available');
        console.log('[Wallet] Stored ID:', persistentData.lastConnectorId);
        console.log('[Wallet] Available providers:', providers.map(p => ({ name: p.info.name, rdns: p.info.rdns, uuid: p.info.uuid })));
        clearPersistentData();
        return;
      }
      
      console.log('[Wallet] Found provider:', providerDetail.info.name);

      // Check if still connected (silent check)
      const accounts = await providerDetail.provider.request({
        method: 'eth_accounts',
      });

      if (!accounts || accounts.length === 0) {
        console.log('[Wallet] No accounts available, clearing stored connection');
        clearPersistentData();
        return;
      }

      // Get current chain ID
      const chainIdHex = await providerDetail.provider.request({
        method: 'eth_chainId',
      });
      const chainId = parseInt(chainIdHex, 16);

      // Create ethers provider and signer
      const ethersProvider = new BrowserProvider(providerDetail.provider);
      const signer = await ethersProvider.getSigner();

      // Setup event listeners
      setupEventListeners(providerDetail.provider);

      // Update state
      updateState({
        isConnected: true,
        account: accounts[0],
        chainId,
        provider: ethersProvider,
        signer,
        error: null,
      });

      // Update persistent data
      savePersistentData({
        lastAccounts: accounts,
        lastChainId: chainId,
      });

      console.log('[Wallet] Auto-reconnected successfully:', accounts[0]);

    } catch (error) {
      console.error('[Wallet] Auto-reconnect failed:', error);
      clearPersistentData();
    } finally {
      setIsReconnecting(false);
    }
  }, [getPersistentData, clearPersistentData, getProvider, setupEventListeners, updateState, savePersistentData, providers]);

  // Auto-reconnect effect
  useEffect(() => {
    if (!isDiscovering && !state.isConnected && !isReconnecting) {
      // Wait for providers discovery to complete
      const timer = setTimeout(() => {
        autoReconnect();
      }, 500);
      
      return () => clearTimeout(timer);
    }
  }, [isDiscovering, state.isConnected, isReconnecting, autoReconnect]);

  // Cleanup effect - no longer attempts to remove listeners
  // Since ethers.js BrowserProvider doesn't fully support removeListener for all events
  // and the handlers are managed internally by the provider anyway
  useEffect(() => {
    return () => {
      // Simply mark as removed, don't actually call remove listeners
      eventListenersRef.current = false;
    };
  }, []);

  return {
    ...state,
    availableProviders: providers,
    isReconnecting,
    connect,
    disconnect,
    switchNetwork,
    addNetwork,
  };
}
