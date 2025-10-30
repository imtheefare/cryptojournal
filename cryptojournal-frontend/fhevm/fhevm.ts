import { JsonRpcProvider } from "ethers";
import {
  FhevmInstance,
  FhevmInstanceConfig,
  FhevmInitSDKOptions,
  FhevmWindowType,
  FhevmError,
  NetworkMode,
  SupportedChainId
} from "../types/fhevm";
import { isFhevmWindowType, getRelayerSDKLoader } from "./loader";
import { 
  SUPPORTED_NETWORKS, 
  FHEVM_ERROR_CODES, 
  FHEVM_RELAYER_METADATA_KEY,
  PUBLIC_KEY_STORAGE_KEYS 
} from "./constants";

/**
 * Custom error class for FHEVM operations
 */
export class FhevmReactError extends Error {
  code: string;
  
  constructor(code: string, message?: string, options?: ErrorOptions) {
    super(message, options);
    this.code = code;
    this.name = "FhevmReactError";
  }
}

/**
 * Throw a standardized FHEVM error
 */
function throwFhevmError(
  code: string,
  message?: string,
  cause?: unknown
): never {
  throw new FhevmReactError(code, message, cause ? { cause } : undefined);
}

/**
 * Check if FHEVM SDK is initialized
 */
const isFhevmInitialized = (): boolean => {
  if (!isFhevmWindowType(window, console.log)) {
    return false;
  }
  return window.relayerSDK.__initialized__ === true;
};

/**
 * Load the FHEVM Relayer SDK
 */
const loadSDK = async (): Promise<void> => {
  const loader = getRelayerSDKLoader({ trace: console.log });
  return loader.load();
};

/**
 * Initialize the FHEVM Relayer SDK
 */
const initSDK = async (options?: FhevmInitSDKOptions): Promise<boolean> => {
  if (!isFhevmWindowType(window, console.log)) {
    throw new Error("window.relayerSDK is not available");
  }
  
  const result = await window.relayerSDK.initSDK(options);
  window.relayerSDK.__initialized__ = result;
  
  if (!result) {
    throw new Error("window.relayerSDK.initSDK failed.");
  }
  
  return result;
};

/**
 * Check if a chain ID is supported by FHEVM
 */
export const isFhevmSupported = (chainId: number): chainId is SupportedChainId => {
  return Object.values(SUPPORTED_NETWORKS).includes(chainId as any);
};

/**
 * Determine if we should use mock mode based on chain ID and metadata
 */
export const shouldUseMockMode = (chainId: number): boolean => {
  if (chainId !== SUPPORTED_NETWORKS.LOCALHOST) {
    return false;
  }
  
  // For localhost, use mock mode unless relayer metadata is explicitly set
  const metadata = localStorage.getItem(FHEVM_RELAYER_METADATA_KEY);
  return metadata === null;
};

/**
 * Get network mode based on chain ID
 */
export const getNetworkMode = (chainId: number): NetworkMode => {
  return shouldUseMockMode(chainId) ? 'mock' : 'relayer';
};

/**
 * Create FHEVM instance using mock utils (for local development)
 */
const createMockInstance = async (
  signer: any,
  ethers: any,
  contractAddress: string
): Promise<FhevmInstance> => {
  try {
    console.log("[FHEVM] Creating mock instance...");
    
    // Dynamic import of mock utils
    const { MockFhevmInstance } = await import('@fhevm/mock-utils');
    
    // Create a separate JsonRpcProvider connecting to Hardhat node
    // This is critical: we must connect to the Hardhat node, not MetaMask's provider
    const hardhatProvider = new ethers.JsonRpcProvider("http://127.0.0.1:8545");
    
    const mockInstance = await MockFhevmInstance.create(
      hardhatProvider, // relayerProvider
      hardhatProvider, // readonlyEthersProvider
      {
        aclContractAddress: "0x50157CFfD6bBFA2DECe204a89ec419c23ef5755D",
        chainId: 31337,
        gatewayChainId: 55815,
        inputVerifierContractAddress: "0x901F8942346f7AB3a01F6D7613119Bca447Bb030",
        kmsContractAddress: "0x1364cBBf2cDF5032C47d8226a6f6FBD2AFCDacAC",
        verifyingContractAddressDecryption: "0x5ffdaAB0373E62E2ea2944776209aEf29E631A64",
        verifyingContractAddressInputVerification: "0x812b06e1CDCE800494b79fFE4f925A504a9A9810",
      }
    );
    
    console.log("[FHEVM] Mock instance created successfully");
    return mockInstance as any;
  } catch (error) {
    console.error("[FHEVM] Failed to create mock instance:", error);
    throwFhevmError(
      FHEVM_ERROR_CODES.INSTANCE_CREATION_FAILED,
      "Failed to create mock FHEVM instance",
      error
    );
  }
};

/**
 * Create FHEVM instance using Relayer SDK (for testnets/mainnet)
 */
