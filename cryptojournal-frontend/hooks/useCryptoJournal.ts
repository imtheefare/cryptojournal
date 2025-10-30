import { useState, useCallback, useMemo } from 'react';
import { Contract, parseEther } from 'ethers';
import { useWallet } from './useWallet';
import { useFHEVM, UseFhevmExtendedReturn } from './useFHEVM';
import { CryptoJournalABI, CryptoJournalAddresses } from '../abi';
import { SUPPORTED_NETWORKS } from '../fhevm/constants';
import { FhevmDecryptionSignature } from '../fhevm/FhevmDecryptionSignature';
import { GenericStringStorage } from '../fhevm/GenericStringStorage';

// Article types based on the smart contract
export interface Article {
  id: number;
  author: string;
  category: string;
  createdAt: number;
  accessLevel: AccessLevel;
  decryptedTitle?: string;
  decryptedContent?: string;
}

export enum AccessLevel {
  Private = 0,
  Friends = 1,
  Public = 2
}

export interface CreateArticleData {
  title: string;
  content: string;
  category: string;
  accessLevel: AccessLevel;
}

export interface AccessRequest {
  requester: string;
  articleId: number;
  requestedAt: number;
  isApproved: boolean;
  isRejected: boolean;
}

// Hook state
interface UseCryptoJournalState {
  isLoading: boolean;
  isSubmitting: boolean;
  isDecrypting: boolean;
  error: Error | null;
  contract: Contract | null;
}

export interface UseCryptoJournalReturn extends UseCryptoJournalState {
  // Article operations
  createArticle: (data: CreateArticleData) => Promise<string | null>;
  updateArticle: (articleId: number, data: Omit<CreateArticleData, 'category' | 'accessLevel'>) => Promise<boolean>;
  deleteArticle: (articleId: number) => Promise<boolean>;
  
  // Article queries
  getArticleMetadata: (articleId: number) => Promise<Article | null>;
  getArticlesByAuthor: (author?: string) => Promise<number[]>;
  getTotalArticles: () => Promise<number>;
  
  // Decryption
  decryptArticle: (articleId: number) => Promise<{ title: string; content: string } | null>;
  
  // Access control
  grantAccess: (articleId: number, readers: string[]) => Promise<boolean>;
  revokeAccess: (articleId: number, reader: string) => Promise<boolean>;
  requestAccess: (articleId: number) => Promise<boolean>;
  approveRequest: (articleId: number, requester: string) => Promise<boolean>;
  rejectRequest: (articleId: number, requester: string) => Promise<boolean>;
  
  // Access queries
  hasReadAccess: (articleId: number, user?: string) => Promise<boolean>;
  getPendingRequests: (articleId: number) => Promise<AccessRequest[]>;
  
  // User operations
  setNickname: (nickname: string) => Promise<boolean>;
  getUserNickname: (address: string) => Promise<string>;
  
  // Utility
  refreshContract: () => void;
  canCreateArticle: boolean;
  canDecrypt: boolean;
}

/**
 * Hook for interacting with the CryptoJournal smart contract
 */
// In-memory storage for decryption signatures
const signatureStorage: GenericStringStorage = {
  getItem: (key: string) => {
    return localStorage.getItem(key);
  },
  setItem: (key: string, value: string) => {
    localStorage.setItem(key, value);
  },
  removeItem: (key: string) => {
    localStorage.removeItem(key);
  },
};

