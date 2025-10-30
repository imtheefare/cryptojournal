'use client';

import React, { useEffect, useState } from 'react';
import { Sidebar } from '../../components/layout/Sidebar';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { useCryptoJournal, Article, AccessLevel } from '../../hooks/useCryptoJournal';
import { useWallet } from '../../hooks/useWallet';
import { 
  DocumentTextIcon, 
  PlusIcon, 
  EyeIcon,
  LockClosedIcon,
  UsersIcon,
  GlobeAltIcon,
  ClockIcon
} from '@heroicons/react/24/outline';
import Link from 'next/link';

export default function ArticlesPage() {
  const journal = useCryptoJournal();
  const wallet = useWallet();
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalArticles, setTotalArticles] = useState(0);
  const [selectedArticle, setSelectedArticle] = useState<{
    title: string;
    content: string;
    id: number;
  } | null>(null);
  const [isDecrypting, setIsDecrypting] = useState(false);

  useEffect(() => {
    loadArticles();
  }, [wallet.isConnected]);

  const loadArticles = async () => {
    if (!wallet.isConnected) {
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const articleIds = await journal.getArticlesByAuthor();
      const total = await journal.getTotalArticles();
      
      const articlesData = await Promise.all(
        articleIds.map(async (id) => {
          const metadata = await journal.getArticleMetadata(id);
          return metadata;
        })
      );
      
      setArticles(articlesData.filter(Boolean) as Article[]);
      setTotalArticles(total);
    } catch (error) {
      console.error('Failed to load articles:', error);
    } finally {
      setLoading(false);
    }
  };

  const getAccessLevelIcon = (accessLevel: AccessLevel) => {
    switch (accessLevel) {
      case AccessLevel.Private:
        return <LockClosedIcon className="h-5 w-5 text-primary" />;
      case AccessLevel.Friends:
        return <UsersIcon className="h-5 w-5 text-secondary" />;
      case AccessLevel.Public:
        return <GlobeAltIcon className="h-5 w-5 text-accent" />;
      default:
        return <LockClosedIcon className="h-5 w-5" />;
    }
  };

  const getAccessLevelName = (accessLevel: AccessLevel) => {
    switch (accessLevel) {
      case AccessLevel.Private:
        return 'Private';
      case AccessLevel.Friends:
        return 'Friends';
      case AccessLevel.Public:
        return 'Public';
      default:
        return 'Unknown';
    }
  };

  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp * 1000);
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };
  return (
    <div className="flex h-screen bg-background">
      {/* Sidebar */}
      <Sidebar />
      
      {/* Main Content */}
      <main className="flex-1 overflow-y-auto">
        <div className="max-w-7xl mx-auto p-6 space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-text-primary">My Articles</h1>
              <p className="text-text-secondary mt-1">Manage your encrypted articles</p>
            </div>
            <Link href="/write">
              <Button 
                leftIcon={<PlusIcon className="h-5 w-5" />}
              >
                New Article
              </Button>
            </Link>
          </div>

          {/* Stats */}
          {wallet.isConnected && totalArticles > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card className="glass">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-text-secondary mb-1">Total Articles</p>
                      <p className="text-2xl font-bold text-text-primary">{totalArticles}</p>
                    </div>
                    <div className="h-12 w-12 bg-primary/10 rounded-lg flex items-center justify-center">
                      <DocumentTextIcon className="h-6 w-6 text-primary" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="glass">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-text-secondary mb-1">My Articles</p>
                      <p className="text-2xl font-bold text-text-primary">{articles.length}</p>
                    </div>
                    <div className="h-12 w-12 bg-secondary/10 rounded-lg flex items-center justify-center">
                      <LockClosedIcon className="h-6 w-6 text-secondary" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Loading State */}
          {loading && wallet.isConnected && (
            <Card className="glass">
              <CardContent className="text-center py-12">
                <div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full mx-auto"></div>
                <p className="text-text-secondary mt-4">Loading articles...</p>
              </CardContent>
            </Card>
          )}

          {/* Articles List */}
          {!loading && wallet.isConnected && articles.length > 0 && (
            <div className="grid grid-cols-1 gap-6">
              {articles.map((article) => (
                <Card key={article.id} className="glass hoverable">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-3">
                          {getAccessLevelIcon(article.accessLevel)}
                          <h3 className="text-xl font-semibold text-text-primary">
                            Article #{article.id}
                          </h3>
                          <span className="px-2 py-1 text-xs font-medium text-text-secondary bg-surface-elevated rounded-md">
                            {getAccessLevelName(article.accessLevel)}
                          </span>
                        </div>
                        
                        <div className="space-y-2">
                          <p className="text-sm text-text-secondary">
                            <strong>Category:</strong> {article.category}
                          </p>
                          <p className="text-sm text-text-secondary flex items-center gap-2">
                            <ClockIcon className="h-4 w-4" />
                            {formatDate(article.createdAt)}
                          </p>
                        </div>
                      </div>
                      
                      <Button
                        variant="secondary"
                        size="sm"
                        leftIcon={<EyeIcon className="h-4 w-4" />}
                        onClick={async () => {
                          setIsDecrypting(true);
                          const decrypted = await journal.decryptArticle(article.id);
                          setIsDecrypting(false);
                          if (decrypted) {
                            setSelectedArticle({
                              title: decrypted.title,
                              content: decrypted.content,
                              id: article.id
                            });
                          }
                        }}
                        isLoading={isDecrypting}
                        disabled={isDecrypting}
                      >
                        {isDecrypting ? 'Decrypting...' : 'View'}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {/* Empty State */}
          {!loading && wallet.isConnected && articles.length === 0 && (
            <Card className="glass">
              <CardContent className="text-center py-16">
                <DocumentTextIcon className="h-20 w-20 text-text-tertiary mx-auto mb-6" />
                <h3 className="text-2xl font-semibold text-text-primary mb-3">
                  No articles yet
                </h3>
                <p className="text-text-secondary mb-8 max-w-md mx-auto">
                  Start writing your first encrypted article. Your content will be fully encrypted on-chain using FHEVM technology.
                </p>
                <Link href="/write">
                  <Button 
                    size="lg"
                    leftIcon={<PlusIcon className="h-5 w-5" />}
                  >
                    Create Your First Article
                  </Button>
                </Link>
              </CardContent>
            </Card>
          )}

          {/* Not Connected State */}
          {!wallet.isConnected && (
            <Card className="glass">
              <CardContent className="text-center py-16">
                <DocumentTextIcon className="h-20 w-20 text-text-tertiary mx-auto mb-6" />
                <h3 className="text-2xl font-semibold text-text-primary mb-3">
                  Connect Your Wallet
                </h3>
                <p className="text-text-secondary mb-8 max-w-md mx-auto">
                  Please connect your wallet to view your encrypted articles.
                </p>
              </CardContent>
            </Card>
          )}

        </div>
      </main>

      {/* Article Decryption Modal */}
      <Modal
        isOpen={selectedArticle !== null}
        onClose={() => setSelectedArticle(null)}
        title={`Article #${selectedArticle?.id || ''}`}
      >
        <div className="space-y-6">
          {/* Title Section */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <div className="h-1.5 w-1.5 rounded-full bg-primary"></div>
              <h3 className="text-sm font-semibold text-text-primary uppercase tracking-wide">Title</h3>
            </div>
            <div className="bg-gradient-to-br from-primary/5 to-secondary/5 rounded-xl p-4 border border-primary/20">
              <p className="text-text-primary text-lg font-medium break-words">
                {selectedArticle?.title}
              </p>
            </div>
          </div>
          
          {/* Content Section */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <div className="h-1.5 w-1.5 rounded-full bg-secondary"></div>
              <h3 className="text-sm font-semibold text-text-primary uppercase tracking-wide">Content</h3>
            </div>
            <div className="bg-gradient-to-br from-surface-elevated to-surface rounded-xl p-5 border border-glass-border">
              <p className="text-text-primary leading-relaxed whitespace-pre-wrap break-words">
                {selectedArticle?.content}
              </p>
            </div>
          </div>
          
          {/* Footer */}
          <div className="flex justify-end pt-4 border-t border-glass-border">
            <button
              onClick={() => setSelectedArticle(null)}
              className="px-6 py-2.5 bg-gradient-to-r from-primary to-secondary text-white rounded-lg font-medium hover:shadow-lg hover:scale-105 transition-all duration-200"
            >
              Close
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
