import React, { useState, useCallback } from 'react';
import { Article, AccessLevel, useCryptoJournal } from '../../hooks/useCryptoJournal';
import { useWallet } from '../../hooks/useWallet';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import { Button } from '../ui/Button';
import { 
  LockClosedIcon, 
  UserGroupIcon, 
  GlobeAltIcon,
  EyeIcon,
  PencilIcon,
  TrashIcon,
  ShareIcon,
  CalendarIcon,
  UserIcon,
  ExclamationTriangleIcon
} from '@heroicons/react/24/outline';

interface ArticleCardProps {
  article: Article;
  variant?: 'grid' | 'list';
  showActions?: boolean;
  showDecryptButton?: boolean;
  onEdit?: (article: Article) => void;
  onDelete?: (article: Article) => void;
  onView?: (article: Article) => void;
  className?: string;
}

const ACCESS_LEVEL_CONFIG = {
  [AccessLevel.Private]: {
    icon: <LockClosedIcon className="h-4 w-4" />,
    label: 'Private',
    color: 'text-error',
    bgColor: 'bg-error/10',
  },
  [AccessLevel.Friends]: {
    icon: <UserGroupIcon className="h-4 w-4" />,
    label: 'Friends',
    color: 'text-warning',
    bgColor: 'bg-warning/10',
  },
  [AccessLevel.Public]: {
    icon: <GlobeAltIcon className="h-4 w-4" />,
    label: 'Public',
    color: 'text-success',
    bgColor: 'bg-success/10',
  },
};

export function ArticleCard({
  article,
  variant = 'grid',
  showActions = true,
  showDecryptButton = true,
  onEdit,
  onDelete,
  onView,
  className = '',
}: ArticleCardProps) {
  const { account } = useWallet();
  const { decryptArticle, isDecrypting, deleteArticle } = useCryptoJournal();
  
  const [decryptedContent, setDecryptedContent] = useState<{
    title: string;
    content: string;
  } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const isOwner = account?.toLowerCase() === article.author.toLowerCase();
  const accessConfig = ACCESS_LEVEL_CONFIG[article.accessLevel];

  const formatDate = (timestamp: number) => {
    return new Date(timestamp * 1000).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatAddress = (address: string) => {
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  const handleDecrypt = useCallback(async () => {
    try {
      const result = await decryptArticle(article.id);
      if (result) {
        setDecryptedContent(result);
      }
    } catch (error) {
      console.error('Failed to decrypt article:', error);
    }
  }, [decryptArticle, article.id]);

  const handleDelete = useCallback(async () => {
    if (!showDeleteConfirm) {
      setShowDeleteConfirm(true);
      return;
    }

    setIsDeleting(true);
    try {
      const success = await deleteArticle(article.id);
      if (success) {
        onDelete?.(article);
      }
    } catch (error) {
      console.error('Failed to delete article:', error);
    } finally {
      setIsDeleting(false);
      setShowDeleteConfirm(false);
    }
  }, [deleteArticle, article, onDelete, showDeleteConfirm]);

  const cardClasses = [
    'h-full transition-all duration-200',
    variant === 'list' ? 'flex items-center' : '',
    className,
  ].join(' ');

  return (
    <Card className={cardClasses} hoverable>
      <CardHeader>
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <CardTitle className="truncate">
              {decryptedContent ? decryptedContent.title : 'Encrypted Article'}
            </CardTitle>
            
            <div className="flex items-center gap-4 mt-2 text-sm text-text-secondary">
              <div className="flex items-center gap-1">
                <CalendarIcon className="h-4 w-4" />
                <span>{formatDate(article.createdAt)}</span>
              </div>
              
              {!isOwner && (
                <div className="flex items-center gap-1">
                  <UserIcon className="h-4 w-4" />
                  <span>{formatAddress(article.author)}</span>
                </div>
              )}
            </div>
          </div>

          {/* Access Level Badge */}
          <div className={`flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium ${accessConfig.bgColor} ${accessConfig.color}`}>
            {accessConfig.icon}
            {accessConfig.label}
          </div>
        </div>
      </CardHeader>

      <CardContent>
        {/* Category */}
        <div className="mb-4">
          <span className="inline-flex items-center px-2 py-1 rounded-md bg-surface text-xs font-medium text-text-secondary">
            {article.category}
          </span>
        </div>

        {/* Content Preview */}
        <div className="mb-4">
          {decryptedContent ? (
            <div>
              <p className="text-text-primary line-clamp-3">
                {decryptedContent.content}
              </p>
            </div>
          ) : (
            <div className="flex items-center gap-2 p-4 bg-surface rounded-md">
              <LockClosedIcon className="h-5 w-5 text-text-tertiary" />
              <span className="text-text-secondary">Content is encrypted</span>
            </div>
          )}
        </div>

        {/* Actions */}
        {showActions && (
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {showDecryptButton && !decryptedContent && (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={handleDecrypt}
                  isLoading={isDecrypting}
                  leftIcon={<EyeIcon className="h-4 w-4" />}
                >
                  {isDecrypting ? 'Decrypting...' : 'Decrypt'}
                </Button>
              )}

              {decryptedContent && onView && (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => onView(article)}
                  leftIcon={<EyeIcon className="h-4 w-4" />}
                >
                  View
                </Button>
              )}
            </div>

            {isOwner && (
              <div className="flex items-center gap-1">
                {onEdit && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => onEdit(article)}
                    leftIcon={<PencilIcon className="h-4 w-4" />}
                  >
                    Edit
                  </Button>
                )}

                <Button
                  size="sm"
                  variant="ghost"
                  onClick={handleDelete}
                  isLoading={isDeleting}
                  leftIcon={
                    showDeleteConfirm ? 
                      <ExclamationTriangleIcon className="h-4 w-4 text-error" /> : 
                      <TrashIcon className="h-4 w-4 text-error" />
                  }
                  className="text-error hover:bg-error/10"
                >
                  {showDeleteConfirm ? 'Confirm' : 'Delete'}
                </Button>

                {showDeleteConfirm && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setShowDeleteConfirm(false)}
                  >
                    Cancel
                  </Button>
                )}
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
