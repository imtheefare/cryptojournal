import { useState, useEffect, useCallback, useMemo } from 'react';
import { useWallet } from './useWallet';
import { 
  FhevmInstance, 
  UseFhevmReturn, 
  UseFhevmOptions,
  FhevmError 
} from '../types/fhevm';
import { 
  createFhevmInstance, 
  isFhevmSupported, 
  shouldUseMockMode, 
  getNetworkMode,
  publicKeyStorage,
  checkFhevmSupport 
} from '../fhevm/fhevm';
import { FHEVM_ERROR_CODES } from '../fhevm/constants';

/**
 * Hook for managing FHEVM instances with automatic provider switching
 */
export function useFHEVM(options: UseFhevmOptions = {}): UseFhevmReturn {
  const { 
    chainId: optionsChainId, 
    autoConnect = true, 
    enableMock = true 
  } = options;

  const { 
    isConnected, 
    account, 
    chainId: walletChainId, 
    provider, 
    signer 
  } = useWallet();

  // Use provided chainId or fallback to wallet chainId
  const chainId = optionsChainId || walletChainId;

  const [state, setState] = useState<{
    instance: FhevmInstance | null;
    isLoading: boolean;
    isReady: boolean;
    error: Error | null;
    publicKey: string | null;
  }>({
    instance: null,
    isLoading: false,
    isReady: false,
    error: null,
    publicKey: null,
  });

  // Determine network mode
  const networkMode = useMemo(() => {
    if (!chainId) return null;
    return getNetworkMode(chainId);
  }, [chainId]);

  const isMockMode = networkMode === 'mock';

  /**
   * Update state helper
   */
  const updateState = useCallback((updates: Partial<typeof state>) => {
    setState(prev => ({ ...prev, ...updates }));
  }, []);

  /**
   * Clear instance and reset state
   */
  const clearInstance = useCallback(() => {
    updateState({
      instance: null,
      isReady: false,
      error: null,
      publicKey: null,
    });
  }, [updateState]);

  /**
   * Load public key for the current chain
   */
  const loadPublicKey = useCallback(async (instance: FhevmInstance, chainId: number) => {
    try {
      // Try to get cached public key first
      let publicKey = publicKeyStorage.get(chainId);
      
      if (!publicKey) {
        // Fetch new public key
        console.log('[FHEVM] Fetching public key for chain:', chainId);
        publicKey = await instance.getPublicKey();
        
        // Cache the public key
        publicKeyStorage.set(chainId, publicKey);
        console.log('[FHEVM] Public key cached for chain:', chainId);
      } else {
        console.log('[FHEVM] Using cached public key for chain:', chainId);
      }
      
      updateState({ publicKey });
      return publicKey;
    } catch (error) {
      console.error('[FHEVM] Failed to load public key:', error);
      throw error;
    }
  }, [updateState]);

  /**
   * Create FHEVM instance
   */
  const createInstance = useCallback(async () => {
    if (!chainId) {
      console.log('[FHEVM] No chainId available');
      return;
    }

    // Check if FHEVM is supported
    if (!isFhevmSupported(chainId)) {
      const error = new FhevmError(
        FHEVM_ERROR_CODES.NETWORK_NOT_SUPPORTED,
        `Chain ID ${chainId} is not supported by FHEVM`
      );
      updateState({ error, isLoading: false });
      return;
    }

    // Check environment support
    const support = checkFhevmSupport();
    if (!support.isSupported) {
      const error = new FhevmError(
        FHEVM_ERROR_CODES.INITIALIZATION_FAILED,
        `FHEVM not supported: ${support.reason}`
      );
      updateState({ error, isLoading: false });
      return;
    }

    updateState({ isLoading: true, error: null });

    try {
      console.log(`[FHEVM] Creating instance for chain ${chainId}, mode: ${networkMode}`);

      let instance: FhevmInstance;
      
      if (isMockMode) {
        // Mock mode requires signer and contract address
        if (!signer) {
          throw new FhevmError(
            FHEVM_ERROR_CODES.INVALID_PARAMETERS,
            'Signer required for mock mode'
          );
        }
        
        if (!enableMock) {
          throw new FhevmError(
            FHEVM_ERROR_CODES.INITIALIZATION_FAILED,
            'Mock mode is disabled'
          );
        }

        // For mock mode, we need a contract address - use a placeholder for now
        // In real usage, this would come from the specific contract being used
        const placeholderAddress = '0x1234567890123456789012345678901234567890';
        
        instance = await createFhevmInstance(
          chainId,
          provider || undefined,
          signer,
          placeholderAddress
        );
      } else {
        // Relayer mode
        instance = await createFhevmInstance(chainId, provider || undefined);
      }

      // Load public key (only for relayer mode)
      if (!isMockMode) {
        await loadPublicKey(instance, chainId);
      }

      updateState({
        instance,
        isReady: true,
        isLoading: false,
        error: null,
      });

      console.log('[FHEVM] Instance created successfully');

    } catch (error) {
      console.error('[FHEVM] Failed to create instance:', error);
      updateState({
        instance: null,
        isReady: false,
        isLoading: false,
        error: error as Error,
      });
    }
  }, [
    chainId, 
    networkMode, 
    isMockMode, 
    signer, 
    provider, 
    enableMock, 
    updateState, 
    loadPublicKey
  ]);

  /**
   * Initialize or recreate instance when dependencies change
   */
  useEffect(() => {
    // Clear previous instance when critical dependencies change
    if (state.instance) {
      console.log('[FHEVM] Dependencies changed, clearing instance');
      clearInstance();
    }
  }, [chainId, account, networkMode]); // Don't include clearInstance in deps to avoid loops

  /**
   * Auto-create instance when conditions are met
   */
  useEffect(() => {
    const shouldCreate = 
      autoConnect && 
      chainId && 
      !state.instance && 
      !state.isLoading && 
      (isMockMode ? (isConnected && signer) : true);

    if (shouldCreate) {
      console.log('[FHEVM] Auto-creating instance...');
      createInstance();
    }
  }, [
    autoConnect,
    chainId,
    state.instance,
    state.isLoading,
    isMockMode,
    isConnected,
    signer,
    createInstance
  ]);

  /**
   * Manually refresh instance
   */
  const refreshInstance = useCallback(() => {
    console.log('[FHEVM] Manually refreshing instance...');
    clearInstance();
    setTimeout(() => createInstance(), 100);
  }, [clearInstance, createInstance]);

  /**
   * Check if ready for specific operations
   */
  const isReadyForEncryption = useMemo(() => {
    // In mock mode, don't require publicKey
    if (isMockMode) {
      return Boolean(state.isReady && state.instance);
    }
    // In relayer mode, require publicKey
    return Boolean(state.isReady && state.instance && state.publicKey);
  }, [state.isReady, state.instance, state.publicKey, isMockMode]);

  const isReadyForDecryption = useMemo(() => {
    return Boolean(state.isReady && state.instance && account && (isMockMode ? true : isConnected));
  }, [state.isReady, state.instance, account, isMockMode, isConnected]);

  return {
    instance: state.instance,
    isLoading: state.isLoading,
    isReady: state.isReady,
    error: state.error,
    chainId,
    isMockMode,
    publicKey: state.publicKey,
    isReadyForEncryption,
    isReadyForDecryption,
    networkMode,
    refreshInstance,
  };
}

// Export the main hook return type for convenience
export type UseFhevmExtendedReturn = UseFhevmReturn;
