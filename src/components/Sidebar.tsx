'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Database, Wand2, Activity, Rocket, Settings, MessageCircle, Cpu, Zap, CheckCircle2, XCircle, Layout, Globe, Shield, BarChart3
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { motion } from 'framer-motion';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const LINKS = [
  { name: 'Dashboard', path: '/', icon: Activity, group: 'Platform' },
  { name: 'Inference Studio', path: '/chat', icon: MessageCircle, group: 'Laboratory' },
  { name: 'MLflow Tracking', path: '/mlflow', icon: BarChart3, group: 'Laboratory' },
  { name: 'Data Synthesis', path: '/generate', icon: Wand2, group: 'Pipeline' },
  { name: 'Data Validation', path: '/validate', icon: Database, group: 'Pipeline' },
  { name: 'Fine-tune Wizard', path: '/tune', icon: Cpu, group: 'Pipeline' },
  { name: 'Model Serving', path: '/deploy', icon: Rocket, group: 'Deploy' },
  { name: 'Settings', path: '/settings', icon: Settings, group: 'System' },
];

const SERVICE_DOTS = [
  { port: 4000, label: 'Core' },
  { port: 8001, label: 'Synth' },
  { port: 8002, label: 'Valid' },
  { port: 8003, label: 'Train' },
];

export default function Sidebar() {
  const pathname = usePathname();
  const [health, setHealth] = useState<Record<number, boolean>>({});

  const checkHealth = async () => {
    const results: Record<number, boolean> = {};
    await Promise.all(SERVICE_DOTS.map(async svc => {
      try {
        const res = await fetch(`http://localhost:${svc.port}/`, { mode: 'no-cors', signal: AbortSignal.timeout(2000) });
        results[svc.port] = true;
      } catch {
        results[svc.port] = false;
      }
    }));
    setHealth(results);
  };

  useEffect(() => {
    checkHealth();
    const iv = setInterval(checkHealth, 10000);
    return () => clearInterval(iv);
  }, []);

  const groups = ['Platform', 'Laboratory', 'Pipeline', 'Deploy', 'System'];

  return (
    <div className="hidden md:flex w-64 lg:w-72 border-r border-white/5 bg-[#050505] flex-col h-screen overflow-y-auto shrink-0 scrollbar-hide">
      
      {/* Branding */}
      <div className="p-8 pb-6">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center shadow-xl shadow-indigo-500/20 shrink-0">
            <Zap size={20} className="text-white fill-white" />
          </div>
          <div>
            <h1 className="text-xl font-black text-white tracking-tighter uppercase leading-none">SLMAAS</h1>
            <p className="text-xs text-zinc-500 font-bold uppercase tracking-[0.2em] mt-1">Production Studio</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-4 py-2 space-y-6">
        {groups.map(group => {
          const groupLinks = LINKS.filter(l => l.group === group);
          if (groupLinks.length === 0) return null;
          return (
            <div key={group} className="space-y-1">
              <p className="text-xs font-black text-zinc-600 uppercase tracking-[0.2em] px-4 mb-3 mt-4">{group}</p>
              <div className="space-y-0.5">
                {groupLinks.map((item) => {
                  const isActive = pathname === item.path || (item.path !== '/' && pathname.startsWith(item.path));
                  const Icon = item.icon;
                  return (
                    <Link key={item.name} href={item.path}>
                      <div className={cn(
                        'flex items-center gap-3 px-4 py-3 rounded-2xl transition-all text-sm font-bold tracking-wide group relative',
                        isActive
                          ? 'bg-white text-black shadow-lg shadow-white/5'
                          : 'text-zinc-600 hover:text-zinc-300 hover:bg-white/5'
                      )}>
                        {isActive && <motion.div layoutId="active-pill" className="absolute left-0 w-1 h-4 bg-indigo-500 rounded-full" />}
                        <Icon size={16} className={cn('transition-all', isActive ? 'text-black' : 'group-hover:scale-110')} />
                        <span className="flex-1 truncate">{item.name}</span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      {/* Footer Status Indicators */}
      <div className="p-6 mt-auto">
        <div className="bg-zinc-900/30 border border-white/5 rounded-3xl p-5 space-y-4">
           <div>
              <p className="text-[10px] sm:text-xs font-black text-zinc-500 uppercase tracking-widest mb-3">Service Grid</p>
              <div className="grid grid-cols-2 gap-y-3 gap-x-2">
                {SERVICE_DOTS.map(svc => (
                  <div key={svc.port} className="flex items-center gap-2 text-xs font-bold text-zinc-400">
                    <div className={cn(
                      'w-1.5 h-1.5 rounded-full shrink-0',
                      health[svc.port] ? 'bg-indigo-500 shadow-[0_0_8px_#6366f1]' : 'bg-zinc-800'
                    )} />
                    {svc.label}
                  </div>
                ))}
              </div>
           </div>
           
           <div className="pt-2 flex items-center justify-between border-t border-white/5">
              <div className="flex gap-2">
                 <Globe size={12} className="text-zinc-800" />
                 <Shield size={12} className="text-zinc-800" />
              </div>
              <span className="text-[10px] font-black text-zinc-600 uppercase tracking-widest">v2026.4.15</span>
           </div>
        </div>
      </div>
    </div>
  );
}
