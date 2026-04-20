'use client';
import React, { useState, useEffect, useMemo } from 'react';
import { Database, Zap, Search, PlusCircle, Trash2, ShieldCheck, AlertCircle, BarChart4, ChevronRight, Activity, Layers, FileText, CheckCircle2, Loader2, Gauge, Info } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { CustomSelect } from '@/components/CustomSelect';
import { usePersistedState } from '@/hooks/usePersistedState';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Cell } from 'recharts';

const VALIDATE_API = 'http://localhost:8002';
const GEN_API = 'http://localhost:8001';

type DatasetEntry = { id: string; config: string; split: string };
type AnalysisResult = {
  rating_score: number;
  total_rows: number;
  analyzed_datasets: any[];
  recommendations: string[];
  rating_deductions: string[];
  missing_characteristics: string[];
  semantic_metrics: { diversity_score: number; outlier_ratio: number; avg_similarity: number };
  sequence_metrics: { avg_length: number; max_length: number; min_length: number };
  perplexity_score: number;
  columns: string[];
};

export default function Validate() {
  const [datasetId, setDatasetId] = usePersistedState('val-datasetId', '');
  const [config, setConfig] = usePersistedState('val-config', 'default');
  const [split, setSplit] = usePersistedState('val-split', 'train');
  const [targetModel, setTargetModel] = usePersistedState('val-targetModel', 'meta-llama/Meta-Llama-3-8B');
  const [queue, setQueue] = usePersistedState<DatasetEntry[]>('val-queue', []);
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState('');

  // Info Fetching
  const [availableConfigs, setAvailableConfigs] = useState<string[]>(['default']);
  const [availableSplits, setAvailableSplits] = useState<string[]>(['train', 'test', 'validation']);
  const [fetchingInfo, setFetchingInfo] = useState(false);

  const fetchDatasetDetails = async (id: string) => {
    if (!id) return;
    setFetchingInfo(true);
    try {
      const token = localStorage.getItem('hf_token') || '';
      const res = await fetch(`${GEN_API}/api/v1/dataset/info?repo_id=${encodeURIComponent(id)}${token ? `&token=${token}` : ''}`);
      if (res.ok) {
        const data = await res.json();
        const cfgs = data.configs || ['default'];
        setAvailableConfigs(cfgs);
        if (data.splits && cfgs.length > 0 && data.splits[cfgs[0]]) {
           setAvailableSplits(data.splits[cfgs[0]]);
        }
      }
    } catch {}
    setFetchingInfo(false);
  };

  const addToQueue = () => {
    if (!datasetId) return;
    setQueue(prev => [...prev, { id: datasetId, config, split }]);
    setDatasetId('');
  };

  const runAnalysis = async () => {
    if (queue.length === 0) return;
    setAnalyzing(true);
    setError('');
    setResult(null);
    try {
      const res = await fetch(`${VALIDATE_API}/api/v1/dataset/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ datasets: queue, target_model: targetModel }),
      });
      if (!res.ok) {
         const err = await res.json();
         throw new Error(err.detail || 'Analysis failed');
      }
      setResult(await res.json());
    } catch (err: any) {
      setError(err.message);
    } finally {
      setAnalyzing(false);
    }
  };

  const scoreColor = useMemo(() => {
    if (!result) return 'text-zinc-600';
    if (result.rating_score >= 80) return 'text-emerald-400';
    if (result.rating_score >= 60) return 'text-amber-400';
    return 'text-red-400';
  }, [result]);

  return (
    <div className="flex flex-col h-full bg-black text-white overflow-hidden">
      {/* Header */}
      <div className="px-8 pt-8 pb-4 shrink-0">
        <h1 className="text-4xl font-extrabold tracking-tight bg-gradient-to-r from-amber-400 to-orange-500 bg-clip-text text-transparent mb-1">
          Dataset 360° Quality Studio
        </h1>
        <p className="text-zinc-500 text-sm font-medium">Interleave, validate, and rate dataset combinations for target architectures.</p>
      </div>

      <div className="flex flex-1 min-h-0 px-8 pb-8 gap-6">
        {/* Left: Queue & Config */}
        <div className="w-[380px] shrink-0 flex flex-col gap-4 overflow-y-auto pr-1 pb-4 scrollbar-hide">
          <div className="bg-zinc-900/50 border border-white/5 rounded-[32px] p-6 backdrop-blur-md shadow-2xl">
            <h3 className="text-[10px] font-black text-zinc-600 uppercase tracking-[0.3em] mb-6 flex items-center gap-2">
              <PlusCircle size={14} className="text-amber-400" /> Construct Dataset Mesh
            </h3>
            
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-bold text-zinc-400 uppercase tracking-widest ml-1">HF Dataset ID</label>
                <div className="relative">
                   <input 
                    type="text" 
                    value={datasetId} 
                    onChange={e => setDatasetId(e.target.value)}
                    onBlur={() => fetchDatasetDetails(datasetId)}
                    placeholder="e.g. imdb or user/dataset"
                    className="w-full bg-black/40 border border-white/10 rounded-2xl px-4 py-3 text-sm focus:border-amber-500/50 outline-none transition-all pl-10" 
                  />
                  <Search size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-600" />
                  {fetchingInfo && <Loader2 size={12} className="absolute right-4 top-1/2 -translate-y-1/2 animate-spin text-amber-500" />}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                 <div className="space-y-2">
                    <label className="text-xs font-bold text-zinc-400 uppercase tracking-widest ml-1">Config</label>
                    <CustomSelect 
                       value={config} 
                       onChange={setConfig}
                       options={availableConfigs.map(c => ({ value: c, label: c }))}
                    />
                 </div>
                 <div className="space-y-2">
                    <label className="text-xs font-bold text-zinc-400 uppercase tracking-widest ml-1">Split</label>
                    <CustomSelect 
                       value={split} 
                       onChange={setSplit}
                       options={availableSplits.map(s => ({ value: s, label: s }))}
                    />
                 </div>
              </div>

              <button 
                onClick={addToQueue}
                disabled={!datasetId}
                className="w-full py-4 bg-zinc-800 hover:bg-zinc-700 disabled:opacity-30 text-white font-bold text-[10px] uppercase tracking-[0.2em] rounded-2xl transition-all flex items-center justify-center gap-2"
              >
                <PlusCircle size={14} /> Add to Mesh
              </button>
            </div>
          </div>

          {/* Queue List */}
          <div className="bg-zinc-900/50 border border-white/5 rounded-[32px] p-6 backdrop-blur-md shadow-2xl flex-1 flex flex-col min-h-[200px]">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xs font-black text-zinc-400 uppercase tracking-[0.3em] flex items-center gap-2">
                <Database size={14} className="text-orange-400" /> Analysis Queue
              </h3>
              {queue.length > 0 && <button onClick={() => setQueue([])} className="text-[10px] font-bold text-red-500/80 hover:text-red-500 uppercase tracking-widest">Clear All</button>}
            </div>

            <div className="flex-1 space-y-2 overflow-y-auto scrollbar-hide">
              {queue.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-zinc-800 text-center gap-2">
                   <Layers size={32} strokeWidth={1} className="opacity-10" />
                   <p className="text-[10px] font-bold uppercase tracking-widest opacity-20">Queue Empty</p>
                </div>
              ) : (
                queue.map((item, idx) => (
                  <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} key={idx} className="bg-black/40 border border-white/5 rounded-2xl p-4 group relative">
                     <p className="text-xs font-bold text-zinc-200 truncate pr-6">{item.id}</p>
                     <div className="flex gap-3 mt-1.5 opacity-80 text-[10px] font-mono">
                        <span className="text-amber-500">cfg:{item.config}</span>
                        <span className="text-orange-500">split:{item.split}</span>
                     </div>
                     <button onClick={() => setQueue(q => q.filter((_, i) => i !== idx))} className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all">
                        <Trash2 size={12} />
                     </button>
                  </motion.div>
                ))
              )}
            </div>
          </div>

          {/* Analytics Params */}
          <div className="bg-zinc-900/50 border border-white/5 rounded-[32px] p-6 backdrop-blur-md shadow-2xl">
             <div className="space-y-4">
               <div className="space-y-2">
                  <label className="text-xs font-bold text-zinc-400 uppercase tracking-widest ml-1">Target Architecture</label>
                  <CustomSelect 
                     value={targetModel} 
                     onChange={setTargetModel}
                     options={[
                        { value: 'meta-llama/Meta-Llama-3-8B', label: 'Meta Llama 3 (8B)' },
                        { value: 'mistralai/Mistral-7B-v0.1', label: 'Mistral 7B v0.1' },
                        { value: 'google/gemma-7b', label: 'Google Gemma 7B' },
                        { value: 'microsoft/phi-2', label: 'Microsoft Phi-2' }
                     ]}
                  />
               </div>
               
               <button 
                  disabled={analyzing || queue.length === 0}
                  onClick={runAnalysis}
                  className="w-full py-5 bg-gradient-to-tr from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 disabled:opacity-20 text-white font-black text-sm uppercase tracking-[0.3em] rounded-3xl shadow-2xl shadow-orange-600/20 active:scale-95 transition-all flex items-center justify-center gap-3"
                >
                  {analyzing ? <Loader2 size={18} className="animate-spin" /> : <Gauge size={18} />}
                  {analyzing ? 'Analyzing Vectors...' : 'Run 360° Analysis'}
                </button>
             </div>
          </div>
        </div>

        {/* Right: Dashboard Output */}
        <div className="flex-1 flex flex-col gap-6 min-h-0">
          
          <div className="flex gap-6 h-[300px] shrink-0">
             {/* Score Card */}
             <div className="w-[300px] bg-zinc-900/50 border border-white/5 rounded-[40px] p-8 flex flex-col items-center justify-center relative overflow-hidden group">
                <div className="absolute inset-0 bg-gradient-to-tr from-orange-500/5 via-transparent to-transparent pointer-events-none" />
                
                <h3 className="text-[10px] font-black text-zinc-500 uppercase tracking-[0.3em] mb-4">Compatibility Score</h3>
                
                <div className="relative h-40 w-40 flex items-center justify-center">
                   <svg className="w-full h-full -rotate-90">
                      <circle cx="80" cy="80" r="70" className="stroke-zinc-800 fill-none" strokeWidth="8" />
                      {result && <motion.circle 
                        cx="80" cy="80" r="70" 
                        className={`fill-none ${scoreColor.replace('text', 'stroke')}`}
                        strokeWidth="10" 
                        strokeLinecap="round"
                        initial={{ strokeDasharray: "0 440" }}
                        animate={{ strokeDasharray: `${(result.rating_score / 100) * 440} 440` }}
                        transition={{ duration: 1.5, ease: "easeOut" }}
                      />}
                   </svg>
                   <div className="absolute flex flex-col items-center">
                      <span className={`text-6xl font-black ${scoreColor} transition-colors`}>{result ? Math.round(result.rating_score) : '--'}</span>
                      <span className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest mt-1">Percentile</span>
                   </div>
                </div>
             </div>

             {/* Metrics Summary */}
             <div className="flex-1 bg-zinc-900/50 border border-white/5 rounded-[40px] p-8 flex flex-col justify-between">
                <div>
                   <h3 className="text-[10px] font-black text-zinc-500 uppercase tracking-[0.3em] mb-6 flex items-center gap-2">
                      <Activity size={14} className="text-emerald-400" /> Deep Analytics
                   </h3>
                   
                   <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
                      {[
                        { label: 'Semantic Diversity', value: result ? (result.semantic_metrics.diversity_score * 100).toFixed(1) + '%' : '—', color: 'text-emerald-400' },
                        { label: 'Rows Sampled', value: result ? result.total_rows.toLocaleString() : '—', color: 'text-indigo-400' },
                        { label: 'Avg Seq Length', value: result ? Math.round(result.sequence_metrics.avg_length) + ' tokens' : '—', color: 'text-purple-400' },
                        { label: 'Sim Perplexity', value: result ? result.perplexity_score.toFixed(1) : '—', color: 'text-orange-400' },
                      ].map((item, i) => (
                        <div key={i} className="space-y-1">
                           <p className="text-[10px] font-bold text-zinc-700 uppercase tracking-widest">{item.label}</p>
                           <p className={`text-xl font-black ${item.color}`}>{item.value}</p>
                        </div>
                      ))}
                   </div>
                </div>

                <div className="flex gap-4">
                   <div className="flex-1 bg-black/40 rounded-[24px] p-4 border border-white/5">
                      <p className="text-[10px] font-black text-zinc-600 uppercase tracking-widest mb-2">Analyzed Columns</p>
                      <div className="flex flex-wrap gap-2">
                         {result ? result.columns.map(c => <span key={c} className="px-2 py-1 bg-indigo-500/10 text-indigo-400 rounded-lg text-[10px] font-bold">#{c}</span>) : <span className="text-[10px] text-zinc-800">No data</span>}
                      </div>
                   </div>
                </div>
             </div>
          </div>

          {/* Insights Panel */}
          <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 gap-6 min-h-0 overflow-hidden">
             
             {/* Positive Insights & Recommendations */}
             <div className="bg-zinc-900/50 border border-white/5 rounded-[40px] p-8 flex flex-col overflow-hidden shadow-2xl">
                <h3 className="text-xs font-black text-emerald-400 uppercase tracking-[0.3em] mb-6 flex items-center gap-2">
                   <CheckCircle2 size={16} /> Quality Recommendations
                </h3>
                <div className="flex-1 overflow-y-auto space-y-3 scrollbar-hide">
                   {result?.recommendations.map((rec, i) => (
                      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }} key={i} className="flex gap-4 bg-emerald-500/5 border border-emerald-500/10 p-5 rounded-[24px] group">
                         <div className="shrink-0 w-6 h-6 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-500 text-[10px] font-bold">✓</div>
                         <p className="text-sm font-medium text-emerald-100/80 leading-relaxed">{rec}</p>
                      </motion.div>
                   ))}
                   {(!result || result.recommendations.length === 0) && !analyzing && <p className="text-xs text-zinc-700 font-medium italic mt-4 text-center">Analyze a dataset to view recommendations</p>}
                   {analyzing && <div className="h-full flex items-center justify-center"><Loader2 size={24} className="animate-spin text-emerald-500" /></div>}
                </div>
             </div>

             {/* Risks & Deductions */}
             <div className="bg-zinc-900/50 border border-white/5 rounded-[40px] p-8 flex flex-col overflow-hidden shadow-2xl">
                <h3 className="text-xs font-black text-orange-400 uppercase tracking-[0.3em] mb-6 flex items-center gap-2">
                   <AlertCircle size={16} /> Risk & Deductions
                </h3>
                <div className="flex-1 overflow-y-auto space-y-3 scrollbar-hide">
                   {result?.rating_deductions.map((d, i) => (
                      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }} key={i} className="flex gap-4 bg-orange-500/5 border border-orange-500/10 p-5 rounded-[24px]">
                         <div className="shrink-0 w-6 h-6 rounded-full bg-orange-500/20 flex items-center justify-center text-orange-500 text-[10px] font-bold">!</div>
                         <p className="text-sm font-medium text-orange-100/80 leading-relaxed">{d}</p>
                      </motion.div>
                   ))}
                   {result?.missing_characteristics.map((m, i) => (
                      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} key={`m-${i}`} className="flex gap-4 bg-red-500/5 border border-red-500/10 p-5 rounded-[24px]">
                         <div className="shrink-0 w-6 h-6 rounded-full bg-red-500/20 flex items-center justify-center text-red-500 text-[10px] font-bold">?</div>
                         <p className="text-sm font-bold text-red-200 leading-relaxed">Missing: {m}</p>
                      </motion.div>
                   ))}
                   {(!result || result.rating_deductions.length === 0) && !analyzing && <p className="text-xs text-zinc-700 font-medium italic mt-4 text-center">No critical risks identified.</p>}
                   {analyzing && <div className="h-full flex items-center justify-center"><Loader2 size={24} className="animate-spin text-orange-500" /></div>}
                </div>
             </div>

          </div>
        </div>
      </div>
    </div>
  );
}
