'use client';

import dynamic from 'next/dynamic';

// Dynamically import Hero3D to avoid SSR issues with Three.js
const Hero3D = dynamic(() => import('@/components/Hero3D'), {
  ssr: false,
  loading: () => (
    <div className="min-h-screen flex items-center justify-center bg-charcoal">
      <div className="text-center">
        <div className="w-16 h-16 border-4 border-gold border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
        <p className="text-gold text-lg">Loading Splitrust...</p>
      </div>
    </div>
  )
});

export default function Home() {
  return <Hero3D />;
}
