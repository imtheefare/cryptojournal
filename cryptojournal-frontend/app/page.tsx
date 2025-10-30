'use client';

import Link from 'next/link';
import { LockClosedIcon, ShieldCheckIcon, UsersIcon, DocumentTextIcon } from '@heroicons/react/24/outline';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Navbar } from '../components/layout/Navbar';

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5">
      {/* Navbar */}
      <Navbar />
      
      {/* Hero Section */}
      <div className="relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-6 py-24">
          <div className="text-center">
            {/* Logo */}
            <div className="flex justify-center mb-8">
              <div className="h-20 w-20 bg-gradient-to-br from-primary to-secondary rounded-2xl flex items-center justify-center shadow-lg">
                <LockClosedIcon className="h-12 w-12 text-white" />
              </div>
            </div>

            {/* Hero Text */}
            <h1 className="text-4xl md:text-6xl font-bold text-text-primary mb-6">
              <span className="bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
                CryptoJournal
              </span>
            </h1>
            
            <p className="text-xl md:text-2xl text-text-secondary mb-8 max-w-3xl mx-auto">
              Your private writing platform powered by fully homomorphic encryption. 
              Write, encrypt, and share your thoughts with complete privacy.
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center mb-16">
              <Link href="/dashboard">
                <Button size="lg" leftIcon={<DocumentTextIcon className="h-5 w-5" />}>
                  Start Writing
                </Button>
              </Link>
              
              <Button 
                variant="secondary" 
                size="lg"
                onClick={() => document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' })}
              >
                Learn More
              </Button>
            </div>
          </div>
        </div>

        {/* Background Decoration */}
        <div className="absolute inset-0 -z-10 overflow-hidden">
          <div className="absolute -top-40 -right-32 h-80 w-80 rounded-full bg-primary/10 blur-3xl" />
          <div className="absolute -bottom-40 -left-32 h-80 w-80 rounded-full bg-secondary/10 blur-3xl" />
        </div>
      </div>

      {/* Features Section */}
      <section id="features" className="py-24 bg-surface/30">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-text-primary mb-4">
              Why Choose CryptoJournal?
            </h2>
            <p className="text-lg text-text-secondary max-w-2xl mx-auto">
              Built on cutting-edge FHEVM technology to ensure your thoughts remain truly private
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Privacy First */}
            <Card className="text-center hoverable glass">
              <CardHeader>
                <div className="h-12 w-12 bg-primary/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <ShieldCheckIcon className="h-6 w-6 text-primary" />
                </div>
                <CardTitle>Privacy First</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-text-secondary">
                  Your articles are encrypted using fully homomorphic encryption. 
                  Even we can't read your content - only you and those you authorize.
                </p>
              </CardContent>
            </Card>

            {/* Controlled Sharing */}
            <Card className="text-center hoverable glass">
              <CardHeader>
                <div className="h-12 w-12 bg-secondary/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <UsersIcon className="h-6 w-6 text-secondary" />
                </div>
                <CardTitle>Controlled Sharing</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-text-secondary">
                  Share your writings with specific people or make them publicly accessible. 
                  You have complete control over who reads your content.
                </p>
              </CardContent>
            </Card>

            {/* Decentralized */}
            <Card className="text-center hoverable glass">
              <CardHeader>
                <div className="h-12 w-12 bg-accent/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <LockClosedIcon className="h-6 w-6 text-accent" />
                </div>
                <CardTitle>Truly Decentralized</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-text-secondary">
                  Built on blockchain technology. No central authority can access, 
                  censor, or delete your content. Your words, your ownership.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="py-24">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-text-primary mb-4">
              How It Works
            </h2>
            <p className="text-lg text-text-secondary">
              Three simple steps to start your private writing journey
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="text-center">
              <div className="h-16 w-16 bg-gradient-to-br from-primary to-primary/80 rounded-full flex items-center justify-center mx-auto mb-6 text-white text-xl font-bold shadow-lg">
                1
              </div>
              <h3 className="text-xl font-semibold text-text-primary mb-3">
                Connect Your Wallet
              </h3>
              <p className="text-text-secondary">
                Connect your Web3 wallet to get started. We support all major wallets 
                including MetaMask and WalletConnect.
              </p>
            </div>

            <div className="text-center">
              <div className="h-16 w-16 bg-gradient-to-br from-secondary to-secondary/80 rounded-full flex items-center justify-center mx-auto mb-6 text-white text-xl font-bold shadow-lg">
                2
              </div>
              <h3 className="text-xl font-semibold text-text-primary mb-3">
                Write & Encrypt
              </h3>
              <p className="text-text-secondary">
                Write your thoughts, ideas, or articles. They're automatically encrypted 
                using FHEVM before being stored on the blockchain.
              </p>
            </div>

            <div className="text-center">
              <div className="h-16 w-16 bg-gradient-to-br from-accent to-accent/80 rounded-full flex items-center justify-center mx-auto mb-6 text-white text-xl font-bold shadow-lg">
                3
              </div>
              <h3 className="text-xl font-semibold text-text-primary mb-3">
                Share Selectively
              </h3>
              <p className="text-text-secondary">
                Choose who can access your writings. Keep them private, share with 
                friends, or make them publicly available.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 bg-gradient-to-r from-primary/5 to-secondary/5">
        <div className="max-w-4xl mx-auto text-center px-6">
          <h2 className="text-3xl md:text-4xl font-bold text-text-primary mb-4">
            Ready to Start Writing Privately?
          </h2>
          <p className="text-lg text-text-secondary mb-8">
            Join the future of private digital communication
          </p>
          
          <Link href="/dashboard">
            <Button size="lg" leftIcon={<DocumentTextIcon className="h-5 w-5" />}>
              Get Started Now
            </Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 border-t border-glass-border">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex flex-col md:flex-row items-center justify-between">
            <div className="flex items-center gap-3 mb-4 md:mb-0">
              <div className="h-8 w-8 bg-gradient-to-br from-primary to-secondary rounded-lg flex items-center justify-center">
                <LockClosedIcon className="h-4 w-4 text-white" />
              </div>
              <span className="text-lg font-semibold text-text-primary">CryptoJournal</span>
            </div>
            
            <p className="text-text-secondary text-sm">
              © 2024 CryptoJournal. Powered by FHEVM Technology.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}