export function useCryptoJournal(): UseCryptoJournalReturn {
  const { account, chainId, signer, isConnected } = useWallet();
  const fhevm = useFHEVM();

  const [state, setState] = useState<UseCryptoJournalState>({
    isLoading: false,
    isSubmitting: false,
    isDecrypting: false,
    error: null,
    contract: null,
  });

  // Get contract instance
  const contract = useMemo(() => {
    if (!signer || !chainId || !isConnected) {
      return null;
    }

    const network = chainId === SUPPORTED_NETWORKS.LOCALHOST ? 'localhost' : 'sepolia';
    const address = CryptoJournalAddresses[network as keyof typeof CryptoJournalAddresses];
    
    if (!address) {
      console.warn(`[CryptoJournal] No contract address found for network: ${network}`);
      return null;
    }

    return new Contract(address, CryptoJournalABI, signer);
  }, [signer, chainId, isConnected]);

  // Update state helper
  const updateState = useCallback((updates: Partial<UseCryptoJournalState>) => {
    setState(prev => ({ ...prev, ...updates }));
  }, []);

  // Check if user can create articles
  const canCreateArticle = useMemo(() => {
    return !!(account && fhevm.isReadyForEncryption && contract);
  }, [account, fhevm.isReadyForEncryption, contract]);

  // Check if user can decrypt
  const canDecrypt = useMemo(() => {
    return !!(account && fhevm.isReadyForDecryption && contract);
  }, [account, fhevm.isReadyForDecryption, contract]);

  /**
   * Create a new encrypted article
   */
  const createArticle = useCallback(async (data: CreateArticleData): Promise<string | null> => {
    if (!canCreateArticle || !fhevm.instance) {
      console.error('[CryptoJournal] Cannot create article - missing requirements');
      return null;
    }

    updateState({ isSubmitting: true, error: null });

    try {
      console.log('[CryptoJournal] Creating encrypted article...', data);

      // Create encrypted input for title and content
      const encryptedInput = fhevm.instance.createEncryptedInput(
        await contract!.getAddress(),
        account!
      );

      // Convert strings to numbers for encryption (simplified approach)
      const titleBytes = new TextEncoder().encode(data.title.slice(0, 8));
      const contentBytes = new TextEncoder().encode(data.content.slice(0, 31));
      
      // Convert to numbers (taking first 8 bytes for title, first 31 bytes for content)
      let titleNum = BigInt(0);
      if (titleBytes.length > 0) {
        const titleHex = Array.from(titleBytes).map(b => b.toString(16).padStart(2, '0')).join('');
        titleNum = BigInt('0x' + titleHex);
      }
      
      let contentNum = BigInt(0);
      if (contentBytes.length > 0) {
        const contentHex = Array.from(contentBytes).map(b => b.toString(16).padStart(2, '0')).join('');
        contentNum = BigInt('0x' + contentHex);
      }

      console.log('[CryptoJournal] Encrypting title:', titleNum.toString());
      console.log('[CryptoJournal] Encrypting content:', contentNum.toString());

      encryptedInput.add64(titleNum);
      encryptedInput.add256(contentNum);

      const enc = await encryptedInput.encrypt();
      
      console.log('[CryptoJournal] Encrypted handles:', enc.handles);
      console.log('[CryptoJournal] Input proof:', enc.inputProof);

      // Call contract directly with encrypted result (no normalization needed)
      const tx = await contract!.createArticle(
        enc.handles[0], // encrypted title (externalEuint64)
        enc.handles[1], // encrypted content (externalEuint256)
        enc.inputProof, // input proof (bytes)
        data.category,
        data.accessLevel
      );

      console.log('[CryptoJournal] Transaction submitted:', tx.hash);
      
      const receipt = await tx.wait();
      console.log('[CryptoJournal] Article created successfully:', receipt.hash);

      // Extract article ID from events
      const createEvent = receipt.logs.find((log: any) => {
        try {
          const parsed = contract!.interface.parseLog(log);
          return parsed?.name === 'ArticleCreated';
        } catch {
          return false;
        }
      });

      let articleId = 'unknown';
      if (createEvent) {
        const parsed = contract!.interface.parseLog(createEvent);
        articleId = parsed?.args[0]?.toString() || 'unknown';
      }

      updateState({ isSubmitting: false });
      return articleId;

    } catch (error) {
      console.error('[CryptoJournal] Failed to create article:', error);
      updateState({ 
        isSubmitting: false, 
        error: error as Error 
      });
      return null;
    }
  }, [canCreateArticle, fhevm.instance, contract, account, updateState]);

  /**
   * Update an existing article
   */
  const updateArticle = useCallback(async (
    articleId: number, 
    data: Omit<CreateArticleData, 'category' | 'accessLevel'>
  ): Promise<boolean> => {
    if (!canCreateArticle || !fhevm.instance) {
      return false;
    }

    updateState({ isSubmitting: true, error: null });

    try {
      console.log('[CryptoJournal] Updating article:', articleId);

      // Create encrypted input
      const encryptedInput = fhevm.instance.createEncryptedInput(
        await contract!.getAddress(),
        account!
      );

      // Convert strings to numbers (same as create)
      const titleBytes = new TextEncoder().encode(data.title.slice(0, 64));
      const contentBytes = new TextEncoder().encode(data.content.slice(0, 512));
      
      const titleNum = titleBytes.length > 0 ? 
        BigInt('0x' + Array.from(titleBytes.slice(0, 8)).map(b => b.toString(16).padStart(2, '0')).join('').padEnd(16, '0')) : 
        BigInt(0);
        
      const contentNum = contentBytes.length > 0 ? 
        BigInt('0x' + Array.from(contentBytes.slice(0, 32)).map(b => b.toString(16).padStart(2, '0')).join('').padEnd(64, '0')) : 
        BigInt(0);

      encryptedInput.add64(titleNum);
      encryptedInput.add256(contentNum);

      const { handles, inputProof } = await encryptedInput.encrypt();

      const tx = await contract!.updateArticle(
        articleId,
        handles[0],
        handles[1],
        inputProof
      );

      await tx.wait();
      console.log('[CryptoJournal] Article updated successfully');

      updateState({ isSubmitting: false });
      return true;

    } catch (error) {
      console.error('[CryptoJournal] Failed to update article:', error);
      updateState({ 
        isSubmitting: false, 
        error: error as Error 
      });
      return false;
    }
  }, [canCreateArticle, fhevm.instance, contract, account, updateState]);

  /**
   * Delete an article
   */
  const deleteArticle = useCallback(async (articleId: number): Promise<boolean> => {
    if (!contract) return false;

    updateState({ isSubmitting: true, error: null });

    try {
      const tx = await contract.deleteArticle(articleId);
      await tx.wait();
      
      updateState({ isSubmitting: false });
      return true;
    } catch (error) {
      console.error('[CryptoJournal] Failed to delete article:', error);
      updateState({ 
        isSubmitting: false, 
        error: error as Error 
      });
      return false;
    }
  }, [contract, updateState]);

  /**
   * Get article metadata (public information)
   */
  const getArticleMetadata = useCallback(async (articleId: number): Promise<Article | null> => {
    if (!contract) return null;

    try {
      const metadata = await contract.getArticleMetadata(articleId);
      
      return {
        id: Number(metadata.id),
        author: metadata.author,
        category: metadata.category,
        createdAt: Number(metadata.createdAt),
        accessLevel: Number(metadata.accessLevel) as AccessLevel,
      };
    } catch (error) {
      console.error('[CryptoJournal] Failed to get article metadata:', error);
      return null;
    }
  }, [contract]);

  /**
   * Get articles by author
   */
  const getArticlesByAuthor = useCallback(async (author?: string): Promise<number[]> => {
    if (!contract) return [];

    try {
      const targetAuthor = author || account;
      if (!targetAuthor) return [];

      const articleIds = await contract.getArticlesByAuthor(targetAuthor);
      return articleIds.map((id: any) => Number(id));
    } catch (error) {
      console.error('[CryptoJournal] Failed to get articles by author:', error);
      return [];
    }
  }, [contract, account]);

  /**
   * Get total number of articles
   */
  const getTotalArticles = useCallback(async (): Promise<number> => {
    if (!contract) return 0;

    try {
      const total = await contract.getTotalArticles();
      return Number(total);
    } catch (error) {
      console.error('[CryptoJournal] Failed to get total articles:', error);
      return 0;
    }
  }, [contract]);

  /**
   * Decrypt article title and content
   */
  const decryptArticle = useCallback(async (articleId: number): Promise<{ title: string; content: string } | null> => {
    if (!canDecrypt || !fhevm.instance || !signer || !contract) {
      console.error('[CryptoJournal] Cannot decrypt - missing requirements');
      return null;
    }

    updateState({ isDecrypting: true, error: null });

    try {
      console.log('[CryptoJournal] Decrypting article:', articleId);

      // Get encrypted handles
      const encryptedTitle = await contract.getEncryptedTitle(articleId);
      const encryptedContent = await contract.getEncryptedContent(articleId);

      const contractAddress = await contract.getAddress();

      // Load or create FHEVM decryption signature
      const sig = await FhevmDecryptionSignature.loadOrSign(
        fhevm.instance,
        [contractAddress],
        signer,
        signatureStorage
      );

      if (!sig) {
        console.error('[CryptoJournal] Unable to build FHEVM decryption signature');
        updateState({ isDecrypting: false });
        return null;
      }

      console.log('[CryptoJournal] Calling FHEVM userDecrypt...');

      // Decrypt using userDecrypt
      const res = await fhevm.instance.userDecrypt(
        [
          { handle: encryptedTitle, contractAddress },
          { handle: encryptedContent, contractAddress }
        ],
        sig.privateKey,
        sig.publicKey,
        sig.signature,
        sig.contractAddresses,
        sig.userAddress,
        sig.startTimestamp,
        sig.durationDays
      );

      console.log('[CryptoJournal] FHEVM userDecrypt completed!');

      // Extract decrypted values
      const decryptedTitleNum = res[encryptedTitle];
      const decryptedContentNum = res[encryptedContent];

      // Convert numbers back to strings
      const titleHex = decryptedTitleNum.toString(16).padStart(16, '0');
      const contentHex = decryptedContentNum.toString(16).padStart(64, '0');

      const titleBytes = [];
      for (let i = 0; i < titleHex.length; i += 2) {
        const byte = parseInt(titleHex.substr(i, 2), 16);
        if (byte !== 0) titleBytes.push(byte);
      }

      const contentBytes = [];
      for (let i = 0; i < contentHex.length; i += 2) {
        const byte = parseInt(contentHex.substr(i, 2), 16);
        if (byte !== 0) contentBytes.push(byte);
      }

      const title = new TextDecoder().decode(new Uint8Array(titleBytes));
      const content = new TextDecoder().decode(new Uint8Array(contentBytes));

      console.log('[CryptoJournal] Article decrypted successfully');
      
      updateState({ isDecrypting: false });
      return { title, content };

    } catch (error) {
      console.error('[CryptoJournal] Failed to decrypt article:', error);
      updateState({ 
        isDecrypting: false, 
        error: error as Error 
      });
      return null;
    }
  }, [canDecrypt, fhevm.instance, contract, signer, account, updateState]);

  /**
   * Grant access to readers
   */
  const grantAccess = useCallback(async (articleId: number, readers: string[]): Promise<boolean> => {
    if (!contract) return false;

    updateState({ isSubmitting: true, error: null });

    try {
      const tx = await contract.grantAccess(articleId, readers);
      await tx.wait();
      
      updateState({ isSubmitting: false });
      return true;
    } catch (error) {
      console.error('[CryptoJournal] Failed to grant access:', error);
      updateState({ 
        isSubmitting: false, 
        error: error as Error 
      });
      return false;
    }
  }, [contract, updateState]);

  /**
   * Revoke access from reader
   */
  const revokeAccess = useCallback(async (articleId: number, reader: string): Promise<boolean> => {
    if (!contract) return false;

    updateState({ isSubmitting: true, error: null });

    try {
      const tx = await contract.revokeAccess(articleId, reader);
      await tx.wait();
      
      updateState({ isSubmitting: false });
      return true;
    } catch (error) {
      console.error('[CryptoJournal] Failed to revoke access:', error);
      updateState({ 
        isSubmitting: false, 
        error: error as Error 
      });
      return false;
    }
  }, [contract, updateState]);

  /**
   * Request access to a public article
   */
  const requestAccess = useCallback(async (articleId: number): Promise<boolean> => {
    if (!contract) return false;

    updateState({ isSubmitting: true, error: null });

    try {
      const tx = await contract.requestAccess(articleId);
      await tx.wait();
      
      updateState({ isSubmitting: false });
      return true;
    } catch (error) {
      console.error('[CryptoJournal] Failed to request access:', error);
      updateState({ 
        isSubmitting: false, 
        error: error as Error 
      });
      return false;
    }
  }, [contract, updateState]);

  /**
   * Approve access request
   */
  const approveRequest = useCallback(async (articleId: number, requester: string): Promise<boolean> => {
    if (!contract) return false;

    updateState({ isSubmitting: true, error: null });

    try {
      const tx = await contract.approveRequest(articleId, requester);
      await tx.wait();
      
      updateState({ isSubmitting: false });
      return true;
    } catch (error) {
      console.error('[CryptoJournal] Failed to approve request:', error);
      updateState({ 
        isSubmitting: false, 
        error: error as Error 
      });
      return false;
    }
  }, [contract, updateState]);

  /**
   * Reject access request
   */
  const rejectRequest = useCallback(async (articleId: number, requester: string): Promise<boolean> => {
    if (!contract) return false;

    updateState({ isSubmitting: true, error: null });

    try {
      const tx = await contract.rejectRequest(articleId, requester);
      await tx.wait();
      
      updateState({ isSubmitting: false });
      return true;
    } catch (error) {
      console.error('[CryptoJournal] Failed to reject request:', error);
      updateState({ 
        isSubmitting: false, 
        error: error as Error 
      });
      return false;
    }
  }, [contract, updateState]);

  /**
   * Check if user has read access
   */
  const hasReadAccess = useCallback(async (articleId: number, user?: string): Promise<boolean> => {
    if (!contract) return false;

    try {
      const targetUser = user || account;
      if (!targetUser) return false;

      const hasAccess = await contract.hasReadAccess(articleId, targetUser);
      return hasAccess;
    } catch (error) {
      console.error('[CryptoJournal] Failed to check read access:', error);
      return false;
    }
  }, [contract, account]);

  /**
   * Get pending access requests
   */
  const getPendingRequests = useCallback(async (articleId: number): Promise<AccessRequest[]> => {
    if (!contract) return [];

    try {
      const requests = await contract.getPendingRequests(articleId);
      return requests.map((req: any) => ({
        requester: req.requester,
        articleId: Number(req.articleId),
        requestedAt: Number(req.requestedAt),
        isApproved: req.isApproved,
        isRejected: req.isRejected,
      }));
    } catch (error) {
      console.error('[CryptoJournal] Failed to get pending requests:', error);
      return [];
    }
  }, [contract]);

  /**
   * Set user nickname
   */
  const setNickname = useCallback(async (nickname: string): Promise<boolean> => {
    if (!contract) return false;

    updateState({ isSubmitting: true, error: null });

    try {
      const tx = await contract.setNickname(nickname);
      await tx.wait();
      
      updateState({ isSubmitting: false });
      return true;
    } catch (error) {
      console.error('[CryptoJournal] Failed to set nickname:', error);
      updateState({ 
        isSubmitting: false, 
        error: error as Error 
      });
      return false;
    }
  }, [contract, updateState]);

  /**
   * Get user nickname
   */
  const getUserNickname = useCallback(async (address: string): Promise<string> => {
    if (!contract) return '';

    try {
      const nickname = await contract.userNicknames(address);
      return nickname || '';
    } catch (error) {
      console.error('[CryptoJournal] Failed to get user nickname:', error);
      return '';
    }
  }, [contract]);

  /**
   * Refresh contract instance
   */
  const refreshContract = useCallback(() => {
    // This will trigger contract recreation through the useMemo dependency
    setState(prev => ({ ...prev, contract }));
  }, [contract]);

  return {
    ...state,
    contract,
    createArticle,
    updateArticle,
    deleteArticle,
    getArticleMetadata,
    getArticlesByAuthor,
    getTotalArticles,
    decryptArticle,
    grantAccess,
    revokeAccess,
    requestAccess,
    approveRequest,
    rejectRequest,
    hasReadAccess,
    getPendingRequests,
    setNickname,
    getUserNickname,
    refreshContract,
    canCreateArticle,
    canDecrypt,
  };
}
