// FHEVM Instance types and configurations
export interface FhevmInstanceConfig {
  chainId: number;
  publicKeyId?: string;
  publicKey?: string;
  gateways?: string[];
  coprocessor?: string;
  aclContract?: string;
  kmsVerifier?: string;
  inputVerifier?: string;
  relayerUrl?: string;
}

export type EIP712Type = {
  domain: {
    chainId: number;
    name: string;
    verifyingContract: `0x${string}`;
    version: string;
  };
  message: any;
  primaryType: string;
  types: {
    [key: string]: {
      name: string;
      type: string;
    }[];
  };
};

export interface HandleContractPair {
  handle: string;
  contractAddress: string;
}

export interface DecryptedResults {
  [handle: string]: bigint;
}

export interface FhevmInstance {
  createEncryptedInput: (contractAddress: string, userAddress: string) => EncryptedInput;
  encrypt64: (value: number | bigint) => Promise<{ data: string; proof: string }>;
  encrypt256: (value: number | bigint) => Promise<{ data: string; proof: string }>;
  userDecrypt: (
    handles: HandleContractPair[],
    privateKey: string,
    publicKey: string,
    signature: string,
    contractAddresses: string[],
    userAddress: string,
    startTimestamp: number,
    durationDays: number
  ) => Promise<DecryptedResults>;
  getPublicKey: () => Promise<string>;
  decrypt: (handle: string, contractAddress: string, userAddress: string) => Promise<bigint>;
  generateKeypair: () => { publicKey: string; privateKey: string };
  createEIP712: (
    publicKey: string,
    contractAddresses: string[],
    startTimestamp: number,
    durationDays: number
  ) => EIP712Type;
}

export type FhevmDecryptionSignatureType = {
  publicKey: string;
  privateKey: string;
  signature: string;
  startTimestamp: number;
  durationDays: number;
  userAddress: `0x${string}`;
  contractAddresses: `0x${string}`[];
  eip712: EIP712Type;
};

export interface EncryptedInput {
  add64: (value: number | bigint) => EncryptedInput;
  add256: (value: number | bigint) => EncryptedInput;
  addBool: (value: boolean) => EncryptedInput;
  addAddress: (value: string) => EncryptedInput;
  encrypt: () => Promise<{
    handles: string[];
    inputProof: string;
  }>;
}

// SDK Types
export interface FhevmInitSDKOptions {
  tfheParams?: any;
  kmsParams?: any;
  thread?: number;
}

export interface FhevmRelayerSDKType {
  initSDK: (options?: FhevmInitSDKOptions) => Promise<boolean>;
  createInstance: (config: FhevmInstanceConfig) => Promise<FhevmInstance>;
  SepoliaConfig: FhevmInstanceConfig;
  __initialized__?: boolean;
}

export interface FhevmWindowType {
  relayerSDK: FhevmRelayerSDKType;
}

// Hook return types
export interface UseFhevmReturn {
  instance: FhevmInstance | null;
  isLoading: boolean;
  isReady: boolean;
  error: Error | null;
  chainId: number | null;
  isMockMode: boolean;
  publicKey: string | null;
  isReadyForEncryption: boolean;
  isReadyForDecryption: boolean;
  networkMode: 'mock' | 'relayer' | null;
  refreshInstance: () => void;
}

// Encryption result types
export interface EncryptionResult {
  handle: string;
  proof: string;
}

export interface MultiEncryptionResult {
  handles: string[];
  inputProof: string;
}

// Decryption signature types
export interface DecryptionSignature {
  signature: string;
  publicKey: string;
  userAddress: string;
  contractAddress: string;
  chainId: number;
}

// Error types
export class FhevmError extends Error {
  code: string;
  
  constructor(code: string, message?: string, options?: ErrorOptions) {
    super(message, options);
    this.code = code;
    this.name = "FhevmError";
  }
}

// Storage types
export interface PublicKeyStorage {
  get: (chainId: number) => string | null;
  set: (chainId: number, publicKey: string) => void;
  clear: (chainId?: number) => void;
}

export interface DecryptionSignatureStorage {
  get: (userAddress: string) => DecryptionSignature | null;
  set: (userAddress: string, signature: DecryptionSignature) => void;
  clear: (userAddress?: string) => void;
}

// Mock Utils types (for local development)
export interface MockFhevmInstance extends FhevmInstance {
  // Additional mock-specific methods if needed
}

export interface CreateMockInstanceOptions {
  signer: any;
  ethers: any;
  contract: any;
}

// Utility types
export type ChainId = number;
export type SupportedChainId = 31337 | 11155111;
export type NetworkMode = 'mock' | 'relayer';

// Hook options
export interface UseFhevmOptions {
  chainId?: number;
  autoConnect?: boolean;
  enableMock?: boolean;
}
