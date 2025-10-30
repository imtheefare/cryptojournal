// FHEVM Relayer SDK CDN URL
export const SDK_CDN_URL = "https://cdn.zama.ai/relayer-sdk-js/0.2.0/relayer-sdk-js.umd.cjs";

// Network configurations
export const SUPPORTED_NETWORKS = {
  LOCALHOST: 31337,
  SEPOLIA: 11155111,
} as const;

// Network names mapping
export const NETWORK_NAMES = {
  [SUPPORTED_NETWORKS.LOCALHOST]: 'Localhost',
  [SUPPORTED_NETWORKS.SEPOLIA]: 'Sepolia Testnet',
} as const;

// RPC URLs
export const RPC_URLS = {
  [SUPPORTED_NETWORKS.LOCALHOST]: 'http://127.0.0.1:8545',
  [SUPPORTED_NETWORKS.SEPOLIA]: process.env.NEXT_PUBLIC_SEPOLIA_RPC_URL || '',
} as const;

// Mock detection metadata key
export const FHEVM_RELAYER_METADATA_KEY = 'fhevm_relayer_metadata';

// FHEVM instance cache key
export const FHEVM_INSTANCE_CACHE_KEY = 'fhevm_instance_cache';

// Public key storage keys
export const PUBLIC_KEY_STORAGE_KEYS = {
  PREFIX: 'fhevm_public_key_',
  LOCALHOST: 'fhevm_public_key_31337',
  SEPOLIA: 'fhevm_public_key_11155111',
} as const;

// Error codes for FHEVM operations
export const FHEVM_ERROR_CODES = {
  SDK_NOT_LOADED: 'SDK_NOT_LOADED',
  INITIALIZATION_FAILED: 'INITIALIZATION_FAILED',
  NETWORK_NOT_SUPPORTED: 'NETWORK_NOT_SUPPORTED',
  INSTANCE_CREATION_FAILED: 'INSTANCE_CREATION_FAILED',
  ENCRYPTION_FAILED: 'ENCRYPTION_FAILED',
  DECRYPTION_FAILED: 'DECRYPTION_FAILED',
  INVALID_PARAMETERS: 'INVALID_PARAMETERS',
} as const;
