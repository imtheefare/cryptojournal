'use client';

import React from 'react';
import { XMarkIcon } from '@heroicons/react/24/outline';

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}

export const Modal: React.FC<ModalProps> = ({ isOpen, onClose, title, children }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/60 backdrop-blur-md animate-in fade-in duration-200"
        onClick={onClose}
      />
      
      {/* Modal Container */}
      <div className="relative w-full max-w-3xl max-h-[90vh] animate-in zoom-in-95 slide-in-from-bottom-4 duration-300">
        <div className="bg-gradient-to-br from-surface via-surface-elevated to-surface rounded-2xl shadow-2xl border border-glass-border overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-primary/10 via-secondary/10 to-accent/10 border-b border-glass-border px-6 py-4 flex items-center justify-between">
            <h2 className="text-xl font-bold text-text-primary">{title}</h2>
            <button
              onClick={onClose}
              className="p-2 hover:bg-surface-elevated rounded-lg transition-colors text-text-secondary hover:text-text-primary"
            >
              <XMarkIcon className="h-6 w-6" />
            </button>
          </div>
          
          {/* Content */}
          <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)] custom-scrollbar">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
};

