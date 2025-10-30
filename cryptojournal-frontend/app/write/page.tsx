'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Sidebar } from '../../components/layout/Sidebar';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Textarea } from '../../components/ui/Textarea';
import { Select } from '../../components/ui/Select';
import { Button } from '../../components/ui/Button';
import { useCryptoJournal, AccessLevel } from '../../hooks/useCryptoJournal';
import { 
  LockClosedIcon,
  UsersIcon,
  GlobeAltIcon,
  PencilSquareIcon,
  PaperAirplaneIcon
} from '@heroicons/react/24/outline';

export default function WritePage() {
  const router = useRouter();
  const journal = useCryptoJournal();
  
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('');
  const [accessLevel, setAccessLevel] = useState('0');
  const [error, setError] = useState<string | null>(null);

  const handlePublish = async () => {
    if (!title || !content || !category) {
      setError('Please fill in all required fields');
      return;
    }
    
    if (!journal.canCreateArticle) {
      setError('Please connect your wallet first');
      return;
    }
    
    setError(null);
    
    const articleId = await journal.createArticle({
      title,
      content,
      category,
      accessLevel: parseInt(accessLevel) as AccessLevel,
    });
    
    if (articleId) {
      // Redirect to articles page
      router.push('/articles');
    } else {
      setError(journal.error?.message || 'Failed to publish article');
    }
  };

  return (
    <div className="flex h-screen bg-background">
      {/* Sidebar */}
      <Sidebar />
      
      {/* Main Content */}
      <main className="flex-1 overflow-y-auto">
        <div className="max-w-4xl mx-auto p-6 space-y-6">
          {/* Header */}
          <div>
            <h1 className="text-3xl font-bold text-text-primary">Write New Article</h1>
            <p className="text-text-secondary mt-1">Create and encrypt your new article</p>
          </div>

          {/* Article Form */}
          <Card className="glass">
            <CardHeader>
              <CardTitle>Article Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Title */}
              <div>
                <label className="block text-sm font-medium text-text-primary mb-2">
                  Title <span className="text-error">*</span>
                </label>
                <Input
                  placeholder="Enter article title..."
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full"
                />
              </div>

              {/* Content */}
              <div>
                <label className="block text-sm font-medium text-text-primary mb-2">
                  Content <span className="text-error">*</span>
                </label>
                <Textarea
                  placeholder="Write your article content here..."
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  rows={12}
                  className="w-full"
                />
                <p className="text-xs text-text-tertiary mt-2">
                  Your content will be encrypted using FHEVM before storage.
                </p>
              </div>

              {/* Category */}
              <div>
                <label className="block text-sm font-medium text-text-primary mb-2">
                  Category <span className="text-error">*</span>
                </label>
                <Input
                  placeholder="e.g., Personal, Work, Notes"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full"
                />
              </div>

              {/* Access Level */}
              <div>
                <label className="block text-sm font-medium text-text-primary mb-2">
                  Access Level
                </label>
                <Select
                  value={accessLevel}
                  onChange={(e) => setAccessLevel(e.target.value)}
                  className="w-full"
                  options={[
                    { value: '0', label: 'Private - Only me' },
                    { value: '1', label: 'Friends - Shared with specific addresses' },
                    { value: '2', label: 'Public - Anyone can request access' }
                  ]}
                />
              </div>

              {/* Error Display */}
              {error && (
                <div className="p-4 bg-error/10 border border-error/20 rounded-lg">
                  <p className="text-error text-sm">{error}</p>
                </div>
              )}

              {/* Publish Button */}
              <div className="flex justify-end pt-4 border-t border-glass-border">
                <Button
                  onClick={handlePublish}
                  isLoading={journal.isSubmitting}
                  disabled={!journal.canCreateArticle}
                  leftIcon={<PaperAirplaneIcon className="h-5 w-5" />}
                  size="lg"
                >
                  {journal.canCreateArticle ? 'Publish Article' : 'Connect Wallet to Publish'}
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Info Card */}
          <Card className="glass bg-primary/5">
            <CardContent className="p-6">
              <div className="flex items-start gap-4">
                <div className="h-10 w-10 bg-primary/10 rounded-lg flex items-center justify-center flex-shrink-0">
                  <PencilSquareIcon className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold text-text-primary mb-2">
                    Encrypted Writing
                  </h3>
                  <p className="text-sm text-text-secondary">
                    Your article will be encrypted end-to-end using FHEVM technology. 
                    Even the blockchain nodes cannot read your content - only you and authorized readers.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