const createRelayerInstance = async (
  config: FhevmInstanceConfig
): Promise<FhevmInstance> => {
  try {
    console.log("[FHEVM] Creating relayer instance...", config);
    
    // Ensure SDK is loaded and initialized
    if (!isFhevmInitialized()) {
      console.log("[FHEVM] SDK not initialized, loading...");
      await loadSDK();
      await initSDK();
    }
    
    if (!isFhevmWindowType(window, console.log)) {
      throwFhevmError(
        FHEVM_ERROR_CODES.SDK_NOT_LOADED,
        "Relayer SDK is not available on window object"
      );
    }
    
    // Create instance using the loaded SDK
    const instance = await window.relayerSDK.createInstance(config);
    
    console.log("[FHEVM] Relayer instance created successfully");
    return instance;
  } catch (error) {
    console.error("[FHEVM] Failed to create relayer instance:", error);
    throwFhevmError(
      FHEVM_ERROR_CODES.INSTANCE_CREATION_FAILED,
      "Failed to create relayer FHEVM instance",
      error
    );
  }
};

/**
 * Get network configuration for FHEVM instance
 */
const getNetworkConfig = (chainId: number): FhevmInstanceConfig => {
  switch (chainId) {
    case SUPPORTED_NETWORKS.SEPOLIA:
      // Use the built-in Sepolia config if available
      if (typeof window !== 'undefined' && isFhevmWindowType(window)) {
        return window.relayerSDK.SepoliaConfig;
      }
      // Fallback configuration
      return {
        chainId: SUPPORTED_NETWORKS.SEPOLIA,
        publicKeyId: 'sepolia',
        gateways: ['https://gateway.sepolia.zama.ai'],
        relayerUrl: 'https://relayer.sepolia.zama.ai'
      };
    
    case SUPPORTED_NETWORKS.LOCALHOST:
      return {
        chainId: SUPPORTED_NETWORKS.LOCALHOST,
        publicKeyId: 'localhost',
        gateways: ['http://localhost:7077'],
        relayerUrl: 'http://localhost:7078'
      };
    
    default:
      throwFhevmError(
        FHEVM_ERROR_CODES.NETWORK_NOT_SUPPORTED,
        `Chain ID ${chainId} is not supported by FHEVM`
      );
  }
};

/**
 * Public key storage utilities
 */
export const publicKeyStorage = {
  get: (chainId: number): string | null => {
    const key = `${PUBLIC_KEY_STORAGE_KEYS.PREFIX}${chainId}`;
    return localStorage.getItem(key);
  },
  
  set: (chainId: number, publicKey: string): void => {
    const key = `${PUBLIC_KEY_STORAGE_KEYS.PREFIX}${chainId}`;
    localStorage.setItem(key, publicKey);
  },
  
  clear: (chainId?: number): void => {
    if (chainId) {
      const key = `${PUBLIC_KEY_STORAGE_KEYS.PREFIX}${chainId}`;
      localStorage.removeItem(key);
    } else {
      // Clear all public keys
      Object.values(PUBLIC_KEY_STORAGE_KEYS).forEach(key => {
        if (key.startsWith(PUBLIC_KEY_STORAGE_KEYS.PREFIX)) {
          localStorage.removeItem(key);
        }
      });
    }
  }
};

/**
 * Main function to create FHEVM instance
 */
export const createFhevmInstance = async (
  chainId: number,
  provider?: JsonRpcProvider,
  signer?: any,
  contractAddress?: string
): Promise<FhevmInstance> => {
  console.log(`[FHEVM] Creating instance for chain ${chainId}`);
  
  if (!isFhevmSupported(chainId)) {
    throwFhevmError(
      FHEVM_ERROR_CODES.NETWORK_NOT_SUPPORTED,
      `Chain ID ${chainId} is not supported by FHEVM`
    );
  }
  
  const networkMode = getNetworkMode(chainId);
  console.log(`[FHEVM] Network mode: ${networkMode}`);
  
  if (networkMode === 'mock') {
    if (!signer || !contractAddress) {
      throwFhevmError(
        FHEVM_ERROR_CODES.INVALID_PARAMETERS,
        "Signer and contract address are required for mock mode"
      );
    }
    
    // Dynamic import ethers for mock mode
    const ethers = await import('ethers');
    return createMockInstance(signer, ethers, contractAddress);
  } else {
    const config = getNetworkConfig(chainId);
    return createRelayerInstance(config);
  }
};

/**
 * Utility to check if current environment supports FHEVM
 */
export const checkFhevmSupport = (): {
  isSupported: boolean;
  reason?: string;
} => {
  if (typeof window === 'undefined') {
    return { isSupported: false, reason: 'Not running in browser environment' };
  }
  
  return { isSupported: true };
};

/**
 * Get user-friendly network name
 */
export const getNetworkName = (chainId: number): string => {
  switch (chainId) {
    case SUPPORTED_NETWORKS.LOCALHOST:
      return 'Localhost';
    case SUPPORTED_NETWORKS.SEPOLIA:
      return 'Sepolia Testnet';
    default:
      return `Unknown Network (${chainId})`;
  }
};
