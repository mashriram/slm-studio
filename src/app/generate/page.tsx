'use client';
import React, { useState, useEffect, useRef } from 'react';
import { Wand2, Layers, FileText, UploadCloud, CheckCircle2, Edit3, PlusSquare, Search, Download, Loader2, X, AlertCircle, Settings2, Shield, Zap, Sparkles, Terminal } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { CustomSelect } from '@/components/CustomSelect';
import { usePersistedState } from '@/hooks/usePersistedState';

const GEN_API = 'http://localhost:8001';
const TUNE_API = 'http://localhost:8003';

export default function Generate() {
  const [activeTab, setActiveTab] = usePersistedState<'generate' | 'modify'>('gen-tab', 'generate');

  // Generic Inference Config
  const [providers, setProviders] = useState<string[]>(['groq', 'openrouter', 'openai', 'google', 'huggingface']);
  const [providerDefaults, setProviderDefaults] = useState<Record<string, string>>({});
  const [provider, setProvider] = usePersistedState('gen-provider', 'openrouter');
  const [model, setModel] = usePersistedState('gen-model', 'meta-llama/llama-3.1-8b-instruct:free');
  const [samples, setSamples] = usePersistedState('gen-samples', 10);
  const [temperature, setTemperature] = usePersistedState('gen-temp', 0.7);
  
  // Generation Specific
  const [instruction, setInstruction] = usePersistedState('gen-instruction', 'Generate high-quality instructions and responses based on the provided files.');
  const [agentic, setAgentic] = usePersistedState('gen-agentic', false);
  const [useRag, setUseRag] = usePersistedState('gen-useRag', false);
  const [conserveTokens, setConserveTokens] = usePersistedState('gen-conserve', false);
  const [rateLimit, setRateLimit] = usePersistedState('gen-rateLimit', 0);
  const [mcpServers, setMcpServers] = usePersistedState('gen-mcp', '');
  const [taskType, setTaskType] = usePersistedState('gen-taskType', 'sft');
  const [useNemo, setUseNemo] = usePersistedState('gen-useNemo', false);
  
  // HF Export Options (for Generate)
  const [hfExportRepo, setHfExportRepo] = usePersistedState('gen-hfRepo', '');
  const [hfExportConfig, setHfExportConfig] = usePersistedState('gen-hfConfig', 'default');
  const [hfExportSplit, setHfExportSplit] = usePersistedState('gen-hfSplit', 'train');
  const [hfExportPrivate, setHfExportPrivate] = usePersistedState('gen-hfPrivate', false);
  const [hfExportAppend, setHfExportAppend] = usePersistedState('gen-hfAppend', false);

  // Modify Specific
  const [modRepo, setModRepo] = usePersistedState('mod-repo', '');
  const [modOp, setModOp] = usePersistedState<'append_rows' | 'add_column'>('mod-op', 'append_rows');
  const [modGenMode, setModGenMode] = usePersistedState('mod-genMode', true);
  const [modInstruction, setModInstruction] = usePersistedState('mod-instruction', '');
  const [modNewCol, setModNewCol] = usePersistedState('mod-newCol', '');
  const [modRows, setModRows] = usePersistedState('mod-rows', 10);
  const [modConfig, setModConfig] = usePersistedState('mod-config', 'default');
  const [modSplit, setModSplit] = usePersistedState('mod-split', 'train');
  const [modManualData, setModManualData] = usePersistedState('mod-manualData', '[]');

  // Shared State
  const [files, setFiles] = useState<File[]>([]);
  const [demoFile, setDemoFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [wsLogs, setWsLogs] = useState<string[]>([]);
  const [hfInfoLoading, setHfInfoLoading] = useState(false);
  const [availableConfigs, setAvailableConfigs] = useState<string[]>([]);
  const [availableSplits, setAvailableSplits] = useState<string[]>([]);

  const fileRef = useRef<HTMLInputElement>(null);
  const demoRef = useRef<HTMLInputElement>(null);
  const logsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch(`${GEN_API}/api/v1/models`)
      .then(r => r.json())
      .then(data => {
        if (data.providers) setProviders(data.providers);
        if (data.defaults) {
          setProviderDefaults(data.defaults);
          if (data.defaults[provider]) setModel(data.defaults[provider]);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (providerDefaults[provider]) setModel(providerDefaults[provider]);
  }, [provider]);

  // WebSocket logs listener
  useEffect(() => {
    if (!loading) return;
    const ws = new WebSocket(`ws://localhost:8001/ws/logs`);
    ws.onmessage = (e) => {
      setWsLogs(prev => [...prev.slice(-100), e.data]);
      logsRef.current?.scrollTo(0, logsRef.current.scrollHeight);
    };
    return () => ws.close();
  }, [loading]);

  const fetchHfInfo = async (repo: string) => {
    if (!repo) return;
    setHfInfoLoading(true);
    try {
      const token = localStorage.getItem('hf_token') || '';
      const res = await fetch(`${GEN_API}/api/v1/dataset/info?repo_id=${encodeURIComponent(repo)}${token ? `&token=${token}` : ''}`);
      if (res.ok) {
        const data = await res.json();
        setAvailableConfigs(data.configs || ['default']);
        if (data.splits && data.configs && data.splits[data.configs[0]]) {
           setAvailableSplits(data.splits[data.configs[0]]);
        }
      }
    } catch {}
    setHfInfoLoading(false);
  };

  const getApiKey = () => {
    if (provider === 'openai') return localStorage.getItem('openai_key') || '';
    if (provider === 'google') return localStorage.getItem('google_key') || '';
    return localStorage.getItem('openrouter_key') || '';
  };

  const runGenerate = async () => {
    setLoading(true);
    setResult(null);
    setWsLogs([]);
    try {
      const form = new FormData();
      form.append('prompt', instruction);
      form.append('provider', provider);
      form.append('model', model);
      form.append('temperature', temperature.toString());
      form.append('count', samples.toString());
      form.append('agentic', agentic.toString());
      form.append('use_rag', useRag.toString());
      form.append('conserve_tokens', conserveTokens.toString());
      form.append('rate_limit', rateLimit.toString());
      form.append('task_type', taskType);
      form.append('use_nemo', useNemo.toString());
      if (mcpServers) form.append('mcp_servers', mcpServers);
      
      const apiKey = getApiKey();
      if (apiKey) form.append('api_key', apiKey);
      
      if (hfExportRepo) {
        form.append('hf_repo_id', hfExportRepo);
        form.append('hf_token', localStorage.getItem('hf_token') || '');
        form.append('hf_private', hfExportPrivate.toString());
        form.append('hf_append', hfExportAppend.toString());
        form.append('hf_config', hfExportConfig);
        form.append('hf_split', hfExportSplit);
      }
      
      files.forEach(f => form.append('files', f));
      if (demoFile) form.append('demo_file', demoFile);

      const res = await fetch(`${GEN_API}/api/v1/generate`, { method: 'POST', body: form });
      if (!res.ok) throw new Error(await res.text());
      setResult(await res.json());
    } catch (err: any) {
      setResult({ success: false, message: err.message });
    } finally {
      setLoading(false);
    }
  };

  const runModify = async () => {
    setLoading(true);
    setResult(null);
    setWsLogs([]);
    try {
      const payload = {
        repo_id: modRepo,
        token: localStorage.getItem('hf_token') || '',
        operation: modOp,
        config_name: modConfig,
        split: modSplit,
        generative_mode: modGenMode,
        provider: provider,
        model: model,
        api_key: getApiKey(),
        instruction: modInstruction,
        new_column_name: modNewCol,
        num_rows: modRows,
        data: modGenMode ? null : JSON.parse(modManualData),
      };

      const res = await fetch(`${GEN_API}/api/v1/dataset/modify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(await res.text());
      setResult(await res.json());
    } catch (err: any) {
      setResult({ success: false, message: err.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-black text-white overflow-hidden">
      {/* Header */}
      <div className="px-8 pt-8 pb-4 shrink-0">
        <div className="flex items-end justify-between">
          <div>
            <h1 className="text-4xl font-extrabold tracking-tight bg-gradient-to-r from-indigo-400 to-cyan-400 bg-clip-text text-transparent mb-1">
              Data Synthesis Engine
            </h1>
            <p className="text-zinc-500 text-sm font-medium">Generate or transform instruction datasets with LLMs.</p>
          </div>
          <div className="flex bg-zinc-900/80 backdrop-blur-md border border-white/10 p-1 rounded-2xl shadow-xl">
            <button 
              onClick={() => setActiveTab('generate')} 
              className={`px-6 py-2.5 rounded-xl text-sm font-bold transition-all duration-300 flex items-center gap-2 ${activeTab === 'generate' ? 'bg-indigo-600 text-white shadow-lg' : 'text-zinc-500 hover:text-zinc-300'}`}
            >
              <Sparkles size={16} /> Generate
            </button>
            <button 
              onClick={() => setActiveTab('modify')} 
              className={`px-6 py-2.5 rounded-xl text-sm font-bold transition-all duration-300 flex items-center gap-2 ${activeTab === 'modify' ? 'bg-indigo-600 text-white shadow-lg' : 'text-zinc-500 hover:text-zinc-300'}`}
            >
              <Edit3 size={16} /> Modify Dataset
            </button>
          </div>
        </div>
      </div>

      <div className="flex flex-1 min-h-0 px-8 pb-8 gap-6">
        {/* Left: Configuration Sidebar */}
        <div className="w-[340px] shrink-0 flex flex-col gap-4 overflow-y-auto pr-1 pb-4 scrollbar-hide">
          
          {/* Inference Panel */}
          <div className="bg-zinc-900/50 border border-white/5 rounded-3xl p-6 backdrop-blur-sm shadow-2xl">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xs font-black text-zinc-500 uppercase tracking-[0.2em] flex items-center gap-2">
                <Settings2 size={14} className="text-indigo-400" /> Inference Config
              </h3>
            </div>
            
            <div className="space-y-5">
              <div className="space-y-2">
                <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider ml-1">LLM Provider</label>
                <CustomSelect
                  value={provider}
                  onChange={setProvider}
                  options={providers.map(p => ({ value: p, label: p }))}
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider ml-1">Model String</label>
                <div className="relative">
                  <input 
                    type="text" 
                    value={model} 
                    onChange={e => setModel(e.target.value)}
                    className="w-full bg-black/40 border border-white/10 rounded-2xl px-4 py-3 text-sm text-zinc-200 outline-none focus:border-indigo-500/50 transition-colors pl-10" 
                  />
                  <Zap size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-600" />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider ml-1">Dataset Task Target</label>
                <CustomSelect
                  value={taskType}
                  onChange={setTaskType}
                  options={[
                    { value: 'sft', label: 'SFT (Supervised Fine-Tuning)' },
                    { value: 'dpo', label: 'DPO (Direct Preference Optimization)' },
                    { value: 'grpo', label: 'GRPO (Group Relative Policy)' },
                    { value: 'rlvr', label: 'RLVR (Verifiable Rewards)' }
                  ]}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider ml-1">Pairs / Rows</label>
                  <input 
                    type="number" 
                    value={samples} 
                    onChange={e => setSamples(Number(e.target.value))}
                    className="w-full bg-black/40 border border-white/10 rounded-2xl px-4 py-3 text-sm text-zinc-200 outline-none focus:border-indigo-500/50 transition-colors" 
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider ml-1">Temp</label>
                  <input 
                    type="number" 
                    step={0.1}
                    value={temperature} 
                    onChange={e => setTemperature(Number(e.target.value))}
                    className="w-full bg-black/40 border border-white/10 rounded-2xl px-4 py-3 text-sm text-zinc-200 outline-none focus:border-indigo-500/50 transition-colors" 
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Advanced / Features Panel */}
          <div className="bg-zinc-900/50 border border-white/5 rounded-3xl p-6 backdrop-blur-sm shadow-2xl">
            <h3 className="text-xs font-black text-zinc-500 uppercase tracking-[0.2em] mb-6 flex items-center gap-2">
              <Shield size={14} className="text-cyan-400" /> Advanced Options
            </h3>
            
            <div className="space-y-4">
              <label className="flex items-center gap-3 p-3 bg-black/20 rounded-2xl border border-white/5 cursor-pointer hover:bg-black/40 transition-colors group">
                <input type="checkbox" checked={agentic} onChange={e => setAgentic(e.target.checked)} className="accent-indigo-500 h-4 w-4 rounded" />
                <div className="flex-1">
                  <p className="text-xs font-bold text-zinc-200 group-hover:text-white transition-colors">Agentic Mode</p>
                  <p className="text-xs text-zinc-400">Enables recursive reasoning & tool use</p>
                </div>
              </label>

              <label className="flex items-center gap-3 p-3 bg-black/20 rounded-2xl border border-white/5 cursor-pointer hover:bg-black/40 transition-colors group">
                <input type="checkbox" checked={useRag} onChange={e => setUseRag(e.target.checked)} className="accent-indigo-500 h-4 w-4 rounded" />
                <div className="flex-1">
                  <p className="text-xs font-bold text-zinc-200 group-hover:text-white transition-colors">Apply RAG</p>
                  <p className="text-xs text-zinc-400">Ground generation in uploaded files</p>
                </div>
              </label>

              <label className="flex items-center gap-3 p-3 bg-black/20 rounded-2xl border border-white/5 cursor-pointer hover:bg-black/40 transition-colors group">
                <input type="checkbox" checked={useNemo} onChange={e => setUseNemo(e.target.checked)} className="accent-indigo-500 h-4 w-4 rounded" />
                <div className="flex-1">
                  <p className="text-xs font-bold text-zinc-200 group-hover:text-white transition-colors">NeMo SDG Critique-Refine</p>
                  <p className="text-xs text-zinc-400">NVIDIA NeMo SDG Critique & Refine steps</p>
                </div>
              </label>

              <div className="pt-2 space-y-3">
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-zinc-600 uppercase tracking-wider ml-1">Rate Limit (req/min)</label>
                  <input 
                    type="number" 
                    value={rateLimit} 
                    onChange={e => setRateLimit(Number(e.target.value))}
                    className="w-full bg-black/20 border border-white/5 rounded-xl px-3 py-2 text-xs text-zinc-300 outline-none" 
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-zinc-600 uppercase tracking-wider ml-1">MCP Servers (JSON)</label>
                  <input 
                    type="text" 
                    value={mcpServers} 
                    onChange={e => setMcpServers(e.target.value)}
                    placeholder='["http://..."]'
                    className="w-full bg-black/20 border border-white/5 rounded-xl px-3 py-2 text-xs text-zinc-300 outline-none" 
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Context / IO Panel */}
          <div className="bg-zinc-900/50 border border-white/5 rounded-3xl p-6 backdrop-blur-sm shadow-2xl">
            <h3 className="text-xs font-black text-zinc-500 uppercase tracking-[0.2em] mb-6 flex items-center gap-2">
              <UploadCloud size={14} className="text-purple-400" /> {activeTab === 'generate' ? 'Source / Export' : 'Modification Target'}
            </h3>

            {activeTab === 'generate' ? (
              <div className="space-y-5">
                <div className="space-y-3">
                  <div 
                    onClick={() => fileRef.current?.click()}
                    className="border-2 border-dashed border-white/10 rounded-2xl p-4 text-center cursor-pointer hover:border-indigo-500/30 hover:bg-indigo-500/5 transition-all group"
                  >
                    <UploadCloud size={24} className="mx-auto text-zinc-600 mb-2 group-hover:text-indigo-400 transition-colors" />
                    <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">{files.length > 0 ? `${files.length} Files` : 'Upload Context'}</p>
                    <input ref={fileRef} type="file" multiple className="hidden" onChange={e => setFiles(Array.from(e.target.files || []))} />
                  </div>
                  
                  <div 
                    onClick={() => demoRef.current?.click()}
                    className="border border-white/5 bg-black/20 rounded-2xl p-3 text-center cursor-pointer hover:bg-black/40 transition-all flex items-center gap-3 px-4"
                  >
                    <FileText size={16} className="text-zinc-600" />
                    <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest truncate">{demoFile ? demoFile.name : 'Few-Shot Demo (CSV)'}</p>
                    <input ref={demoRef} type="file" className="hidden" onChange={e => setDemoFile(e.target.files?.[0] || null)} />
                  </div>
                </div>

                <div className="h-px bg-white/5 mx-2" />

                <div className="space-y-4">
                  <p className="text-[10px] font-bold text-zinc-700 uppercase tracking-widest ml-1">Push to HF (Optional)</p>
                  <input 
                    type="text" 
                    placeholder="Repo ID (user/ds)" 
                    value={hfExportRepo} 
                    onBlur={() => fetchHfInfo(hfExportRepo)}
                    onChange={e => setHfExportRepo(e.target.value)}
                    className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-2.5 text-xs text-zinc-200" 
                  />
                  {hfExportRepo && (
                    <div className="grid grid-cols-2 gap-3">
                      <div className="flex-1">
                        <CustomSelect 
                          value={hfExportConfig} 
                          onChange={setHfExportConfig}
                          options={availableConfigs.map(c => ({ value: c, label: c }))}
                        />
                      </div>
                      <div className="flex-1">
                        <CustomSelect 
                          value={hfExportSplit} 
                          onChange={setHfExportSplit}
                          options={availableSplits.map(s => ({ value: s, label: s }))}
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-5">
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-zinc-600 uppercase tracking-wider ml-1">Target HF Repo ID</label>
                  <input 
                    type="text" 
                    placeholder="e.g. HuggingFaceH4/ultrachat" 
                    value={modRepo} 
                    onBlur={() => fetchHfInfo(modRepo)}
                    onChange={e => setModRepo(e.target.value)}
                    className="w-full bg-black/40 border border-white/10 rounded-2xl px-4 py-3 text-sm" 
                  />
                </div>
                {modRepo && (
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-zinc-600 uppercase tracking-wider ml-1">Config</label>
                      <CustomSelect 
                        value={modConfig} 
                        onChange={setModConfig}
                        options={availableConfigs.map(c => ({ value: c, label: c }))}
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-zinc-600 uppercase tracking-wider ml-1">Split</label>
                      <CustomSelect 
                        value={modSplit} 
                        onChange={setModSplit}
                        options={availableSplits.map(s => ({ value: s, label: s }))}
                      />
                    </div>
                  </div>
                )}
                
                <div className="flex bg-black/40 p-1 rounded-xl border border-white/5">
                  <button onClick={() => setModOp('append_rows')} className={`flex-1 py-1.5 rounded-lg text-[10px] font-bold transition-all ${modOp === 'append_rows' ? 'bg-zinc-800 text-white' : 'text-zinc-600'}`}>Append Rows</button>
                  <button onClick={() => setModOp('add_column')} className={`flex-1 py-1.5 rounded-lg text-[10px] font-bold transition-all ${modOp === 'add_column' ? 'bg-zinc-800 text-white' : 'text-zinc-600'}`}>Add Column</button>
                </div>

                <label className="flex items-center gap-2 text-[10px] text-zinc-500 uppercase tracking-widest font-bold cursor-pointer">
                  <input type="checkbox" checked={modGenMode} onChange={e => setModGenMode(e.target.checked)} className="accent-indigo-500" />
                  Use Generative Mode
                </label>
              </div>
            )}
          </div>

          {/* Action Button */}
          <button 
            disabled={loading}
            onClick={activeTab === 'generate' ? runGenerate : runModify}
            className="w-full py-5 bg-gradient-to-tr from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 disabled:opacity-50 text-white font-black text-sm uppercase tracking-[0.3em] rounded-3xl shadow-2xl shadow-indigo-600/20 active:scale-95 transition-all flex items-center justify-center gap-3"
          >
            {loading ? <Loader2 size={18} className="animate-spin" /> : activeTab === 'generate' ? <Wand2 size={18} /> : <Edit3 size={18} />}
            {loading ? 'Synthesizing...' : activeTab === 'generate' ? 'Execute Synthesis' : 'Apply Modification'}
          </button>
        </div>

        {/* Right: Prompt & Results Output */}
        <div className="flex-1 flex flex-col gap-6 min-h-0">
          
          {/* Main Input Area */}
          <div className="bg-zinc-900/50 border border-white/5 rounded-[40px] p-8 backdrop-blur-xl shadow-2xl flex flex-col shrink-0">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xs font-black text-zinc-500 uppercase tracking-[0.3em] flex items-center gap-2">
                <Terminal size={16} className="text-indigo-400" /> 
                {activeTab === 'generate' ? 'Generation Instruction' : modOp === 'add_column' ? 'Column Instruction' : 'Row Generation Logic'}
              </h3>
            </div>
            
            <textarea 
              value={activeTab === 'generate' ? instruction : modInstruction}
              onChange={e => activeTab === 'generate' ? setInstruction(e.target.value) : setModInstruction(e.target.value)}
              placeholder={activeTab === 'generate' 
                ? "Describe the target dataset structure and persona..." 
                : "e.g. 'Generate a sentiment score for each row based on the text column'"}
              className="w-full bg-transparent text-xl font-medium text-zinc-200 placeholder:text-zinc-700 outline-none resize-none min-h-[120px] scrollbar-hide py-2"
            />

            {activeTab === 'modify' && modOp === 'add_column' && (
              <div className="mt-4 flex items-center gap-4 bg-black/40 p-4 rounded-3xl border border-white/5">
                <div className="shrink-0 text-[10px] font-black text-indigo-400 uppercase tracking-widest pl-2">New Column:</div>
                <input 
                  type="text" 
                  value={modNewCol} 
                  onChange={e => setModNewCol(e.target.value)}
                  placeholder="e.g. summary_es" 
                  className="bg-transparent text-sm font-bold text-white outline-none flex-1" 
                />
              </div>
            )}

            {!modGenMode && activeTab === 'modify' && (
              <div className="mt-4 flex flex-col gap-2">
                <label className="text-[10px] font-black text-zinc-600 uppercase tracking-widest ml-4">Manual JSON Data</label>
                <textarea 
                  value={modManualData} 
                  onChange={e => setModManualData(e.target.value)}
                  className="w-full bg-black/40 border border-white/5 rounded-3xl p-4 text-xs font-mono text-indigo-300 outline-none h-32" 
                />
              </div>
            )}
          </div>

          {/* Results Panel */}
          <div className="flex-1 bg-zinc-900/50 border border-white/5 rounded-[40px] backdrop-blur-xl shadow-2xl flex flex-col overflow-hidden relative">
            <div className="px-8 py-6 border-b border-white/5 flex items-center justify-between shrink-0">
               <div className="flex items-center gap-4">
                  <h3 className="text-sm font-black text-white uppercase tracking-[0.2em]">Output Pipeline</h3>
                  {result?.success && (
                    <div className="flex items-center gap-1.5 bg-green-500/10 border border-green-500/20 px-3 py-1 rounded-full">
                      <CheckCircle2 size={12} className="text-green-500" />
                      <span className="text-[10px] font-bold text-green-500 uppercase tracking-widest">Success</span>
                    </div>
                  )}
               </div>
               
               <div className="flex items-center gap-3">
                  {result?.data && (
                    <button onClick={() => {
                        const blob = new Blob([JSON.stringify(result.data, null, 2)], { type: 'application/json' });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a'); a.href = url; a.download = 'synthesized_data.json'; a.click();
                    }} className="flex items-center gap-2 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 px-4 py-2 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all">
                      <Download size={12} /> Export JSON
                    </button>
                  )}
               </div>
            </div>

            <div className="flex-1 overflow-y-auto scrollbar-hide">
              {loading && wsLogs.length > 0 && (
                <div ref={logsRef} className="p-8 font-mono text-xs text-zinc-500 space-y-1.5">
                  {wsLogs.map((log, i) => (
                    <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} key={i} className="flex gap-4">
                      <span className="text-zinc-800 shrink-0 select-none">[{new Date().toLocaleTimeString().split(' ')[0]}]</span>
                      <span className="text-zinc-400 break-words">{log}</span>
                    </motion.div>
                  ))}
                  <div className="flex items-center gap-3 text-indigo-400 pt-4">
                     <Loader2 size={12} className="animate-spin" />
                     <span className="text-[10px] font-black uppercase tracking-widest">Synthesizing vectors...</span>
                  </div>
                </div>
              )}

              {loading && wsLogs.length === 0 && (
                <div className="h-full flex flex-col items-center justify-center gap-4 text-zinc-600">
                  <div className="relative">
                    <div className="absolute inset-0 bg-indigo-500/20 blur-3xl animate-pulse" />
                    <Loader2 size={48} className="animate-spin text-indigo-500 relative" />
                  </div>
                  <p className="text-sm font-black uppercase tracking-[0.4em]">Initializing Core</p>
                </div>
              )}

              {!loading && !result && (
                <div className="h-full flex flex-col items-center justify-center gap-4 text-zinc-800">
                  <Layers size={80} strokeWidth={1} className="opacity-10" />
                  <div className="text-center">
                    <p className="text-sm font-black uppercase tracking-[0.4em] opacity-40">Pipeline Idle</p>
                    <p className="text-xs font-medium opacity-20 mt-2">Configure environment and execute synthesis</p>
                  </div>
                </div>
              )}

              {!loading && result && (
                <div className="p-8">
                  {result.success === false ? (
                    <div className="bg-red-500/5 border border-red-500/20 rounded-[32px] p-8 flex flex-col items-center text-center gap-4">
                       <AlertCircle size={40} className="text-red-500/50" />
                       <div className="space-y-2">
                          <p className="text-sm font-bold text-red-200">Execution Failed</p>
                          <p className="text-xs text-red-500/70 font-mono break-all max-w-md">{result.message}</p>
                       </div>
                    </div>
                  ) : (
                    <div className="space-y-6">
                       <div className="bg-indigo-500/5 border border-white/5 rounded-[40px] p-8">
                          <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-4">Synthesis Summary</p>
                          <h4 className="text-2xl font-bold mb-2">{result.message || 'Operation sequence complete.'}</h4>
                          <p className="text-sm text-zinc-500">Processed {result.generated_count || result.data?.length || 0} samples into the pipeline interface.</p>
                       </div>

                       {result.data && Array.isArray(result.data) && (
                         <div className="grid grid-cols-1 gap-4">
                            {result.data.slice(0, 10).map((item, idx) => (
                              <motion.div 
                                initial={{ opacity: 0, y: 20 }} 
                                animate={{ opacity: 1, y: 0 }} 
                                transition={{ delay: idx * 0.05 }}
                                key={idx} 
                                className="bg-black/40 border border-white/5 rounded-[32px] p-6 hover:border-indigo-500/20 transition-all group"
                              >
                                 <div className="flex flex-col gap-4">
                                   {Object.entries(item).map(([k, v]) => (
                                     <div key={k} className="flex flex-col gap-1.5">
                                       <span className="text-[10px] font-black text-zinc-600 uppercase tracking-widest flex items-center gap-2">
                                          <div className="w-1 h-1 rounded-full bg-indigo-500/40" /> {k}
                                       </span>
                                       <div className="text-sm text-zinc-400 leading-relaxed font-medium bg-white/5 p-4 rounded-2xl group-hover:bg-indigo-500/5 transition-colors">
                                          {typeof v === 'string' ? v : JSON.stringify(v)}
                                       </div>
                                     </div>
                                   ))}
                                 </div>
                              </motion.div>
                            ))}
                            {result.data.length > 10 && (
                              <div className="text-center py-8">
                                <p className="text-[10px] font-black text-zinc-700 uppercase tracking-[0.4em]">+{result.data.length - 10} more samples in cache</p>
                              </div>
                            )}
                         </div>
                       )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
