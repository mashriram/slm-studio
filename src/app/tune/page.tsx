'use client';
import React, { useState, useEffect, useRef } from 'react';
import { 
  Zap, 
  Search, 
  Database, 
  Settings2, 
  Play, 
  CheckCircle2, 
  Loader2, 
  Cpu, 
  Layers, 
  ArrowRight, 
  Terminal, 
  BarChart3, 
  Activity, 
  ShieldCheck, 
  History,
  FileJson,
  Plus,
  ChevronRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { CustomSelect } from '@/components/CustomSelect';
import { usePersistedState } from '@/hooks/usePersistedState';

const TUNE_API = 'http://localhost:8003';
const BACKEND_API = 'http://localhost:4000/system/hardware';

export default function Tune() {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  
  // Step 1: Selection
  const [modelQuery, setModelQuery] = usePersistedState('tune-modelQuery', 'meta-llama/Llama-3.1-8B-Instruct');
  const [datasetQuery, setDatasetQuery] = usePersistedState('tune-datasetQuery', 'imdb');
  const [selectedModel, setSelectedModel] = useState<any>(null);
  const [selectedDataset, setSelectedDataset] = useState<any>(null);
  const [modelResults, setModelResults] = useState<any[]>([]);
  const [datasetResults, setDatasetResults] = useState<any[]>([]);
  
  // Step 2: Schema & Mapping
  const [analysis, setAnalysis] = useState<any>(null);
  const [mapping, setMapping] = usePersistedState<Record<string, string>>('tune-mapping', {
    instruction: 'instruction',
    input: 'input',
    output: 'output'
  });

  // Step 3: Hyperparams
  const [config, setConfig] = usePersistedState<any>('tune-config', {
    method: "sft",
    lora: { r: 16, alpha: 32, dropout: 0.05, target_modules: ["q_proj", "v_proj"] },
    quantization: "nf4",
    learning_rate: 2e-4,
    epochs: 1,
    batch_size: 4,
    gradient_accumulation_steps: 4,
    max_seq_length: 2048,
    use_gradient_checkpointing: true
  });

  // Step 4: Training
  const [jobId, setJobId] = useState<string | null>(null);
  const [status, setStatus] = useState<string>('idle');
  const [logs, setLogs] = useState<string[]>([]);
  const logsRef = useRef<HTMLDivElement>(null);

  // Search effect
  useEffect(() => {
    if (modelQuery.length > 3) {
      const hfToken = localStorage.getItem('hf_token') || '';
      fetch(`${TUNE_API}/models?query=${encodeURIComponent(modelQuery)}&limit=5`, {
        headers: { 'Authorization': `Bearer ${hfToken}` }
      })
      .then(r => r.json())
      .then(data => setModelResults(data))
      .catch(() => {});
    }
  }, [modelQuery]);

  useEffect(() => {
    if (datasetQuery.length > 2) {
      const hfToken = localStorage.getItem('hf_token') || '';
      fetch(`${TUNE_API}/datasets?query=${encodeURIComponent(datasetQuery)}&limit=5`, {
        headers: { 'Authorization': `Bearer ${hfToken}` }
      })
      .then(r => r.json())
      .then(data => setDatasetResults(data))
      .catch(() => {});
    }
  }, [datasetQuery]);

  const runAnalysis = async () => {
    setAnalyzing(true);
    try {
      const hfToken = localStorage.getItem('hf_token') || '';
      const res = await fetch(`${TUNE_API}/analyze`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${hfToken}`
        },
        body: JSON.stringify({
          model_repo_id: selectedModel?.id || modelQuery,
          dataset_repo_id: selectedDataset?.id || datasetQuery,
          split: 'train'
        })
      });
      if (!res.ok) throw new Error('Analysis failed');
      const data = await res.json();
      setAnalysis(data);
      // Pre-fill mapping if detected
      if (data.prompt_strategy?.column_map) {
         setMapping(data.prompt_strategy.column_map);
      }
      setStep(2);
    } catch (err) {
      alert("Failed to analyze dataset. Ensure repo is public or token is set.");
    } finally {
      setAnalyzing(false);
    }
  };

  const startTraining = async () => {
    setLoading(true);
    try {
      const hfToken = localStorage.getItem('hf_token') || '';
      const finalConfig = {
        model_name: selectedModel?.id || modelQuery,
        dataset_name: selectedDataset?.id || datasetQuery,
        ...config,
        dataset_config: {
          column_map: mapping
        }
      };

      const endpoint = config.method === "dad" ? `${TUNE_API}/train-dad` : `${TUNE_API}/train`;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${hfToken}`
        },
        body: JSON.stringify({ config: finalConfig })
      });
      const data = await res.json();
      setJobId(data.job_id);
      setStatus('running');
      setStep(4);
      
      // Connect WebSocket logs
      const ws = new WebSocket(`ws://localhost:8003/train/${data.job_id}/logs`);
      ws.onmessage = (e) => {
        setLogs(prev => [...prev.slice(-200), e.data]);
        logsRef.current?.scrollTo(0, logsRef.current.scrollHeight);
      };
    } catch (err) {
      alert("Failed to start training.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-black text-white overflow-hidden">
      
      {/* Wizard Header */}
      <div className="px-10 pt-10 pb-6 shrink-0">
        <div className="flex items-center justify-between mb-8">
           <div>
              <h1 className="text-4xl font-black tracking-tight text-white mb-2">SLM Lightning Tuning</h1>
              <p className="text-zinc-400 font-medium">Fine-tune Llama 3, Mistral, or Phi with zero-overhead LoRA optimizations.</p>
           </div>
           <div className="flex items-center gap-4 bg-zinc-900/50 p-2 rounded-2xl border border-white/5">
              <div className="flex -space-x-2">
                 {[1,2,3,4].map(s => (
                   <div key={s} className={`w-10 h-10 rounded-full border-2 flex items-center justify-center text-xs font-bold transition-all ${step >= s ? 'bg-indigo-600 border-indigo-400 text-white' : 'bg-black border-zinc-800 text-zinc-600'}`}>
                      {step > s ? <CheckCircle2 size={16} /> : s}
                   </div>
                 ))}
              </div>
           </div>
        </div>
      </div>

      <div className="flex-1 min-h-0 px-10 pb-10 overflow-y-auto scrollbar-hide">
        <AnimatePresence mode="wait">
          
          {/* Step 1: Selection */}
          {step === 1 && (
            <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="grid grid-cols-1 lg:grid-cols-2 gap-8 max-w-6xl mx-auto">
               {/* Model Search */}
               <div className="bg-zinc-900/50 border border-white/5 rounded-[40px] p-8 backdrop-blur-xl shadow-2xl space-y-6">
                  <div className="flex justify-between items-center">
                    <h3 className="text-xs font-black text-zinc-400 uppercase tracking-[0.3em] flex items-center gap-2"><Cpu size={16} className="text-indigo-400" /> Foundation Model</h3>
                    {selectedModel && <span className="text-[10px] bg-indigo-500/10 text-indigo-400 px-3 py-1 rounded-full font-bold">SELECTED</span>}
                  </div>
                  <div className="relative">
                     <input 
                       value={modelQuery} 
                       onChange={e => setModelQuery(e.target.value)}
                       placeholder="Search Hugging Face models..."
                       className="w-full bg-black/40 border border-white/10 rounded-3xl px-6 py-5 text-lg font-bold placeholder:text-zinc-800 outline-none focus:border-indigo-500/50 transition-all pl-14" 
                     />
                     <Search size={24} className="absolute left-5 top-1/2 -translate-y-1/2 text-zinc-700" />
                  </div>
                  <div className="space-y-2">
                     {modelResults.map(m => (
                       <div key={m.id} onClick={() => { setSelectedModel(m); setModelQuery(m.id); }} className="p-4 bg-black/20 hover:bg-indigo-600/10 border border-white/5 cursor-pointer rounded-2xl transition-all flex items-center justify-between group">
                          <div className="truncate pr-4">
                             <p className="text-sm font-bold group-hover:text-indigo-300 transition-colors">{m.id.split('/').pop()}</p>
                             <p className="text-[10px] text-zinc-400 font-mono">{m.id}</p>
                          </div>
                          <ChevronRight size={16} className="text-zinc-800 group-hover:text-indigo-400" />
                       </div>
                     ))}
                  </div>
               </div>

               {/* Dataset Search */}
               <div className="bg-zinc-900/50 border border-white/5 rounded-[40px] p-8 backdrop-blur-xl shadow-2xl space-y-6">
                  <div className="flex justify-between items-center">
                    <h3 className="text-xs font-black text-zinc-400 uppercase tracking-[0.3em] flex items-center gap-2"><Database size={16} className="text-orange-400" /> Dataset Target</h3>
                  </div>
                  <div className="relative">
                     <input 
                       value={datasetQuery} 
                       onChange={e => setDatasetQuery(e.target.value)}
                       placeholder="Search Hugging Face datasets..."
                       className="w-full bg-black/40 border border-white/10 rounded-3xl px-6 py-5 text-lg font-bold placeholder:text-zinc-800 outline-none focus:border-orange-500/50 transition-all pl-14" 
                     />
                     <Database size={24} className="absolute left-5 top-1/2 -translate-y-1/2 text-zinc-700" />
                  </div>
                  <div className="space-y-2">
                     {datasetResults.map(d => (
                       <div key={d.id} onClick={() => { setSelectedDataset(d); setDatasetQuery(d.id); }} className="p-4 bg-black/20 hover:bg-orange-600/10 border border-white/5 cursor-pointer rounded-2xl transition-all flex items-center justify-between group">
                          <div className="truncate pr-4">
                             <p className="text-sm font-bold group-hover:text-orange-300 transition-colors">{d.id}</p>
                             <p className="text-[10px] text-zinc-400 font-mono">Downloads: {d.downloads.toLocaleString()}</p>
                          </div>
                          <ChevronRight size={16} className="text-zinc-800 group-hover:text-orange-400" />
                       </div>
                     ))}
                  </div>
               </div>

               <div className="lg:col-span-2 flex justify-center pt-8">
                  <button 
                    disabled={!modelQuery || !datasetQuery || analyzing}
                    onClick={runAnalysis}
                    className="px-16 py-6 bg-white text-black font-black text-sm uppercase tracking-[0.4em] rounded-full shadow-2xl shadow-white/10 hover:bg-zinc-200 active:scale-95 transition-all flex items-center gap-4"
                  >
                     {analyzing ? <Loader2 size={18} className="animate-spin" /> : <Settings2 size={18} />}
                     {analyzing ? 'Analyzing Vectors' : 'Configure Pipeline'}
                  </button>
               </div>
            </motion.div>
          )}

          {/* Step 2: Mapping / Schema */}
          {step === 2 && (
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="max-w-4xl mx-auto space-y-8">
               <div className="bg-zinc-900 border border-white/5 rounded-[48px] p-10 backdrop-blur-3xl shadow-2xl">
                  <h3 className="text-sm font-black text-indigo-400 uppercase tracking-[0.3em] mb-8">Schema Verification</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                     <div className="space-y-6">
                        <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest pl-2">Detected Columns</p>
                        <div className="flex flex-wrap gap-2">
                           {analysis?.columns?.map((c: string) => (
                             <span key={c} className="px-3 py-1.5 bg-indigo-500/10 text-indigo-300 rounded-xl text-xs font-mono border border-indigo-500/20">{c}</span>
                           ))}
                        </div>
                        <div className="bg-black/40 p-6 rounded-3xl border border-white/5 space-y-4">
                           <p className="text-xs font-bold text-white flex items-center gap-2"><BarChart3 size={14} className="text-zinc-500" /> Analysis Meta</p>
                           <div className="grid grid-cols-2 gap-4 text-[10px] font-medium text-zinc-400">
                              <span>Max Seq Len: <b>{analysis?.max_length || 2048}</b></span>
                              <span>Total Samples: <b>{analysis?.total_rows?.toLocaleString() || 'N/A'}</b></span>
                           </div>
                        </div>
                     </div>

                     <div className="space-y-6">
                        <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest pl-2">Target Instruction Map</p>
                        <div className="space-y-4">
                           {['instruction', 'input', 'output'].map(f => (
                             <div key={f} className="flex items-center gap-4 bg-black/40 p-4 rounded-2xl border border-white/5 focus-within:border-indigo-500/40 transition-all">
                                <span className="w-24 text-[10px] font-black text-zinc-400 uppercase tracking-wider">{f}</span>
                                <input 
                                  value={mapping[f]} 
                                  onChange={e => setMapping(p => ({ ...p, [f]: e.target.value }))}
                                  className="flex-1 bg-transparent text-sm font-bold outline-none text-indigo-400" 
                                />
                             </div>
                           ))}
                        </div>
                     </div>
                  </div>
                  
                  <div className="mt-12 pt-8 border-t border-white/5 flex justify-between items-center">
                     <button onClick={() => setStep(1)} className="text-zinc-400 hover:text-zinc-200 font-bold text-xs uppercase tracking-widest">Back to Selection</button>
                     <button onClick={() => setStep(3)} className="px-10 py-4 bg-indigo-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-indigo-500 shadow-xl shadow-indigo-600/20 flex items-center gap-3">
                        Optimize Hyperparams <ArrowRight size={14} />
                     </button>
                  </div>
               </div>
            </motion.div>
          )}

          {/* Step 3: Hyperparams */}
          {step === 3 && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8">
               {/* Lora Config */}
               <div className="bg-zinc-900/50 border border-white/5 rounded-[40px] p-8 shadow-2xl space-y-8">
                  <h3 className="text-xs font-black text-indigo-400 uppercase tracking-[0.3em] flex items-center gap-2"><Zap size={14} /> LoRA Adapter</h3>
                  <div className="space-y-6">
                     <div className="space-y-2">
                        <div className="flex justify-between text-xs font-bold text-zinc-400 uppercase tracking-widest">
                           <span>Rank (R)</span>
                           <span className="text-white">{config.lora.r}</span>
                        </div>
                        <input type="range" min="8" max="128" step="8" value={config.lora.r} onChange={e => setConfig({ ...config, lora: { ...config.lora, r: parseInt(e.target.value) }})} className="w-full h-1 bg-zinc-800 rounded-full appearance-none accent-indigo-500" />
                     </div>
                     <div className="space-y-2">
                        <div className="flex justify-between text-xs font-bold text-zinc-400 uppercase tracking-widest">
                           <span>Alpha</span>
                           <span className="text-white">{config.lora.alpha}</span>
                        </div>
                        <input type="range" min="16" max="256" step="16" value={config.lora.alpha} onChange={e => setConfig({ ...config, lora: { ...config.lora, alpha: parseInt(e.target.value) }})} className="w-full h-1 bg-zinc-800 rounded-full appearance-none accent-indigo-500" />
                     </div>
                  </div>
               </div>

               {/* Training Config */}
               <div className="bg-zinc-900/50 border border-white/5 rounded-[40px] p-8 shadow-2xl space-y-8">
                  <h3 className="text-xs font-black text-purple-400 uppercase tracking-[0.3em] flex items-center gap-2"><Settings2 size={14} /> Global Params</h3>
                  <div className="space-y-6">
                     <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                           <label className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Epochs</label>
                           <input type="number" value={config.epochs} onChange={e => setConfig({ ...config, epochs: parseInt(e.target.value) })} className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-2.5 text-sm font-bold" />
                        </div>
                        <div className="space-y-2">
                           <label className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Batch Size</label>
                           <input type="number" value={config.batch_size} onChange={e => setConfig({ ...config, batch_size: parseInt(e.target.value) })} className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-2.5 text-sm font-bold" />
                        </div>
                     </div>
                     <div className="space-y-2">
                        <label className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Learning Rate</label>
                        <input type="text" value={config.learning_rate} onChange={e => setConfig({ ...config, learning_rate: parseFloat(e.target.value) })} className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-2.5 text-sm font-bold" />
                     </div>
                     <div className="space-y-2">
                        <label className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Fine-Tuning Method</label>
                        <CustomSelect 
                           value={config.method || 'sft'} 
                           onChange={(val) => setConfig({ ...config, method: val })}
                           options={[
                               { value: 'sft', label: 'SFT (Supervised Fine-Tuning)' },
                               { value: 'dpo', label: 'DPO (Direct Preference Optimization)' },
                               { value: 'grpo', label: 'GRPO (Group Relative Policy)' },
                               { value: 'rlvr', label: 'RLVR (Verifiable Rewards)' },
                               { value: 'dad', label: 'DAD (Decoupled Analytical Dense)' }
                           ]}
                        />
                     </div>
                  </div>
               </div>

               {/* Quantization & Optimization */}
               <div className="bg-zinc-900/50 border border-white/5 rounded-[40px] p-8 shadow-2xl space-y-8">
                  <h3 className="text-xs font-black text-emerald-400 uppercase tracking-[0.3em] flex items-center gap-2"><ShieldCheck size={14} /> Optimization</h3>
                  <div className="space-y-6">
                     <div className="space-y-2">
                        <label className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest">Quantization</label>
                        <CustomSelect 
                           value={config.quantization} 
                           onChange={(val) => setConfig({ ...config, quantization: val })}
                           options={[
                              { value: 'nf4', label: '4-bit (NF4)' },
                              { value: 'fp16', label: '16-bit (Half-precision)' },
                              { value: 'bf16', label: 'BFloat16 (Recommended for A100+)' }
                           ]}
                        />
                     </div>
                     <label className="flex items-center gap-3 p-3 bg-black/20 rounded-2xl border border-white/5 cursor-pointer">
                        <input type="checkbox" checked={config.use_gradient_checkpointing} onChange={e => setConfig({ ...config, use_gradient_checkpointing: e.target.checked })} className="accent-emerald-500" />
                        <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Gradient Checkpointing</span>
                     </label>
                  </div>
               </div>

               <div className="md:col-span-3 flex justify-between items-center py-4 px-4 bg-zinc-900/80 border border-white/10 rounded-[32px]">
                  <div className="flex gap-8">
                     <div className="flex flex-col">
                        <span className="text-[10px] text-zinc-600 font-bold uppercase tracking-widest">Target Model</span>
                        <span className="text-xs font-bold text-zinc-200">{modelQuery.split('/').pop()}</span>
                     </div>
                     <div className="flex flex-col">
                        <span className="text-[10px] text-zinc-600 font-bold uppercase tracking-widest">Est VRAM Requirement</span>
                        <span className="text-xs font-bold text-indigo-400">~14.2 GB</span>
                     </div>
                  </div>
                  <button onClick={startTraining} className="px-12 py-5 bg-white text-black rounded-full font-black text-sm uppercase tracking-[0.3em] hover:bg-zinc-200 shadow-2xl shadow-white/10 flex items-center gap-4 transition-all">
                     Launch Training <Play size={18} fill="black" />
                  </button>
               </div>
            </motion.div>
          )}

          {/* Step 4: Training Monitor */}
          {step === 4 && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="h-full flex flex-col gap-6">
               <div className="flex gap-6 shrink-0">
                  <div className="flex-1 bg-zinc-900/50 border border-white/5 rounded-[40px] p-8 flex items-center justify-between shadow-2xl">
                     <div className="flex items-center gap-6">
                        <div className="w-16 h-16 rounded-3xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center relative">
                           <div className="absolute inset-2 border-2 border-indigo-500/40 rounded-xl animate-pulse" />
                           <Activity size={24} className="text-indigo-400" />
                        </div>
                        <div>
                           <p className="text-[10px] font-black text-zinc-400 uppercase tracking-[0.4em]">Training Unit Active</p>
                           <h2 className="text-2xl font-black text-white mt-1">Job ID: {jobId}</h2>
                        </div>
                     </div>
                     <div className="flex gap-8 px-8">
                        <div className="text-right">
                           <p className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">Status</p>
                           <p className="text-sm font-black text-emerald-400 uppercase tracking-widest">{status}</p>
                        </div>
                        <div className="text-right">
                           <p className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">MLflow Run</p>
                           <p className="text-xs font-bold text-indigo-400 cursor-pointer hover:underline">View in Dashboard</p>
                        </div>
                     </div>
                  </div>
               </div>

               <div className="flex-1 min-h-0 flex gap-6">
                  {/* Logs */}
                  <div className="flex-1 bg-zinc-900/50 border border-white/5 rounded-[40px] flex flex-col overflow-hidden shadow-2xl">
                     <div className="px-8 py-4 border-b border-white/5 flex items-center justify-between shrink-0 bg-black/20">
                        <h3 className="text-[10px] font-black text-zinc-400 uppercase tracking-[0.3em] flex items-center gap-2"><Terminal size={14} /> Hyper-parameter Stream</h3>
                        <div className="flex gap-2">
                           <div className="w-2 h-2 rounded-full bg-red-400" />
                           <div className="w-2 h-2 rounded-full bg-amber-400" />
                           <div className="w-2 h-2 rounded-full bg-emerald-400" />
                        </div>
                     </div>
                     <div ref={logsRef} className="flex-1 overflow-y-auto p-8 font-mono text-[11px] leading-relaxed text-zinc-500 space-y-1.5 scrollbar-hide">
                        {logs.map((l, i) => (
                          <div key={i} className="flex gap-4">
                             <span className="text-zinc-800 select-none">{i+1}</span>
                             <span className="text-zinc-400 break-words">{l}</span>
                          </div>
                        ))}
                        {logs.length === 0 && <p className="opacity-80 italic">Attaching to stream thread...</p>}
                     </div>
                  </div>

                  {/* MLflow Iframe Sidebar */}
                  <div className="w-[480px] bg-zinc-900 border border-white/10 rounded-[40px] overflow-hidden shadow-2xl flex flex-col">
                     <div className="p-6 border-b border-white/5 flex items-center gap-3">
                        <BarChart3 size={18} className="text-indigo-400" />
                        <span className="text-[10px] font-black uppercase tracking-widest">MLflow Metric Sync</span>
                     </div>
                     <iframe src="http://localhost:5000" className="flex-1 w-full bg-white opacity-90" />
                  </div>
               </div>
            </motion.div>
          )}

        </AnimatePresence>
      </div>

      {/* Persistent Bottom Bar: History & Adapters */}
      {step < 4 && (
        <div className="h-20 shrink-0 border-t border-white/5 bg-black/60 backdrop-blur-md px-10 flex items-center justify-between">
           <div className="flex items-center gap-6">
              <div className="flex items-center gap-2 text-zinc-600 hover:text-white cursor-pointer transition-colors">
                 <History size={16} />
                 <span className="text-[10px] font-black uppercase tracking-widest">Recent Jobs</span>
              </div>
              <div className="h-4 w-px bg-white/5" />
              <div className="flex items-center gap-4">
                 <span className="text-[10px] font-black text-zinc-800 uppercase tracking-[0.2em]">Stored Adapters</span>
                 <div className="flex gap-2">
                    {/* Mock adapter slots */}
                    {[1,2].map(i => <div key={i} className="w-6 h-6 rounded-lg bg-zinc-900 border border-white/10 flex items-center justify-center"><FileJson size={10} className="text-zinc-700" /></div>)}
                    <div className="w-6 h-6 rounded-lg border border-dashed border-white/10 flex items-center justify-center"><Plus size={10} className="text-zinc-800" /></div>
                 </div>
              </div>
           </div>
           
           <div className="flex items-center gap-4 text-zinc-400 font-mono text-[9px]">
              <span className="flex items-center gap-1.5"><ShieldCheck size={10} className="text-emerald-500" /> GPU: Unified Driver</span>
              <span className="flex items-center gap-1.5"><Cpu size={10} className="text-indigo-500" /> Kernels: HF/Unsloth-RS</span>
           </div>
        </div>
      )}
    </div>
  );
}
