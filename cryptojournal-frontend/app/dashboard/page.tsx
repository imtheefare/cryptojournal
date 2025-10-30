'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Sidebar } from '../../components/layout/Sidebar';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { useCryptoJournal, Article, AccessLevel } from '../../hooks/useCryptoJournal';
import { useWallet } from '../../hooks/useWallet';
import { 
  DocumentTextIcon, 
  PlusIcon, 
  ShareIcon, 
  InboxIcon,
  LockClosedIcon,
  UsersIcon 
} from '@heroicons/react/24/outline';
import Link from 'next/link';

export default function DashboardPage() {
  const journal = useCryptoJournal();
  const wallet = useWallet();
  const router = useRouter();
  
  const [articles, setArticles] = useState<Article[]>([]);
  const [totalArticles, setTotalArticles] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadArticles();
  }, [wallet.isConnected, journal.contract]);

  const loadArticles = async () => {
    if (!wallet.isConnected || !journal.contract) {
      setLoading(false);
      setArticles([]);
      setTotalArticles(0);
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

  // Calculate stats
  const stats = {
    total: totalArticles,
    private: articles.filter(a => a.accessLevel === AccessLevel.Private).length,
    friends: articles.filter(a => a.accessLevel === AccessLevel.Friends).length,
    public: articles.filter(a => a.accessLevel === AccessLevel.Public).length,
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
              <h1 className="text-3xl font-bold text-text-primary">Dashboard</h1>
              <p className="text-text-secondary mt-1">Overview of your encrypted articles</p>
            </div>
            <Link href="/write">
              <Button 
                leftIcon={<PlusIcon className="h-5 w-5" />}
              >
                New Article
              </Button>
            </Link>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <Card className="glass">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-text-secondary mb-1">Total Articles</p>
                    <p className="text-2xl font-bold text-text-primary">{loading ? '...' : stats.total}</p>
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
                    <p className="text-sm text-text-secondary mb-1">Private</p>
                    <p className="text-2xl font-bold text-text-primary">{loading ? '...' : stats.private}</p>
                  </div>
                  <div className="h-12 w-12 bg-secondary/10 rounded-lg flex items-center justify-center">
                    <LockClosedIcon className="h-6 w-6 text-secondary" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="glass">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-text-secondary mb-1">Shared</p>
                    <p className="text-2xl font-bold text-text-primary">{loading ? '...' : stats.friends}</p>
                  </div>
                  <div className="h-12 w-12 bg-accent/10 rounded-lg flex items-center justify-center">
                    <ShareIcon className="h-6 w-6 text-accent" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="glass">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-text-secondary mb-1">Public</p>
                    <p className="text-2xl font-bold text-text-primary">{loading ? '...' : stats.public}</p>
                  </div>
                  <div className="h-12 w-12 bg-info/10 rounded-lg flex items-center justify-center">
                    <InboxIcon className="h-6 w-6 text-info" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Recent Articles */}
          <Card className="glass">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Recent Articles</CardTitle>
                {articles.length > 0 && (
                  <Link href="/articles" className="text-sm text-primary hover:text-secondary transition-colors">
                    View All →
                  </Link>
                )}
              </div>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="text-center py-12">
                  <div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full mx-auto"></div>
                  <p className="text-text-secondary mt-4">Loading articles...</p>
                </div>
              ) : articles.length === 0 ? (
                <div className="text-center py-12">
                  <DocumentTextIcon className="h-16 w-16 text-text-tertiary mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-text-primary mb-2">
                    No articles yet
                  </h3>
                  <p className="text-text-secondary mb-6">
                    Start writing your first encrypted article to get started.
                  </p>
                  <Link href="/write">
                    <Button 
                      leftIcon={<PlusIcon className="h-5 w-5" />}
                    >
                      Create Your First Article
                    </Button>
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {articles.slice(0, 5).map((article) => (
                    <div key={article.id} className="flex items-center justify-between p-4 bg-surface-elevated rounded-lg border border-glass-border hover:border-primary/50 transition-colors">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-lg font-semibold text-text-primary">Article #{article.id}</span>
                          <span className={`px-2 py-0.5 text-xs font-medium rounded-md ${
                            article.accessLevel === AccessLevel.Private ? 'bg-primary/10 text-primary' :
                            article.accessLevel === AccessLevel.Friends ? 'bg-secondary/10 text-secondary' :
                            'bg-accent/10 text-accent'
                          }`}>
                            {article.accessLevel === AccessLevel.Private ? 'Private' :
                             article.accessLevel === AccessLevel.Friends ? 'Friends' : 'Public'}
                          </span>
                        </div>
                        <p className="text-sm text-text-secondary">{article.category}</p>
                      </div>
                      <Link href="/articles">
                        <Button size="sm" variant="ghost">
                          View
                        </Button>
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Link href="/write">
              <Card className="glass hoverable cursor-pointer hover:border-primary/50 transition-all duration-200 hover:shadow-lg">
                <CardContent className="p-6">
                  <div className="flex items-center gap-4">
                    <div className="h-12 w-12 bg-primary/10 rounded-lg flex items-center justify-center">
                      <PlusIcon className="h-6 w-6 text-primary" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-text-primary mb-1">
                        Write New Article
                      </h3>
                      <p className="text-sm text-text-secondary">
                        Create an encrypted article with custom access control
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>

            <Link href="/articles">
              <Card className="glass hoverable cursor-pointer hover:border-secondary/50 transition-all duration-200 hover:shadow-lg">
                <CardContent className="p-6">
                  <div className="flex items-center gap-4">
                    <div className="h-12 w-12 bg-secondary/10 rounded-lg flex items-center justify-center">
                      <UsersIcon className="h-6 w-6 text-secondary" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-text-primary mb-1">
                        Manage Articles
                      </h3>
                      <p className="text-sm text-text-secondary">
                        View and manage all your encrypted articles
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
