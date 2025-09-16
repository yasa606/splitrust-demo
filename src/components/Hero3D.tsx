'use client';

import { useRef, useMemo, useState, useEffect } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Points, PointMaterial, Text, OrbitControls } from '@react-three/drei';
import { motion } from 'framer-motion';
import * as THREE from 'three';
import * as random from 'maath/random/dist/maath-random.esm';
import { auth } from '@/lib/auth';
import { User } from '@/lib/database';

// Animated particles background
function ParticleField() {
  const ref = useRef<THREE.Points>(null);
  
  const [positions] = useMemo(() => {
    const positions = new Float32Array(5000 * 3);
    random.inSphere(positions, { radius: 8 });
    return [positions];
  }, []);

  useFrame((state, delta) => {
    if (ref.current) {
      ref.current.rotation.x -= delta / 10;
      ref.current.rotation.y -= delta / 15;
    }
  });

  return (
    <group rotation={[0, 0, Math.PI / 4]}>
      <Points ref={ref} positions={positions} stride={3} frustumCulled={false}>
        <PointMaterial
          transparent
          color="#D4AF37"
          size={0.005}
          sizeAttenuation={true}
          depthWrite={false}
          opacity={0.6}
        />
      </Points>
    </group>
  );
}

// Animated golden ring representing collateral lock
function CollateralRing() {
  const meshRef = useRef<THREE.Mesh>(null);
  
  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.rotation.z = state.clock.elapsedTime * 0.5;
      meshRef.current.scale.setScalar(1 + Math.sin(state.clock.elapsedTime * 2) * 0.1);
    }
  });

  return (
    <mesh ref={meshRef} position={[0, 0, 0]}>
      <torusGeometry args={[2, 0.1, 16, 100]} />
      <meshStandardMaterial 
        color="#D4AF37" 
        emissive="#D4AF37" 
        emissiveIntensity={0.2}
        metalness={0.8}
        roughness={0.2}
      />
    </mesh>
  );
}

// Trading data visualization cubes
function TradingCubes() {
  const groupRef = useRef<THREE.Group>(null);
  
  useFrame((state) => {
    if (groupRef.current) {
      groupRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.5) * 0.2;
    }
  });

  const cubes = useMemo(() => {
    const positions = [];
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2;
      const radius = 3;
      positions.push([
        Math.cos(angle) * radius,
        Math.sin(angle * 2) * 0.5,
        Math.sin(angle) * radius,
      ]);
    }
    return positions;
  }, []);

  return (
    <group ref={groupRef}>
      {cubes.map((position, index) => (
        <mesh key={index} position={position as [number, number, number]}>
          <boxGeometry args={[0.2, 0.2, 0.2]} />
          <meshStandardMaterial 
            color="#D4AF37" 
            emissive="#D4AF37" 
            emissiveIntensity={0.1}
            transparent
            opacity={0.7}
          />
        </mesh>
      ))}
    </group>
  );
}

// Main 3D scene
function Scene() {
  const { viewport } = useThree();
  
  return (
    <>
      <ambientLight intensity={0.2} />
      <pointLight position={[10, 10, 10]} color="#D4AF37" intensity={0.8} />
      <pointLight position={[-10, -10, -10]} color="#ffffff" intensity={0.3} />
      
      <ParticleField />
      <CollateralRing />
      <TradingCubes />
      
      <OrbitControls 
        enableZoom={false} 
        enablePan={false}
        autoRotate
        autoRotateSpeed={0.5}
        maxPolarAngle={Math.PI / 2}
        minPolarAngle={Math.PI / 2}
      />
    </>
  );
}

