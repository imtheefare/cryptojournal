'use client';

import React from 'react';
import { Sidebar } from '../../components/layout/Sidebar';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { 
  ShareIcon, 
  EyeIcon,
  DocumentTextIcon
} from '@heroicons/react/24/outline';

export default function SharedPage() {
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
              <h1 className="text-3xl font-bold text-text-primary">Shared with Me</h1>
              <p className="text-text-secondary mt-1">Articles others have shared with you</p>
            </div>
          </div>

          {/* Empty State */}
          <Card className="glass">
            <CardContent className="text-center py-16">
              <ShareIcon className="h-20 w-20 text-text-tertiary mx-auto mb-6" />
              <h3 className="text-2xl font-semibold text-text-primary mb-3">
                No shared articles yet
              </h3>
              <p className="text-text-secondary mb-8 max-w-md mx-auto">
                When someone shares an encrypted article with you, it will appear here. You'll be able to decrypt and read the content if you have permission.
              </p>
            </CardContent>
          </Card>

          {/* Info Section */}
          <Card className="glass">
            <CardHeader>
              <CardTitle>How It Works</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-start gap-4">
                  <div className="h-10 w-10 bg-primary/10 rounded-lg flex items-center justify-center flex-shrink-0">
                    <span className="text-primary font-bold">1</span>
                  </div>
                  <div>
                    <h4 className="font-semibold text-text-primary mb-1">
                      Someone Shares with You
                    </h4>
                    <p className="text-sm text-text-secondary">
                      The article author grants you read access to their encrypted content.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="h-10 w-10 bg-secondary/10 rounded-lg flex items-center justify-center flex-shrink-0">
                    <span className="text-secondary font-bold">2</span>
                  </div>
                  <div>
                    <h4 className="font-semibold text-text-primary mb-1">
                      Access Granted
                    </h4>
                    <p className="text-sm text-text-secondary">
                      You'll receive a notification and the article will appear in this list.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="h-10 w-10 bg-accent/10 rounded-lg flex items-center justify-center flex-shrink-0">
                    <span className="text-accent font-bold">3</span>
                  </div>
                  <div>
                    <h4 className="font-semibold text-text-primary mb-1">
                      Decrypt & Read
                    </h4>
                    <p className="text-sm text-text-secondary">
                      Click on the article to decrypt and view the content securely.
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
