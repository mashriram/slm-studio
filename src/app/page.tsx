'use client';
import React, { useState, useEffect } from 'react';
import { 
  Activity, 
  Cpu, 
  Database, 
  Zap, 
  Layout, 
  BarChart3, 
  ShieldCheck, 
  ArrowRight, 
  Wand2, 
  MessageCircle, 
  Gauge, 
  Server,
  Cloud,
  Terminal,
  FileText,
  Loader2,
  RefreshCw,
  Plus
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const BACKEND_API = 'http://localhost:4000/system/hardware';
const SERVICE_PORTS = {
  'Backend': 4000,
  'Data Gen': 8001,
  'Validation': 8002,
  'Lightning': 8003,
  'MLflow': 5000
};

export default function Home() {
  const [hardware, setHardware] = useState<any>(null);
  const [health, setHealth] = useState<Record<string, 'online' | 'offline' | 'checking'>>({
     'Backend': 'checking',
     'Data Gen': 'checking',
     'Validation': 'checking',
     'Lightning': 'checking',
     'MLflow': 'checking'
  });
  const [loading, setLoading] = useState(true);
  const [logsExpanded, setLogsExpanded] = useState(false);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [serving, setServing] = useState(false);

  const fetchAuditLogs = async () => {
    try {
      const res = await fetch('http://localhost:4000/system/audit');
      const data = await res.json();
      setAuditLogs(data);
    } catch {}
  };

  const handleInstantServe = async () => {
    setServing(true);
    try {
      const res = await fetch('http://localhost:4000/system/serve-latest', { method: 'POST' });
      const data = await res.json();
      if (data.status === 'provisioning') {
        alert(`Provisioning ${data.model} for instant serving...`);
        fetchAuditLogs();
      }
    } catch (e: any) {
      alert(`Error: ${e.message || 'Failed to trigger serve. Ensure you have a completed run.'}`);
    } finally {
      setServing(false);
    }
  };

  const checkHealth = async () => {
    const results: any = {};
    for (const [name, port] of Object.entries(SERVICE_PORTS)) {
      try {
        await fetch(`http://localhost:${port}/`, { mode: 'no-cors', signal: AbortSignal.timeout(2000) });
        results[name] = 'online';
      } catch {
        results[name] = 'offline';
      }
    }
    setHealth(results);
  };

  useEffect(() => {
    fetch(BACKEND_API)
      .then(r => r.json())
      .then(data => setHardware(data))
      .catch(() => {})
      .finally(() => setLoading(false));

    checkHealth();
    fetchAuditLogs();
    const interval = setInterval(() => {
      checkHealth();
      fetchAuditLogs();
    }, 10000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex flex-col h-full bg-[#020202] text-white overflow-hidden p-10 font-sans">
      
      {/* Header Overview */}
      <div className="flex items-end justify-between mb-12 shrink-0">
         <div className="space-y-2">
            <div className="flex items-center gap-3">
               <h1 className="text-4xl md:text-5xl font-black tracking-tight text-white">SLMAAS Studio</h1>
               <div className="px-3 py-1 bg-indigo-600/10 border border-indigo-500/20 text-indigo-400 font-black text-xs uppercase tracking-widest rounded-full hidden sm:block">v2026.4 Production</div>
            </div>
            <p className="text-zinc-500 font-medium text-lg">Next-gen orchestration kernel for Small Language Model synthesis & tuning.</p>
         </div>
         
         <div className="flex gap-4">
            <button onClick={checkHealth} className="w-12 h-12 rounded-2xl bg-zinc-900 border border-white/5 flex items-center justify-center hover:bg-zinc-800 transition-all text-zinc-600 hover:text-white">
               <RefreshCw size={18} />
            </button>
            <button 
              onClick={handleInstantServe} 
              disabled={serving}
              className="px-8 py-3 bg-white text-black font-black text-sm uppercase tracking-widest rounded-2xl hover:bg-zinc-200 transition-all shadow-[0_0_20px_rgba(255,255,255,0.2)] disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
               {serving && <Loader2 size={16} className="animate-spin text-black" />}
               {serving ? 'Provisioning...' : 'Instant Serve'}
            </button>
         </div>
      </div>

      <div className="flex-1 min-h-0 flex flex-col xl:flex-row gap-8 overflow-y-auto xl:overflow-hidden pb-8 xl:pb-0">
         <div className="flex-1 flex flex-col gap-8 min-h-0 xl:overflow-y-auto scrollbar-hide">
            
            {/* Health & Hardware Matrix */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 shrink-0">
               <div className="bg-zinc-900/40 border border-white/5 rounded-[40px] p-8 backdrop-blur-xl shadow-2xl space-y-6">
                  <h3 className="text-xs font-black text-zinc-600 uppercase tracking-[0.3em] flex items-center gap-2">
                     <Server size={16} className="text-emerald-400" /> Infrastructure Health
                  </h3>
                  <div className="space-y-4">
                     {Object.entries(health).map(([name, status]) => (
                        <div key={name} className="flex items-center justify-between group">
                           <div className="flex items-center gap-3">
                              <div className={`w-2 h-2 rounded-full ${status === 'online' ? 'bg-emerald-500 shadow-[0_0_10px_#10b981]' : status === 'offline' ? 'bg-red-500 shadow-[0_0_10px_#ef4444]' : 'bg-zinc-700 animate-pulse'}`} />
                              <span className="text-sm font-bold text-zinc-300 group-hover:text-white transition-colors">{name}</span>
                           </div>
                           <span className={`text-xs font-black uppercase tracking-widest ${status === 'online' ? 'text-emerald-500/50' : 'text-red-500/50'}`}>{status}</span>
                        </div>
                     ))}
                  </div>
               </div>

               <div className="bg-zinc-900/40 border border-white/5 rounded-[40px] p-8 backdrop-blur-xl shadow-2xl space-y-6">
                  <h3 className="text-xs font-black text-zinc-600 uppercase tracking-[0.3em] flex items-center gap-2">
                     <Cpu size={16} className="text-indigo-400" /> Compute Analytics
                  </h3>
                  {loading ? (
                    <div className="h-32 flex items-center justify-center"><Loader2 size={24} className="animate-spin text-indigo-500" /></div>
                  ) : (
                    <div className="space-y-6">
                       <div className="space-y-2">
                          <p className="text-xs font-black text-zinc-600 uppercase tracking-widest">Active Engine</p>
                          <p className="text-xl font-black text-white">{hardware?.computeEngine || 'Detecting...'}</p>
                       </div>
                       <div className="space-y-2">
                          <p className="text-xs font-black text-zinc-600 uppercase tracking-widest">VRAM Pipeline</p>
                          <p className="text-xl font-black text-white">{hardware?.vramCacheGigabytes || 'N/A'}</p>
                       </div>
                       <div className="flex gap-4 pt-2">
                          <div className="flex-1 h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                             <div className="w-[0%] h-full bg-indigo-500" />
                          </div>
                          <span className="text-xs font-bold text-zinc-600">--% UTIL</span>
                       </div>
                    </div>
                  )}
               </div>

               <div className="bg-zinc-900/40 border border-white/5 rounded-[40px] p-8 backdrop-blur-xl shadow-2xl space-y-6">
                  <h3 className="text-xs font-black text-zinc-600 uppercase tracking-[0.3em] flex items-center gap-2">
                     <Activity size={16} className="text-amber-400" /> Active Throughput
                  </h3>
                  <div className="space-y-4">
                     <div className="flex items-center justify-between bg-black/40 p-4 rounded-2xl border border-white/5">
                        <div className="flex items-center gap-3">
                           <Zap size={16} className="text-amber-500" />
                           <span className="text-xs font-bold text-zinc-300">Tokens / Sec</span>
                        </div>
                        <span className="text-lg font-black text-white">{hardware?.tokensPerSec || '--'}</span>
                     </div>
                     <div className="flex items-center justify-between bg-black/40 p-4 rounded-2xl border border-white/5">
                        <div className="flex items-center gap-3">
                           <Database size={16} className="text-orange-500" />
                           <span className="text-xs font-bold text-zinc-300">Dataset Shards</span>
                        </div>
                        <span className="text-lg font-black text-white">{hardware?.datasetShards || '--'}</span>
                     </div>
                  </div>
               </div>
            </div>

            {/* Application Stages Quick Actions */}
            <h3 className="text-xs font-black text-zinc-700 uppercase tracking-[0.3em] mt-4 ml-4">Operational Studios</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 shrink-0">
               {[
                 { title: 'Synthesis', desc: 'Vector-grounded data generation', icon: <Wand2 />, color: 'from-cyan-600 to-blue-600', link: '/generate' },
                 { title: 'Validation', desc: '360° dataset quality rating', icon: <Gauge />, color: 'from-amber-600 to-orange-600', link: '/validate' },
                 { title: 'Tuning', desc: 'Lightning LoRA fine-tuning', icon: <Zap />, color: 'from-indigo-600 to-purple-600', link: '/tune' },
                 { title: 'Inference', desc: 'Real-time model playground', icon: <MessageCircle />, color: 'from-emerald-600 to-teal-600', link: '/chat' },
               ].map((item, i) => (
                 <a key={i} href={item.link} className="flex flex-col justify-between bg-zinc-900 border border-white/5 rounded-[40px] p-8 hover:border-white/10 hover:shadow-2xl transition-all group">
                    <div className={`w-14 h-14 rounded-2xl bg-gradient-to-tr ${item.color} flex items-center justify-center text-white shadow-lg`}>
                       {item.icon}
                    </div>
                    <div className="mt-8">
                       <h4 className="text-xl font-black text-white mb-1">{item.title}</h4>
                       <p className="text-xs text-zinc-600 font-medium leading-relaxed">{item.desc}</p>
                    </div>
                    <div className="mt-6 flex items-center justify-between">
                       <span className="text-[10px] font-black text-zinc-800 uppercase tracking-[0.2em]">Open Studio</span>
                       <ArrowRight size={16} className="text-zinc-800 group-hover:text-white transition-all transform group-hover:translate-x-1" />
                    </div>
                 </a>
               ))}
            </div>

            {/* MLflow Embed or Recent Jobs */}
            <div className="bg-zinc-900/40 border border-white/5 rounded-[48px] overflow-hidden shadow-2xl h-[400px] shrink-0 flex flex-col">
               <div className="px-10 py-6 border-b border-white/5 flex items-center justify-between bg-black/40">
                  <div className="flex items-center gap-3">
                     <BarChart3 size={20} className="text-indigo-400" />
                     <h3 className="text-sm font-black text-white uppercase tracking-[0.2em]">Experiment Intelligence (MLflow)</h3>
                  </div>
                  <div className="flex gap-2">
                     <div className="w-2.5 h-2.5 rounded-full bg-red-400" />
                     <div className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                     <div className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                  </div>
               </div>
               <iframe src="http://localhost:5000" className="flex-1 w-full bg-white opacity-85 grayscale hover:grayscale-0 transition-all duration-700" />
            </div>

         </div>

         {/* Sidebar Stats */}
         <div className="w-full xl:w-96 shrink-0 flex flex-col gap-6">
            <div className="bg-gradient-to-br from-indigo-900/20 to-purple-900/20 border border-indigo-500/20 rounded-[40px] p-10 backdrop-blur-xl shadow-2xl relative overflow-hidden flex-1 flex flex-col justify-between">
               <div className="absolute top-0 right-0 -translate-y-1/4 translate-x-1/4 w-64 h-64 bg-indigo-500/20 rounded-full blur-[100px]" />
               
               <div>
                  <h3 className="text-xs font-black text-indigo-400 uppercase tracking-[0.3em] mb-10 flex items-center gap-2">
                     <ShieldCheck size={18} /> Orchestration Core
                  </h3>
                  <div className="space-y-10">
                     <div className="flex gap-6">
                        <div className="p-4 bg-black/40 rounded-3xl border border-white/5"><Terminal size={24} className="text-indigo-500" /></div>
                        <div>
                           <p className="text-xs font-black text-zinc-500 uppercase tracking-widest mb-1">Local Model Engine</p>
                           <p className="text-xl md:text-2xl font-black text-white">LitServe Active</p>
                           <p className="text-sm text-zinc-500 font-medium mt-1">Multi-port mapping enabled</p>
                        </div>
                     </div>
                     <div className="flex gap-6">
                        <div className="p-4 bg-black/40 rounded-3xl border border-white/5"><Cloud size={24} className="text-cyan-500" /></div>
                        <div>
                           <p className="text-xs font-black text-zinc-500 uppercase tracking-widest mb-1">Networking</p>
                           <p className="text-xl md:text-2xl font-black text-white">Isolation Cluster</p>
                           <p className="text-sm text-zinc-500 font-medium mt-1">VPC Bridge Connected</p>
                        </div>
                     </div>
                  </div>
               </div>

               <div className="space-y-4">
                  <div className="flex justify-between items-center px-2">
                     <span className="text-xs font-black text-zinc-600 uppercase tracking-widest">Workspace Usage</span>
                     <span className="text-xs font-black text-indigo-400">--%</span>
                  </div>
                  <div className="h-2 w-full bg-zinc-900 rounded-full overflow-hidden border border-white/5">
                     <motion.div 
                       initial={{ width: 0 }} 
                       animate={{ width: '0%' }} 
                       transition={{ duration: 1, ease: 'easeOut' }}
                       className="h-full bg-gradient-to-r from-indigo-500 to-purple-500" 
                     />
                  </div>
               </div>
            </div>

            <div className="bg-zinc-900/50 border border-white/5 rounded-[40px] p-8 space-y-4 shadow-2xl transition-all duration-500 flex flex-col" style={{ height: logsExpanded ? '400px' : 'auto' }}>
               <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                     <Layout size={18} className="text-zinc-600" />
                     <span className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">Recent Activity</span>
                  </div>
                  {logsExpanded && <button onClick={() => setLogsExpanded(false)} className="text-[10px] font-bold text-zinc-600 hover:text-white uppercase tracking-widest transition-colors">Collapse</button>}
               </div>
               
               <div className={`space-y-3 ${logsExpanded ? 'overflow-y-auto flex-1 pr-2 scrollbar-hide' : ''}`}>
                  {auditLogs.length === 0 ? (
                    <div className="text-[10px] text-zinc-700 italic py-4">No recent activity detected...</div>
                  ) : (
                    auditLogs.slice(0, logsExpanded ? undefined : 3).map((act: any, i: number) => (
                      <div key={act.id || i} className="flex items-center justify-between group py-1 border-b border-white/5 last:border-0 hover:bg-white/[0.02] -mx-2 px-2 transition-all">
                         <div className="flex items-center gap-2 truncate pr-4">
                            <div className={`w-1.5 h-1.5 rounded-full ${
                              act.type === 'SUCCESS' ? 'bg-emerald-500 shadow-[0_0_8px_#10b981]' : 
                              act.type === 'ERROR' ? 'bg-red-500 shadow-[0_0_8px_#ef4444]' : 
                              act.type === 'WARNING' ? 'bg-amber-500' : 'bg-indigo-500'
                            }`} />
                            <span className="text-[11px] font-medium text-zinc-400 group-hover:text-zinc-200 transition-colors truncate">{act.message}</span>
                         </div>
                         <span className="text-[8px] font-bold text-zinc-800 uppercase shrink-0">
                           {new Date(act.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                         </span>
                      </div>
                    ))
                  )}
               </div>
               
               {!logsExpanded && (
                  <button 
                    onClick={() => setLogsExpanded(true)}
                    className="w-full mt-4 py-3 bg-zinc-800/50 border border-white/5 hover:bg-zinc-800 rounded-2xl text-[10px] font-black text-zinc-600 uppercase tracking-widest transition-all"
                  >
                     View Audit Logs
                  </button>
               )}
            </div>
         </div>
      </div>
    </div>
  );
}