export default function Hero3D() {
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    const unsubscribe = auth.subscribe((currentUser) => {
      setUser(currentUser);
    });

    setUser(auth.getCurrentUser());
    return unsubscribe;
  }, []);

  return (
    <div className="relative min-h-screen flex items-center justify-center overflow-hidden">
      {/* 3D Background */}
      <div className="absolute inset-0 opacity-60">
        <Canvas
          camera={{ position: [0, 0, 8], fov: 50 }}
          gl={{ alpha: true, antialias: true }}
          dpr={[1, 2]}
        >
          <Scene />
        </Canvas>
      </div>
      
      {/* Content Overlay */}
      <div className="relative z-10 text-center px-4 max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.2 }}
          className="mb-8"
        >
          <h1 className="text-5xl md:text-7xl font-bold text-white mb-6">
            <span className="text-gold">Splitrust</span>
          </h1>
          <p className="text-xl md:text-2xl text-gray-light mb-4 max-w-3xl mx-auto">
            Secure. Transparent. Demo Trading.
          </p>
          <p className="text-lg text-gray-medium max-w-2xl mx-auto">
            Experience collateralized trading in a risk-free environment. 
            Lock collateral, open positions, and settle trades with complete transparency.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.8 }}
          className="flex flex-col sm:flex-row gap-4 justify-center items-center"
        >
          {user ? (
            // Show role-specific buttons for logged-in users
            <motion.button
              className="px-8 py-4 bg-gradient-to-r from-gold to-gold-light text-charcoal rounded-lg text-lg font-semibold hover:from-gold-light hover:to-gold transition-all duration-300 shadow-lg hover:shadow-gold/25 min-w-[200px]"
              whileHover={{ 
                scale: 1.05, 
                boxShadow: "0 10px 30px rgba(212, 175, 55, 0.4)" 
              }}
              whileTap={{ scale: 0.95 }}
              onClick={() => {
                if (user.role === 'investor') {
                  window.location.href = '/investors';
                } else if (user.role === 'trader') {
                  window.location.href = '/platform';
                } else if (user.role === 'admin') {
                  window.location.href = '/admin';
                }
              }}
            >
              {user.role === 'investor' ? 'Find Traders' : 
               user.role === 'trader' ? 'Open Trading Platform' : 
               'Admin Dashboard'}
            </motion.button>
          ) : (
            // Show login options for non-authenticated users
            <>
              <motion.button
                className="px-8 py-4 bg-gradient-to-r from-gold to-gold-light text-charcoal rounded-lg text-lg font-semibold hover:from-gold-light hover:to-gold transition-all duration-300 shadow-lg hover:shadow-gold/25 min-w-[200px]"
                whileHover={{ 
                  scale: 1.05, 
                  boxShadow: "0 10px 30px rgba(212, 175, 55, 0.4)" 
                }}
                whileTap={{ scale: 0.95 }}
                onClick={() => window.location.href = '/platform'}
              >
                Open Demo Platform
              </motion.button>
              
              <motion.button
                className="px-8 py-4 bg-transparent border-2 border-gold text-gold rounded-lg text-lg font-semibold hover:bg-gold hover:text-charcoal transition-all duration-300 min-w-[200px]"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => {
                  // Redirect to investors page  
                  window.location.href = '/investors';
                }}
              >
                Login as Investor
              </motion.button>
              
              <motion.button
                className="px-8 py-4 bg-transparent border-2 border-white text-white rounded-lg text-lg font-semibold hover:bg-white hover:text-charcoal transition-all duration-300 min-w-[200px]"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => {
                  // Redirect to platform
                  window.location.href = '/platform';
                }}
              >
                Login as Trader
              </motion.button>
            </>
          )}
        </motion.div>

        {/* Feature highlights */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1, delay: 1.2 }}
          className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-8 max-w-4xl mx-auto"
        >
          <motion.div 
            className="text-center p-6 bg-charcoal-light/50 backdrop-blur-sm rounded-lg border border-gold/20"
            whileHover={{ scale: 1.02, borderColor: "rgba(212, 175, 55, 0.4)" }}
          >
            <div className="w-12 h-12 bg-gradient-to-br from-gold to-gold-light rounded-lg mx-auto mb-4 flex items-center justify-center">
              <span className="text-charcoal font-bold text-xl">🔒</span>
            </div>
            <h3 className="text-xl font-semibold text-gold mb-2">Collateral Lock</h3>
            <p className="text-gray-light text-sm">
              Secure your trades with transparent collateral requirements and automatic locking mechanisms.
            </p>
          </motion.div>

          <motion.div 
            className="text-center p-6 bg-charcoal-light/50 backdrop-blur-sm rounded-lg border border-gold/20"
            whileHover={{ scale: 1.02, borderColor: "rgba(212, 175, 55, 0.4)" }}
          >
            <div className="w-12 h-12 bg-gradient-to-br from-gold to-gold-light rounded-lg mx-auto mb-4 flex items-center justify-center">
              <span className="text-charcoal font-bold text-xl">⚡</span>
            </div>
            <h3 className="text-xl font-semibold text-gold mb-2">Instant Matching</h3>
            <p className="text-gray-light text-sm">
              Experience fast trade matching with our simulated order book and settlement engine.
            </p>
          </motion.div>

          <motion.div 
            className="text-center p-6 bg-charcoal-light/50 backdrop-blur-sm rounded-lg border border-gold/20"
            whileHover={{ scale: 1.02, borderColor: "rgba(212, 175, 55, 0.4)" }}
          >
            <div className="w-12 h-12 bg-gradient-to-br from-gold to-gold-light rounded-lg mx-auto mb-4 flex items-center justify-center">
              <span className="text-charcoal font-bold text-xl">📊</span>
            </div>
            <h3 className="text-xl font-semibold text-gold mb-2">Full Transparency</h3>
            <p className="text-gray-light text-sm">
              Track all your trades, collateral, and settlements with complete visibility and control.
            </p>
          </motion.div>
        </motion.div>

        {/* Our Mission */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 1.6 }}
          className="mt-20 max-w-4xl mx-auto"
        >
          <h2 className="text-3xl font-bold text-gold mb-6 text-center">Our Mission</h2>
          <p className="text-lg text-gray-light text-center leading-relaxed mb-16">
            At SpliTrust, our mission is to create a fair, transparent, and secure ecosystem where traders gain access to capital and investors gain access to skilled trading opportunities — with risks and rewards shared responsibly.
          </p>
        </motion.div>

        {/* Our Vision */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 1.8 }}
          className="max-w-4xl mx-auto mb-16"
        >
          <h2 className="text-3xl font-bold text-gold mb-6 text-center">Our Vision</h2>
          <p className="text-lg text-gray-light text-center leading-relaxed">
            We envision becoming the world's most trusted profit-sharing trading platform, empowering individuals across the globe to collaborate, grow wealth together, and build confidence in decentralized finance.
          </p>
        </motion.div>

        {/* Our Plan */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 2.0 }}
          className="max-w-5xl mx-auto mb-16"
        >
          <h2 className="text-3xl font-bold text-gold mb-8 text-center">Our Plan</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <motion.div 
              className="p-6 bg-charcoal-light/50 backdrop-blur-sm rounded-lg border border-gold/20"
              whileHover={{ scale: 1.02, borderColor: "rgba(212, 175, 55, 0.4)" }}
            >
              <div className="text-center">
                <div className="w-12 h-12 bg-gradient-to-br from-gold to-gold-light rounded-lg mx-auto mb-4 flex items-center justify-center">
                  <span className="text-charcoal font-bold text-lg">1</span>
                </div>
                <h3 className="text-xl font-semibold text-gold mb-2">Phase 1 (Now)</h3>
                <p className="text-gray-light text-sm">
                  Demo launch — showcase how the platform works, gather community feedback.
                </p>
              </div>
            </motion.div>

            <motion.div 
              className="p-6 bg-charcoal-light/50 backdrop-blur-sm rounded-lg border border-gold/20"
              whileHover={{ scale: 1.02, borderColor: "rgba(212, 175, 55, 0.4)" }}
            >
              <div className="text-center">
                <div className="w-12 h-12 bg-gradient-to-br from-gold to-gold-light rounded-lg mx-auto mb-4 flex items-center justify-center">
                  <span className="text-charcoal font-bold text-lg">2</span>
                </div>
                <h3 className="text-xl font-semibold text-gold mb-2">Phase 2 (Q1 2026)</h3>
                <p className="text-gray-light text-sm">
                  MVP release with live trading, smart contract-based collateral handling, and secure wallets.
                </p>
              </div>
            </motion.div>

            <motion.div 
              className="p-6 bg-charcoal-light/50 backdrop-blur-sm rounded-lg border border-gold/20"
              whileHover={{ scale: 1.02, borderColor: "rgba(212, 175, 55, 0.4)" }}
            >
              <div className="text-center">
                <div className="w-12 h-12 bg-gradient-to-br from-gold to-gold-light rounded-lg mx-auto mb-4 flex items-center justify-center">
                  <span className="text-charcoal font-bold text-lg">3</span>
                </div>
                <h3 className="text-xl font-semibold text-gold mb-2">Phase 3 (Q3 2026)</h3>
                <p className="text-gray-light text-sm">
                  Public launch with scalable infrastructure, global investor access, and regulatory compliance.
                </p>
              </div>
            </motion.div>
          </div>
        </motion.div>

        {/* Launch Dates */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 2.2 }}
          className="max-w-3xl mx-auto mb-16"
        >
          <h2 className="text-3xl font-bold text-gold mb-8 text-center">Launch Dates</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-6 bg-gradient-to-br from-gold/20 to-gold-light/20 backdrop-blur-sm rounded-lg border border-gold/30 text-center">
              <div className="text-2xl mb-2">📅</div>
              <h3 className="text-lg font-semibold text-gold mb-1">Public Demo Launch</h3>
              <p className="text-xl font-bold text-white">December 2025</p>
            </div>
            <div className="p-6 bg-gradient-to-br from-gold/20 to-gold-light/20 backdrop-blur-sm rounded-lg border border-gold/30 text-center">
              <div className="text-2xl mb-2">📅</div>
              <h3 className="text-lg font-semibold text-gold mb-1">MVP Target</h3>
              <p className="text-xl font-bold text-white">Q1 2026</p>
            </div>
          </div>
        </motion.div>

        {/* Core Features in Demo */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 2.4 }}
          className="max-w-5xl mx-auto mb-16"
        >
          <h2 className="text-3xl font-bold text-gold mb-8 text-center">Core Features in Demo</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <motion.div 
              className="p-6 bg-charcoal-light/50 backdrop-blur-sm rounded-lg border border-gold/20 text-center"
              whileHover={{ scale: 1.02, borderColor: "rgba(212, 175, 55, 0.4)" }}
            >
              <div className="w-12 h-12 bg-gradient-to-br from-gold to-gold-light rounded-lg mx-auto mb-4 flex items-center justify-center">
                <span className="text-charcoal font-bold text-xl">👥</span>
              </div>
              <h3 className="text-lg font-semibold text-gold mb-2">Dual Dashboards</h3>
              <p className="text-gray-light text-sm">
                Investor & Trader dashboards with profit/loss sharing logic
              </p>
            </motion.div>

            <motion.div 
              className="p-6 bg-charcoal-light/50 backdrop-blur-sm rounded-lg border border-gold/20 text-center"
              whileHover={{ scale: 1.02, borderColor: "rgba(212, 175, 55, 0.4)" }}
            >
              <div className="w-12 h-12 bg-gradient-to-br from-gold to-gold-light rounded-lg mx-auto mb-4 flex items-center justify-center">
                <span className="text-charcoal font-bold text-xl">🛡️</span>
              </div>
              <h3 className="text-lg font-semibold text-gold mb-2">Risk Management</h3>
              <p className="text-gray-light text-sm">
                Collateral handling & transparent risk management
              </p>
            </motion.div>

            <motion.div 
              className="p-6 bg-charcoal-light/50 backdrop-blur-sm rounded-lg border border-gold/20 text-center"
              whileHover={{ scale: 1.02, borderColor: "rgba(212, 175, 55, 0.4)" }}
            >
              <div className="w-12 h-12 bg-gradient-to-br from-gold to-gold-light rounded-lg mx-auto mb-4 flex items-center justify-center">
                <span className="text-charcoal font-bold text-xl">⚙️</span>
              </div>
              <h3 className="text-lg font-semibold text-gold mb-2">Admin Control</h3>
              <p className="text-gray-light text-sm">
                Admin control panel for monitoring platform flows
              </p>
            </motion.div>

            <motion.div 
              className="p-6 bg-charcoal-light/50 backdrop-blur-sm rounded-lg border border-gold/20 text-center"
              whileHover={{ scale: 1.02, borderColor: "rgba(212, 175, 55, 0.4)" }}
            >
              <div className="w-12 h-12 bg-gradient-to-br from-gold to-gold-light rounded-lg mx-auto mb-4 flex items-center justify-center">
                <span className="text-charcoal font-bold text-xl">💰</span>
              </div>
              <h3 className="text-lg font-semibold text-gold mb-2">Demo Trading</h3>
              <p className="text-gray-light text-sm">
                Fake deposits & withdrawals for testing
              </p>
            </motion.div>

            <motion.div 
              className="p-6 bg-charcoal-light/50 backdrop-blur-sm rounded-lg border border-gold/20 text-center"
              whileHover={{ scale: 1.02, borderColor: "rgba(212, 175, 55, 0.4)" }}
            >
              <div className="w-12 h-12 bg-gradient-to-br from-gold to-gold-light rounded-lg mx-auto mb-4 flex items-center justify-center">
                <span className="text-charcoal font-bold text-xl">✨</span>
              </div>
              <h3 className="text-lg font-semibold text-gold mb-2">3D Experience</h3>
              <p className="text-gray-light text-sm">
                3D animations + motion UI for engaging experience
              </p>
            </motion.div>
          </div>
        </motion.div>

        {/* Why SpliTrust */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 2.6 }}
          className="max-w-4xl mx-auto mb-16"
        >
          <h2 className="text-3xl font-bold text-gold mb-8 text-center">Why SpliTrust?</h2>
          <div className="space-y-4">
            {[
              "Transparent profit & loss distribution",
              "Risk-sharing through collateral handling",
              "Empower traders to access more capital",
              "Give investors exposure to skilled traders",
              "Built for fairness, security, and trust"
            ].map((feature, index) => (
              <motion.div
                key={index}
                className="flex items-center p-4 bg-charcoal-light/30 backdrop-blur-sm rounded-lg border border-gold/10"
                whileHover={{ borderColor: "rgba(212, 175, 55, 0.3)", backgroundColor: "rgba(30, 30, 30, 0.5)" }}
              >
                <div className="w-6 h-6 bg-gradient-to-br from-gold to-gold-light rounded-full flex items-center justify-center mr-4 flex-shrink-0">
                  <span className="text-charcoal font-bold text-sm">✓</span>
                </div>
                <p className="text-gray-light text-lg">{feature}</p>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* Demo disclaimer */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1, delay: 2.8 }}
          className="mt-12 p-4 bg-gold/10 border border-gold/30 rounded-lg max-w-2xl mx-auto"
        >
          <p className="text-gold text-sm">
            <span className="font-semibold">⚠️ Demo Environment:</span> This platform uses simulated funds and markets for demonstration purposes only. No real money or assets are involved.
          </p>
        </motion.div>
      </div>
    </div>
  );
}