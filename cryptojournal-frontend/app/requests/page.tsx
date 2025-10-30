'use client';

import React from 'react';
import { Sidebar } from '../../components/layout/Sidebar';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { 
  InboxIcon, 
  UserIcon,
  CheckCircleIcon,
  XCircleIcon
} from '@heroicons/react/24/outline';

export default function RequestsPage() {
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
              <h1 className="text-3xl font-bold text-text-primary">Access Requests</h1>
              <p className="text-text-secondary mt-1">Manage requests for your public articles</p>
            </div>
          </div>

          {/* Empty State */}
          <Card className="glass">
            <CardContent className="text-center py-16">
              <InboxIcon className="h-20 w-20 text-text-tertiary mx-auto mb-6" />
              <h3 className="text-2xl font-semibold text-text-primary mb-3">
                No requests yet
              </h3>
              <p className="text-text-secondary mb-8 max-w-md mx-auto">
                When readers request access to your public articles, you'll be able to approve or deny them here.
              </p>
            </CardContent>
          </Card>

          {/* Info Section */}
          <Card className="glass">
            <CardHeader>
              <CardTitle>Request Management</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                <div>
                  <div className="flex items-center gap-3 mb-4">
                    <UserIcon className="h-6 w-6 text-primary" />
                    <h4 className="font-semibold text-text-primary">
                      Pending Requests
                    </h4>
                  </div>
                  <p className="text-sm text-text-secondary mb-4">
                    Users who want to read your public articles will send access requests. Review them and decide whether to grant access.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 bg-green-50 dark:bg-green-950 rounded-lg border border-green-200 dark:border-green-800">
                    <div className="flex items-center gap-2 mb-2">
                      <CheckCircleIcon className="h-5 w-5 text-green-600" />
                      <h5 className="font-semibold text-green-900 dark:text-green-100">
                        Approve
                      </h5>
                    </div>
                    <p className="text-sm text-green-700 dark:text-green-300">
                      Grant access to the reader. They'll be able to decrypt and read the article.
                    </p>
                  </div>

                  <div className="p-4 bg-red-50 dark:bg-red-950 rounded-lg border border-red-200 dark:border-red-800">
                    <div className="flex items-center gap-2 mb-2">
                      <XCircleIcon className="h-5 w-5 text-red-600" />
                      <h5 className="font-semibold text-red-900 dark:text-red-100">
                        Deny
                      </h5>
                    </div>
                    <p className="text-sm text-red-700 dark:text-red-300">
                      Reject the request. The user won't be able to access the article.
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
