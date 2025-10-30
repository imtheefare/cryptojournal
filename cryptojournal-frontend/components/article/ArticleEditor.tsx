import React, { useState } from 'react';
import { useCryptoJournal, AccessLevel, CreateArticleData } from '../../hooks/useCryptoJournal';
import { Input } from '../ui/Input';
import { Textarea } from '../ui/Textarea';
import { Select } from '../ui/Select';
import { Button } from '../ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import { 
  PencilIcon, 
  LockClosedIcon, 
  UserGroupIcon, 
  GlobeAltIcon,
  ExclamationTriangleIcon 
} from '@heroicons/react/24/outline';

interface ArticleEditorProps {
  onSuccess?: (articleId: string) => void;
  onCancel?: () => void;
  initialData?: Partial<CreateArticleData>;
}

const ACCESS_LEVEL_OPTIONS = [
  {
    value: AccessLevel.Private,
    label: 'Private',
    description: 'Only you can read this article',
    icon: <LockClosedIcon className="h-4 w-4" />,
  },
  {
    value: AccessLevel.Friends,
    label: 'Friends',
    description: 'Only people you grant access can read',
    icon: <UserGroupIcon className="h-4 w-4" />,
  },
  {
    value: AccessLevel.Public,
    label: 'Public',
    description: 'Anyone can request access to read',
    icon: <GlobeAltIcon className="h-4 w-4" />,
  },
];

const CATEGORY_OPTIONS = [
  { value: 'personal', label: 'Personal' },
  { value: 'work', label: 'Work' },
  { value: 'thoughts', label: 'Thoughts' },
  { value: 'ideas', label: 'Ideas' },
  { value: 'diary', label: 'Diary' },
  { value: 'notes', label: 'Notes' },
  { value: 'other', label: 'Other' },
];

export function ArticleEditor({ onSuccess, onCancel, initialData }: ArticleEditorProps) {
  const { createArticle, isSubmitting, canCreateArticle, error } = useCryptoJournal();
  
  const [formData, setFormData] = useState<CreateArticleData>({
    title: initialData?.title || '',
    content: initialData?.content || '',
    category: initialData?.category || '',
    accessLevel: initialData?.accessLevel ?? AccessLevel.Private,
  });

  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const handleChange = (field: keyof CreateArticleData) => (
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const value = field === 'accessLevel' ? parseInt(event.target.value) : event.target.value;
    setFormData(prev => ({ ...prev, [field]: value }));
    
    // Clear error when user starts typing
    if (formErrors[field]) {
      setFormErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (!formData.title.trim()) {
      errors.title = 'Title is required';
    } else if (formData.title.length > 64) {
      errors.title = 'Title must be 64 characters or less';
    }

    if (!formData.content.trim()) {
      errors.content = 'Content is required';
    } else if (formData.content.length > 512) {
      errors.content = 'Content must be 512 characters or less';
    }

    if (!formData.category) {
      errors.category = 'Category is required';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!validateForm() || !canCreateArticle) {
      return;
    }

    try {
      const articleId = await createArticle(formData);
      
      if (articleId) {
        console.log('Article created successfully:', articleId);
        onSuccess?.(articleId);
        
        // Reset form
        setFormData({
          title: '',
          content: '',
          category: '',
          accessLevel: AccessLevel.Private,
        });
      }
    } catch (error) {
      console.error('Failed to create article:', error);
    }
  };

  const selectedAccessLevel = ACCESS_LEVEL_OPTIONS.find(
    option => option.value === formData.accessLevel
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">
          <div className="flex items-center gap-2">
            <PencilIcon className="h-5 w-5" />
            Create New Article
          </div>
        </CardTitle>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Connection Status */}
          {!canCreateArticle && (
            <div className="p-4 bg-warning/10 border border-warning/20 rounded-md">
              <div className="flex items-center gap-2 text-warning">
                <ExclamationTriangleIcon className="h-5 w-5" />
                <span className="font-medium">Wallet Connection Required</span>
              </div>
              <p className="text-sm text-text-secondary mt-1">
                Please connect your wallet and ensure FHEVM is ready to create encrypted articles.
              </p>
            </div>
          )}

          {/* Error Display */}
          {error && (
            <div className="p-4 bg-error/10 border border-error/20 rounded-md">
              <div className="flex items-center gap-2 text-error">
                <ExclamationTriangleIcon className="h-5 w-5" />
                <span className="font-medium">Error</span>
              </div>
              <p className="text-sm text-error mt-1">{error.message}</p>
            </div>
          )}

          {/* Title Input */}
          <Input
            label="Title"
            placeholder="Enter your article title..."
            value={formData.title}
            onChange={handleChange('title')}
            error={formErrors.title}
            helperText={`${formData.title.length}/64 characters`}
            maxLength={64}
            required
          />

          {/* Content Textarea */}
          <Textarea
            label="Content"
            placeholder="Write your thoughts here..."
            value={formData.content}
            onChange={handleChange('content')}
            error={formErrors.content}
            helperText={`${formData.content.length}/512 characters`}
            maxLength={512}
            rows={8}
            required
          />

          {/* Category Selection */}
          <Select
            label="Category"
            placeholder="Select a category"
            value={formData.category}
            onChange={handleChange('category')}
            error={formErrors.category}
            options={CATEGORY_OPTIONS}
            required
          />

          {/* Access Level Selection */}
          <div>
            <label className="block text-sm font-medium text-text-primary mb-3">
              Access Level
            </label>
            
            <div className="space-y-3">
              {ACCESS_LEVEL_OPTIONS.map((option) => (
                <label
                  key={option.value}
                  className="flex items-start gap-3 p-4 glass backdrop-blur-sm border border-glass-border rounded-md cursor-pointer hover:bg-glass transition-colors"
                >
                  <input
                    type="radio"
                    name="accessLevel"
                    value={option.value}
                    checked={formData.accessLevel === option.value}
                    onChange={handleChange('accessLevel')}
                    className="mt-1 text-primary focus:ring-primary focus:ring-offset-0"
                  />
                  
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      {option.icon}
                      <span className="font-medium text-text-primary">
                        {option.label}
                      </span>
                    </div>
                    <p className="text-sm text-text-secondary">
                      {option.description}
                    </p>
                  </div>
                </label>
              ))}
            </div>
          </div>

          {/* Submit Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t border-glass-border">
            {onCancel && (
              <Button
                type="button"
                variant="ghost"
                onClick={onCancel}
              >
                Cancel
              </Button>
            )}
            
            <Button
              type="submit"
              isLoading={isSubmitting}
              disabled={!canCreateArticle}
              leftIcon={<PencilIcon className="h-4 w-4" />}
            >
              {isSubmitting ? 'Creating...' : 'Create Article'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
