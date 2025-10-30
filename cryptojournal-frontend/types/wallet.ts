// EIP-6963 Wallet Discovery Types
export interface EIP6963ProviderInfo {
  uuid: string;
  name: string;
  icon: string;
  rdns: string;
}

export interface EIP6963ProviderDetail {
  info: EIP6963ProviderInfo;
  provider: any; // EIP-1193 provider
}

export interface EIP6963AnnounceProviderEvent extends CustomEvent {
  type: 'eip6963:announceProvider';
  detail: EIP6963ProviderDetail;
}

// Wallet connection state
export interface WalletState {
  isConnected: boolean;
  isConnecting: boolean;
  account: string | null;
  chainId: number | null;
  provider: any | null;
  signer: any | null;
  error: Error | null;
}

// Wallet actions
export interface WalletActions {
  connect: (providerUuid?: string) => Promise<void>;
  disconnect: () => void;
  switchNetwork: (chainId: number) => Promise<void>;
  addNetwork: (networkConfig: NetworkConfig) => Promise<void>;
}

// Network configuration
export interface NetworkConfig {
  chainId: number;
  chainName: string;
  nativeCurrency: {
    name: string;
    symbol: string;
    decimals: number;
  };
  rpcUrls: string[];
  blockExplorerUrls?: string[];
}

// Persistent wallet data
export interface WalletPersistentData {
  lastConnectorId: string | null;
  lastAccounts: string[];
  lastChainId: number | null;
  connected: boolean;
}

// Wallet hook return type
export interface UseWalletReturn extends WalletState, WalletActions {
  availableProviders: EIP6963ProviderDetail[];
  isReconnecting: boolean;
}

// FHEVM decryption signature storage
export interface DecryptionSignature {
  signature: string;
  publicKey: string;
  userAddress: string;
  contractAddress: string;
  chainId: number;
  timestamp: number;
}

export interface DecryptionSignatureStorage {
  [userAddress: string]: DecryptionSignature;
}

// Wallet events
export type WalletEventType = 
  | 'accountsChanged'
  | 'chainChanged'
  | 'connect'
  | 'disconnect';

export interface WalletEventHandlers {
  onAccountsChanged?: (accounts: string[]) => void;
  onChainChanged?: (chainId: string) => void;
  onConnect?: (connectInfo: { chainId: string }) => void;
  onDisconnect?: (error: { code: number; message: string }) => void;
}
