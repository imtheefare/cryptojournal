import React, { useState } from 'react';
import { useWallet } from '../../hooks/useWallet';
import { Button } from '../ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import { 
  WalletIcon, 
  ChevronDownIcon, 
  CheckCircleIcon,
  ExclamationTriangleIcon 
} from '@heroicons/react/24/outline';

export function WalletConnector() {
  const { 
    isConnected, 
    isConnecting, 
    isReconnecting,
    account, 
    chainId, 
    error, 
    availableProviders,
    connect,
    disconnect 
  } = useWallet();

  const [showProviders, setShowProviders] = useState(false);

  if (isReconnecting) {
    return (
      <div className="flex items-center gap-2 text-text-secondary">
        <div className="animate-spin h-4 w-4 border-2 border-primary border-t-transparent rounded-full" />
        <span>Reconnecting wallet...</span>
      </div>
    );
  }

  if (isConnected && account) {
    return <WalletInfo account={account} chainId={chainId} onDisconnect={disconnect} />;
  }

  return (
    <div className="space-y-4">
      {availableProviders.length === 0 ? (
        <Card>
          <CardContent className="text-center py-8">
            <WalletIcon className="h-12 w-12 text-text-tertiary mx-auto mb-4" />
            <h3 className="text-lg font-medium text-text-primary mb-2">
              No Wallet Found
            </h3>
            <p className="text-text-secondary mb-4">
              Please install a Web3 wallet like MetaMask to continue.
            </p>
            <Button
              variant="secondary"
              onClick={() => window.open('https://metamask.io/', '_blank')}
              leftIcon={<WalletIcon className="h-4 w-4" />}
            >
              Install MetaMask
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Connect Wallet</CardTitle>
          </CardHeader>
          <CardContent>
            {error && (
              <div className="mb-4 p-3 bg-error/10 border border-error/20 rounded-md flex items-center gap-2">
                <ExclamationTriangleIcon className="h-5 w-5 text-error flex-shrink-0" />
                <span className="text-error text-sm">{error.message}</span>
              </div>
            )}

            <div className="space-y-3">
              {availableProviders.length === 1 ? (
                <ConnectButton
                  provider={availableProviders[0]}
                  onClick={() => connect(availableProviders[0].info.uuid)}
                  isConnecting={isConnecting}
                />
              ) : (
                <>
                  <Button
                    onClick={() => setShowProviders(!showProviders)}
                    rightIcon={
                      <ChevronDownIcon 
                        className={`h-4 w-4 transition-transform ${showProviders ? 'rotate-180' : ''}`} 
                      />
                    }
                    variant="secondary"
                    className="w-full"
                  >
                    Choose Wallet
                  </Button>

                  {showProviders && (
                    <div className="space-y-2 border-t border-glass-border pt-3">
                      {availableProviders.map((provider) => (
                        <ConnectButton
                          key={provider.info.uuid}
                          provider={provider}
                          onClick={() => {
                            connect(provider.info.uuid);
                            setShowProviders(false);
                          }}
                          isConnecting={isConnecting}
                        />
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

interface ConnectButtonProps {
  provider: any;
  onClick: () => void;
  isConnecting: boolean;
}

function ConnectButton({ provider, onClick, isConnecting }: ConnectButtonProps) {
  return (
    <Button
      onClick={onClick}
      isLoading={isConnecting}
      variant="secondary"
      className="w-full justify-start"
      leftIcon={
        <img 
          src={provider.info.icon} 
          alt={provider.info.name}
          className="h-5 w-5"
        />
      }
    >
      Connect with {provider.info.name}
    </Button>
  );
}

interface WalletInfoProps {
  account: string;
  chainId: number | null;
  onDisconnect: () => void;
}

function WalletInfo({ account, chainId, onDisconnect }: WalletInfoProps) {
  const formatAddress = (address: string) => {
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  const getChainName = (chainId: number | null) => {
    switch (chainId) {
      case 31337:
        return 'Localhost';
      case 11155111:
        return 'Sepolia';
      default:
        return chainId ? `Chain ${chainId}` : 'Unknown';
    }
  };

  return (
    <Card>
      <CardContent className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 bg-primary/10 rounded-full flex items-center justify-center">
            <CheckCircleIcon className="h-5 w-5 text-primary" />
          </div>
          <div>
            <div className="font-medium text-text-primary">
              {formatAddress(account)}
            </div>
            <div className="text-sm text-text-secondary">
              {getChainName(chainId)}
            </div>
          </div>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={onDisconnect}
        >
          Disconnect
        </Button>
      </CardContent>
    </Card>
  );
}
