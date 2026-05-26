'use client';
import React, { useState, useEffect, useRef } from 'react';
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
  Plus,
  X,
  Search,
  SlidersHorizontal,
  Download,
  AlertCircle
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
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [serving, setServing] = useState(false);

  // Advanced Log Modals states
  const [auditLogsModalOpen, setAuditLogsModalOpen] = useState(false);
  const [systemLogsModalOpen, setSystemLogsModalOpen] = useState(false);
  const [availableJobs, setAvailableJobs] = useState<string[]>([]);
  const [selectedJobId, setSelectedJobId] = useState<string>('');
  const [jobLogsContent, setJobLogsContent] = useState<string>('');
  const [jobLogsLoading, setJobLogsLoading] = useState(false);
  
  // Audits Filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('ALL');

  const scrollTerminalRef = useRef<HTMLDivElement>(null);

  const fetchAuditLogs = async () => {
    try {
      const res = await fetch('http://localhost:4000/system/audit');
      const data = await res.json();
      setAuditLogs(data);
    } catch {}
  };

  const fetchAvailableJobs = async () => {
     try {
        const res = await fetch('http://localhost:8003/status');
        const data = await res.json();
        const active = data.active_jobs || [];
        
        const resAdapters = await fetch('http://localhost:8003/adapters');
        const dataAdapters = await resAdapters.json();
        const finished = dataAdapters.map((a: any) => a.name) || [];
        
        const merged = Array.from(new Set([...active, ...finished])) as string[];
        setAvailableJobs(merged);
        if (merged.length > 0 && !selectedJobId) {
           setSelectedJobId(merged[0]);
        }
     } catch {}
  };

  const loadLogsForJob = async (jobId: string) => {
     if (!jobId) return;
     setJobLogsLoading(true);
     try {
        const res = await fetch(`http://localhost:8003/jobs/${jobId}/logs`);
        if (res.ok) {
           const data = await res.json();
           setJobLogsContent(data.content || 'Log session started but no lines generated yet.');
        } else {
           setJobLogsContent('Log files not found or still initializing for this run session.');
        }
     } catch (e: any) {
        setJobLogsContent(`Error retrieving logs: ${e.message}`);
     } finally {
        setJobLogsLoading(false);
     }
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

  // System Logs selection triggers loading logs
  useEffect(() => {
     if (systemLogsModalOpen) {
        fetchAvailableJobs();
     }
  }, [systemLogsModalOpen]);

  useEffect(() => {
     if (selectedJobId && systemLogsModalOpen) {
        loadLogsForJob(selectedJobId);
     }
  }, [selectedJobId, systemLogsModalOpen]);

  // Auto-scroll log console
  useEffect(() => {
     if (scrollTerminalRef.current) {
        scrollTerminalRef.current.scrollTop = scrollTerminalRef.current.scrollHeight;
     }
  }, [jobLogsContent, jobLogsLoading]);

  // Group Audits Day-wise
  const getGroupedAudits = () => {
     const groups: Record<string, any[]> = {};
     auditLogs.forEach(act => {
        const date = new Date(act.timestamp);
        const today = new Date();
        const yesterday = new Date();
        yesterday.setDate(today.getDate() - 1);
        
        let dayStr = '';
        if (date.toDateString() === today.toDateString()) {
           dayStr = 'Today';
        } else if (date.toDateString() === yesterday.toDateString()) {
           dayStr = 'Yesterday';
        } else {
           dayStr = date.toLocaleDateString([], { month: 'long', day: 'numeric', year: 'numeric' });
        }
        
        if (!groups[dayStr]) groups[dayStr] = [];
        
        const matchesSearch = act.message.toLowerCase().includes(searchQuery.toLowerCase()) || 
                              (act.action && act.action.toLowerCase().includes(searchQuery.toLowerCase()));
        const matchesFilter = filterType === 'ALL' || act.type === filterType;
        
        if (matchesSearch && matchesFilter) {
           groups[dayStr].push(act);
        }
     });
     return groups;
  };

  return (
    <div className="flex flex-col h-full bg-[#020202] text-white overflow-hidden p-10 font-sans relative">
      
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

            {/* MLflow Embed */}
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
                     
                     {/* Show logs block replacing the useless VPC block */}
                     <div className="flex gap-6 group cursor-pointer" onClick={() => setSystemLogsModalOpen(true)}>
                        <div className="p-4 bg-black/40 rounded-3xl border border-white/5 group-hover:border-indigo-500/30 transition-all">
                           <Terminal size={24} className="text-indigo-400 group-hover:text-indigo-300 transition-all animate-pulse" />
                        </div>
                        <div className="flex-1 min-w-0">
                           <p className="text-xs font-black text-zinc-500 uppercase tracking-widest mb-1">System Logs</p>
                           <p className="text-xl md:text-2xl font-black text-white group-hover:text-indigo-400 transition-colors">Log Streamer</p>
                           <p className="text-sm text-zinc-500 font-medium mt-1 flex items-center gap-1.5">
                              <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
                              Monitoring active threads
                           </p>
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

            {/* Recent Activity card */}
            <div className="bg-zinc-900/50 border border-white/5 rounded-[40px] p-8 space-y-4 shadow-2xl transition-all duration-500 flex flex-col">
               <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                     <Layout size={18} className="text-zinc-600" />
                     <span className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">Recent Activity</span>
                  </div>
               </div>
               
               <div className="space-y-3">
                  {auditLogs.length === 0 ? (
                    <div className="text-[10px] text-zinc-700 italic py-4">No recent activity detected...</div>
                  ) : (
                    auditLogs.slice(0, 3).map((act: any, i: number) => (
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
               
               <button 
                 onClick={() => setAuditLogsModalOpen(true)}
                 className="w-full mt-4 py-3 bg-zinc-800/50 border border-white/5 hover:bg-zinc-800 rounded-2xl text-[10px] font-black text-zinc-600 uppercase tracking-widest transition-all"
               >
                  View Audit Logs
               </button>
            </div>
         </div>
      </div>

      {/* ========================================================================= */}
      {/* MODAL 1: STUNNING GLASSMORPHIC SYSTEM LOGS STREAMER (POPUP WINDOW) */}
      {/* ========================================================================= */}
      <AnimatePresence>
         {systemLogsModalOpen && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/80 backdrop-blur-2xl z-50 flex items-center justify-center p-8"
            >
               <motion.div 
                 initial={{ scale: 0.95, y: 20 }}
                 animate={{ scale: 1, y: 0 }}
                 exit={{ scale: 0.95, y: 20 }}
                 className="w-full max-w-5xl h-[80vh] bg-zinc-950/80 border border-white/10 rounded-[40px] shadow-3xl overflow-hidden flex flex-col relative"
               >
                  {/* Header */}
                  <div className="px-10 py-6 border-b border-white/5 flex items-center justify-between bg-black/40 shrink-0">
                     <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-indigo-500/10 border border-indigo-500/20 rounded-xl">
                           <Terminal className="text-indigo-400 animate-pulse" size={20} />
                        </div>
                        <div>
                           <h3 className="text-sm font-black text-white uppercase tracking-[0.25em]">System Log Streamer</h3>
                           <p className="text-[10px] text-zinc-500 font-medium">Select operational threads or background run sessions to inspect logs.</p>
                        </div>
                     </div>
                     <button onClick={() => setSystemLogsModalOpen(false)} className="w-10 h-10 rounded-full hover:bg-white/5 flex items-center justify-center text-zinc-400 hover:text-white transition-all">
                        <X size={18} />
                     </button>
                  </div>

                  {/* Actions & Filters */}
                  <div className="px-10 py-4 border-b border-white/5 bg-zinc-900/20 shrink-0 flex flex-col md:flex-row gap-4 items-center justify-between">
                     <div className="flex items-center gap-4 w-full md:w-auto">
                        <span className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Active Thread:</span>
                        <select 
                           value={selectedJobId} 
                           onChange={e => setSelectedJobId(e.target.value)} 
                           className="bg-black/50 border border-white/10 rounded-xl px-4 py-2 text-xs font-mono text-indigo-400 focus:outline-none focus:border-indigo-500/50"
                        >
                           {availableJobs.length === 0 ? (
                              <option value="">No Active/Finished Job Sessions</option>
                           ) : (
                              availableJobs.map(job => (
                                 <option key={job} value={job}>{job.startsWith('service_') ? `Serving Service: ${job.slice(8)}` : `Training/Tuning Run: ${job.slice(0, 8)}...`}</option>
                              ))
                           )}
                        </select>
                        <button onClick={() => selectedJobId && loadLogsForJob(selectedJobId)} className="p-2 bg-white/5 hover:bg-white/10 border border-white/5 rounded-lg text-zinc-400 hover:text-white transition-all">
                           <RefreshCw size={12} className={jobLogsLoading ? 'animate-spin' : ''} />
                        </button>
                     </div>
                     <div className="flex items-center gap-3 shrink-0">
                        <span className="text-[9px] font-black text-zinc-600 uppercase tracking-widest">operational terminal</span>
                     </div>
                  </div>

                  {/* Log Monospace Screen */}
                  <div ref={scrollTerminalRef} className="flex-1 bg-black/70 p-10 overflow-y-auto font-mono text-xs leading-relaxed text-zinc-300 space-y-2 selection:bg-indigo-500/30 selection:text-white scrollbar-thin">
                     {jobLogsLoading ? (
                        <div className="h-full flex flex-col items-center justify-center text-zinc-500 gap-3">
                           <Loader2 className="animate-spin text-indigo-500" size={32} />
                           <p className="text-[10px] font-bold uppercase tracking-widest">Synchronizing Log Stream...</p>
                        </div>
                     ) : jobLogsContent ? (
                        jobLogsContent.split('\n').map((line, i) => {
                           let color = 'text-zinc-300';
                           if (line.toLowerCase().includes('error') || line.toLowerCase().includes('fatal')) {
                              color = 'text-red-400 font-bold';
                           } else if (line.toLowerCase().includes('warning') || line.toLowerCase().includes('warn')) {
                              color = 'text-amber-400';
                           } else if (line.toLowerCase().includes('success') || line.toLowerCase().includes('done')) {
                              color = 'text-emerald-400';
                           } else if (line.toLowerCase().includes('info')) {
                              color = 'text-indigo-400/80';
                           }
                           return (
                              <div key={i} className={`whitespace-pre-wrap select-text ${color}`}>
                                 <span className="text-zinc-700 select-none mr-4">{(i + 1).toString().padStart(3, '0')}</span>
                                 {line}
                              </div>
                           );
                        })
                     ) : (
                        <div className="h-full flex flex-col items-center justify-center text-zinc-600 gap-2">
                           <AlertCircle size={28} />
                           <p className="text-[10px] font-bold uppercase tracking-widest">No Operational Activity Logged</p>
                        </div>
                     )}
                  </div>
               </motion.div>
            </motion.div>
         )}
      </AnimatePresence>

      {/* ========================================================================= */}
      {/* MODAL 2: STUNNING GLASSMORPHIC RECENT ACTIVITY / AUDIT LOGS POPUP WINDOW */}
      {/* ========================================================================= */}
      <AnimatePresence>
         {auditLogsModalOpen && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/80 backdrop-blur-2xl z-50 flex items-center justify-center p-8"
            >
               <motion.div 
                 initial={{ scale: 0.95, y: 20 }}
                 animate={{ scale: 1, y: 0 }}
                 exit={{ scale: 0.95, y: 20 }}
                 className="w-full max-w-4xl h-[80vh] bg-zinc-950/80 border border-white/10 rounded-[40px] shadow-3xl overflow-hidden flex flex-col relative"
               >
                  {/* Header */}
                  <div className="px-10 py-6 border-b border-white/5 flex items-center justify-between bg-black/40 shrink-0">
                     <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-purple-500/10 border border-purple-500/20 rounded-xl">
                           <FileText className="text-purple-400" size={20} />
                        </div>
                        <div>
                           <h3 className="text-sm font-black text-white uppercase tracking-[0.25em]">Audit Log Archives</h3>
                           <p className="text-[10px] text-zinc-500 font-medium">Fully historical, day-wise ledger of actions executed across the orchestrator.</p>
                        </div>
                     </div>
                     <button onClick={() => setAuditLogsModalOpen(false)} className="w-10 h-10 rounded-full hover:bg-white/5 flex items-center justify-center text-zinc-400 hover:text-white transition-all">
                        <X size={18} />
                     </button>
                  </div>

                  {/* Filter & Search Bar */}
                  <div className="px-10 py-5 border-b border-white/5 bg-zinc-900/20 shrink-0 flex flex-col sm:flex-row gap-4 items-center justify-between">
                     <div className="relative w-full sm:w-80">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-600" size={14} />
                        <input 
                           type="text" 
                           placeholder="Search logs or actions..." 
                           value={searchQuery}
                           onChange={e => setSearchQuery(e.target.value)}
                           className="w-full bg-black/50 border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white focus:outline-none focus:border-indigo-500/50"
                        />
                     </div>
                     
                     <div className="flex items-center gap-2 shrink-0">
                        <SlidersHorizontal size={14} className="text-zinc-500" />
                        <span className="text-[10px] font-black text-zinc-500 uppercase tracking-widest mr-2">Filter Type:</span>
                        {['ALL', 'SUCCESS', 'ERROR', 'INFO'].map(type => (
                           <button 
                              key={type} 
                              onClick={() => setFilterType(type)}
                              className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all ${filterType === type ? 'bg-purple-600 text-white' : 'bg-white/5 text-zinc-400 hover:text-zinc-200'}`}
                           >
                              {type}
                           </button>
                        ))}
                     </div>
                  </div>

                  {/* Grouped Logs Container */}
                  <div className="flex-1 overflow-y-auto px-10 py-8 space-y-8 scrollbar-thin">
                     {Object.entries(getGroupedAudits()).length === 0 ? (
                        <div className="h-full flex flex-col items-center justify-center text-zinc-600 gap-2">
                           <AlertCircle size={28} />
                           <p className="text-[10px] font-bold uppercase tracking-widest">No matching activities found</p>
                        </div>
                     ) : (
                        Object.entries(getGroupedAudits()).map(([day, acts]) => (
                           <div key={day} className="space-y-4">
                              <h4 className="sticky top-0 bg-zinc-950/90 py-2 text-[10px] font-black text-purple-400 uppercase tracking-[0.25em] border-b border-purple-500/20 backdrop-blur-md">{day}</h4>
                              <div className="space-y-2">
                                 {acts.map((act: any) => (
                                    <div key={act.id} className="flex items-start justify-between p-4 bg-zinc-900/30 border border-white/5 hover:border-white/10 rounded-2xl transition-all group">
                                       <div className="flex items-start gap-4">
                                          <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                                             act.type === 'SUCCESS' ? 'bg-emerald-500 shadow-[0_0_8px_#10b981]' : 
                                             act.type === 'ERROR' ? 'bg-red-500 shadow-[0_0_8px_#ef4444]' : 
                                             act.type === 'WARNING' ? 'bg-amber-500' : 'bg-indigo-500'
                                          }`} />
                                          <div>
                                             <p className="text-xs font-semibold text-zinc-200 group-hover:text-white transition-colors">{act.message}</p>
                                             {act.action && <p className="text-[9px] font-mono text-zinc-600 mt-1 uppercase tracking-wider">{act.action}</p>}
                                          </div>
                                       </div>
                                       <span className="text-[9px] font-bold text-zinc-500 shrink-0 ml-4">
                                          {new Date(act.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                                       </span>
                                    </div>
                                 ))}
                              </div>
                           </div>
                        ))
                     )}
                  </div>
               </motion.div>
            </motion.div>
         )}
      </AnimatePresence>

    </div>
  );
}
