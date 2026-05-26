'use client';
import React, { useState, useEffect, useRef } from 'react';
import { 
  Send, 
  Trash2, 
  PlusCircle, 
  Settings, 
  MessageCircle, 
  User, 
  Terminal, 
  Cpu, 
  ChevronRight, 
  Loader2, 
  Copy, 
  CheckCircle2, 
  Sparkles, 
  Layout, 
  Maximize2,
  Clock,
  Zap,
  Activity,
  ShieldCheck
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { CustomSelect } from '@/components/CustomSelect';
import { usePersistedState } from '@/hooks/usePersistedState';

const BACKEND_API = 'http://localhost:4000/chat/inference';

type Message = { role: 'user' | 'assistant'; content: string; metrics?: { tokens: number; timeMs: number; tps: number } };
type ChatSession = { id: string; name: string; messages: Message[]; createdAt: number };

export default function Chat() {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<number | null>(null);

  // Inference Settings
  const [provider, setProvider] = usePersistedState('chat-provider', 'huggingface');
  const [model, setModel] = usePersistedState('chat-model', 'meta-llama/Meta-Llama-3-8B-Instruct');
  const [systemPrompt, setSystemPrompt] = usePersistedState('chat-sysprompt', 'You are a helpful, professional AI coding assistant.');
  const [temperature, setTemperature] = usePersistedState('chat-temp', 0.7);
  const [maxTokens, setMaxTokens] = usePersistedState('chat-tokens', 2048);
  const [servingEngine, setServingEngine] = usePersistedState('chat-serving-engine', 'litserve');
  const [localModels, setLocalModels] = useState<string[]>([]);

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch('http://localhost:8003/adapters')
      .then(r => r.json())
      .then(data => setLocalModels(data.map((d: any) => d.name)))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const checkServingStatus = () => {
      fetch('http://localhost:8003/serving-status')
        .then(r => r.json())
        .then(data => {
          if (data.loaded && data.model_id) {
             setProvider('litserve');
             setModel(data.model_id);
             if (data.engine) {
                setServingEngine(data.engine);
             }
          }
        })
        .catch(() => {});
    };
    checkServingStatus();
    const interval = setInterval(checkServingStatus, 5000);
    return () => clearInterval(interval);
  }, [setProvider, setModel, setServingEngine]);

  // Load sessions from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('chat_sessions');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setSessions(parsed);
        if (parsed.length > 0) setActiveSessionId(parsed[0].id);
      } catch {}
    }
  }, []);

  // Save sessions to localStorage
  useEffect(() => {
    if (sessions.length > 0) {
      localStorage.setItem('chat_sessions', JSON.stringify(sessions));
    }
  }, [sessions]);

  useEffect(() => {
    scrollRef.current?.scrollTo(0, scrollRef.current.scrollHeight);
  }, [activeSessionId, sessions, loading]);

  const activeSession = sessions.find(s => s.id === activeSessionId) || null;

  const createNewSession = () => {
    const newSess: ChatSession = { id: Date.now().toString(), name: 'New Conversation', messages: [], createdAt: Date.now() };
    setSessions(prev => [newSess, ...prev]);
    setActiveSessionId(newSess.id);
  };

  const deleteSession = (id: string) => {
    setSessions(prev => prev.filter(s => s.id !== id));
    if (activeSessionId === id) setActiveSessionId(null);
  };

  const sendMessage = async () => {
    if (!input.trim() || !activeSessionId || loading) return;

    const userMsg: Message = { role: 'user', content: input };
    const updatedSessions = sessions.map(s => {
      if (s.id === activeSessionId) {
        return { ...s, messages: [...s.messages, userMsg], name: s.messages.length === 0 ? input.slice(0, 30) + '...' : s.name };
      }
      return s;
    });
    setSessions(updatedSessions);
    setInput('');
    setLoading(true);

    try {
      const apiKey = provider === 'openai' ? localStorage.getItem('openai_key') : provider === 'google' ? localStorage.getItem('google_key') : localStorage.getItem('openrouter_key');
      const hfToken = localStorage.getItem('hf_token');

      const res = await fetch(BACKEND_API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: input,
          systemPrompt,
          provider,
          model,
          temperature,
          maxTokens,
          servingEngine,
          apiKey: provider === 'huggingface' ? hfToken : apiKey
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || data.detail || 'Inference error');

      const assistantMsg: Message = { 
        role: 'assistant', 
        content: data.content, 
        metrics: data.metrics 
      };

      setSessions(prev => prev.map(s => {
        if (s.id === activeSessionId) return { ...s, messages: [...s.messages, assistantMsg] };
        return s;
      }));
    } catch (err: any) {
       const errorMsg: Message = { role: 'assistant', content: `❌ Error: ${err.message}` };
       setSessions(prev => prev.map(s => {
         if (s.id === activeSessionId) return { ...s, messages: [...s.messages, errorMsg] };
         return s;
       }));
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text: string, idx: number) => {
    navigator.clipboard.writeText(text);
    setCopiedId(idx);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="flex h-screen bg-black text-white overflow-hidden">
      
      {/* Session Sidebar */}
      <div className="w-80 border-r border-white/5 bg-zinc-950/50 flex flex-col shrink-0">
        <div className="p-6">
           <button 
             onClick={createNewSession}
             className="w-full py-4 bg-indigo-600/10 border border-indigo-500/20 hover:bg-indigo-600/20 text-indigo-400 font-bold text-xs uppercase tracking-[0.2em] rounded-2xl flex items-center justify-center gap-3 transition-all"
           >
             <PlusCircle size={16} /> New Session
           </button>
        </div>
        
        <div className="flex-1 overflow-y-auto px-4 space-y-2 scrollbar-hide pb-4">
           {sessions.map(s => (
             <div 
               key={s.id} 
               onClick={() => setActiveSessionId(s.id)}
               className={`group flex items-center justify-between p-4 rounded-2xl cursor-pointer transition-all border ${activeSessionId === s.id ? 'bg-indigo-600/10 border-indigo-500/20 text-indigo-100 shadow-lg' : 'border-transparent text-zinc-500 hover:text-zinc-300 hover:bg-white/5'}`}
             >
               <div className="flex items-center gap-3 truncate">
                 <MessageCircle size={16} className={activeSessionId === s.id ? 'text-indigo-400' : 'text-zinc-700'} />
                 <span className="text-sm font-medium truncate">{s.name}</span>
               </div>
               <button onClick={(e) => { e.stopPropagation(); deleteSession(s.id); }} className="opacity-0 group-hover:opacity-100 hover:text-red-500 transition-all">
                  <Trash2 size={14} />
               </button>
             </div>
           ))}
        </div>

        <div className="p-6 border-t border-white/5 bg-black/40">
           <div className="flex items-center gap-3 text-zinc-600">
              <div className="w-8 h-8 rounded-full bg-zinc-800 border border-white/5 flex items-center justify-center">
                 <User size={14} />
              </div>
              <div className="flex-1 min-w-0">
                 <p className="text-[10px] font-bold uppercase tracking-widest leading-none">Local User</p>
                 <p className="text-[10px] opacity-40 truncate">v2026.4 Production</p>
              </div>
           </div>
        </div>
      </div>

      {/* Main Chat Interface */}
      <div className="flex-1 flex flex-col min-w-0 bg-[#020202]">
        
        {/* Active Header */}
        <div className="px-8 py-5 border-b border-white/5 flex items-center justify-between backdrop-blur-xl bg-black/40 z-10 shrink-0">
           <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-2xl bg-indigo-600/20 border border-indigo-500/20 flex items-center justify-center">
                 <Cpu size={20} className="text-indigo-400" />
              </div>
              <div>
                 <h2 className="text-sm font-black text-white uppercase tracking-[0.2em]">{activeSession ? activeSession.name : 'Inference Studio'}</h2>
                 <p className="text-[10px] text-zinc-600 font-mono flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse" />
                    {model}
                 </p>
              </div>
           </div>
           
           <div className="flex items-center gap-2">
              <button className="p-2.5 rounded-xl hover:bg-white/5 text-zinc-600 transition-all"><Maximize2 size={16} /></button>
              <div className="h-4 w-px bg-white/5 mx-2" />
              <button className="p-2.5 rounded-xl bg-white/5 border border-white/10 text-white flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest"><Settings size={14} /> Settings</button>
           </div>
        </div>

        {/* Message View */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto px-8 py-8 space-y-8 scroll-smooth scrollbar-hide">
           {activeSession?.messages.length === 0 && (
             <div className="h-full flex flex-col items-center justify-center text-center gap-8 max-w-2xl mx-auto">
                <div className="relative">
                   <div className="absolute inset-0 bg-indigo-500/10 blur-[80px] rounded-full" />
                   <Sparkles size={64} strokeWidth={1} className="text-indigo-400 relative" />
                </div>
                <div className="space-y-3">
                   <h1 className="text-3xl font-black text-white tracking-tight">AI Inference Console</h1>
                   <p className="text-zinc-500 leading-relaxed font-medium">Connect to Llama 3, Mistral, or Gemini via HF & OpenRouter. Monitor real-time performance metrics for every token generated.</p>
                </div>
                <div className="grid grid-cols-2 gap-4 w-full">
                   {[
                     { l: 'Explain QLoRA', d: 'Get technical deep-dives' },
                     { l: 'Optimize Dataset', d: 'Analysis & refactoring' },
                   ].map(ex => (
                     <button key={ex.l} onClick={() => setInput(ex.l)} className="p-6 rounded-[32px] bg-zinc-900/50 border border-white/5 hover:border-indigo-500/30 text-left transition-all group">
                        <p className="text-sm font-bold text-zinc-200 group-hover:text-indigo-400 transition-colors mb-1">{ex.l}</p>
                        <p className="text-[10px] text-zinc-600 uppercase tracking-widest">{ex.d}</p>
                     </button>
                   ))}
                </div>
             </div>
           )}

           {activeSession?.messages.map((msg, i) => (
             <motion.div 
               initial={{ opacity: 0, y: 10 }} 
               animate={{ opacity: 1, y: 0 }} 
               key={i} 
               className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} group`}
             >
                <div className={`max-w-[85%] lg:max-w-[70%] space-y-2`}>
                   <div className={`relative px-6 py-4 rounded-[28px] ${msg.role === 'user' ? 'bg-indigo-600 text-white shadow-xl shadow-indigo-600/10' : 'bg-zinc-900/80 border border-white/5 text-zinc-200 backdrop-blur-md'}`}>
                      <p className="text-base font-medium leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                      
                      {msg.role === 'assistant' && (
                        <button 
                          onClick={() => copyToClipboard(msg.content, i)}
                          className="absolute -right-12 top-4 p-2 rounded-lg text-zinc-800 hover:text-indigo-400 transition-all opacity-0 group-hover:opacity-100"
                        >
                           {copiedId === i ? <CheckCircle2 size={16} /> : <Copy size={16} />}
                        </button>
                      )}
                   </div>
                   
                   {msg.role === 'assistant' && msg.metrics && (
                     <div className="flex items-center gap-4 px-4 text-[10px] font-mono text-zinc-600">
                        <div className="flex items-center gap-1.5"><Clock size={10} /> {msg.metrics.timeMs}ms</div>
                        <div className="flex items-center gap-1.5"><Zap size={10} className="text-amber-500" /> {msg.metrics.tps} toks/s</div>
                        <div className="flex items-center gap-1.5"><Activity size={10} className="text-indigo-500" /> {msg.metrics.tokens} tokens</div>
                     </div>
                   )}
                </div>
             </motion.div>
           ))}

           {loading && (
             <div className="flex justify-start">
                <div className="bg-zinc-900/40 border border-white/5 px-6 py-4 rounded-[28px] flex items-center gap-4">
                   <div className="flex gap-1.5">
                      <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce" />
                      <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce [animation-delay:-0.15s]" />
                      <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce [animation-delay:-0.3s]" />
                   </div>
                   <span className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-600">Neural Synthesis...</span>
                </div>
             </div>
           )}
        </div>

        {/* Input Dock */}
        <div className="px-8 pb-8 shrink-0">
           <div className="max-w-4xl mx-auto relative group">
              <div className="absolute inset-0 bg-indigo-600/10 blur-[40px] rounded-[32px] opacity-0 group-focus-within:opacity-100 transition-opacity" />
              <div className="relative bg-zinc-900 border border-white/10 rounded-[32px] p-2 flex items-end gap-2 focus-within:border-indigo-500/50 transition-all">
                 <textarea 
                   rows={1}
                   value={input}
                   onChange={e => setInput(e.target.value)}
                   onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
                   placeholder="Enter your query... (Llama 3 Instruct Loaded)"
                   className="flex-1 bg-transparent px-6 py-4 text-sm font-medium text-white outline-none resize-none max-h-64 scrollbar-hide"
                 />
                 <button 
                   disabled={!input.trim() || loading}
                   onClick={sendMessage}
                   className="w-12 h-12 rounded-2xl bg-indigo-600 hover:bg-indigo-500 disabled:bg-zinc-800 disabled:text-zinc-600 text-white flex items-center justify-center transition-all shrink-0 shadow-lg shadow-indigo-600/20 active:scale-95"
                 >
                    <Send size={18} />
                 </button>
              </div>
           </div>
           
           <div className="max-w-4xl mx-auto mt-4 px-6 flex items-center justify-between text-[10px] font-bold text-zinc-700 uppercase tracking-widest">
              <div className="flex gap-6">
                 <span className="flex items-center gap-1.5 hover:text-zinc-400 cursor-pointer transition-colors"><Terminal size={12} /> System Context</span>
                 <span className="flex items-center gap-1.5 hover:text-zinc-400 cursor-pointer transition-colors"><Cpu size={12} /> Hardware Offload</span>
              </div>
              <span className="opacity-40">SLM Operations Kernel v2.0</span>
           </div>
        </div>

      </div>

      {/* Right Sidebar: Settings Overlay (Implicit in layout or explicitly added) */}
      <div className="w-[320px] border-l border-white/5 bg-zinc-950/50 flex flex-col shrink-0 overflow-y-auto scrollbar-hide">
         <div className="p-8">
            <h3 className="text-sm font-black text-zinc-400 uppercase tracking-[0.3em] mb-8">Parameters</h3>
            
            <div className="space-y-8">
               <div className="space-y-3">
                  <label className="text-xs font-black text-zinc-400 uppercase tracking-widest ml-1">Inference Provider</label>
                  <CustomSelect
                     value={provider}
                     onChange={setProvider}
                     options={[
                        { value: 'huggingface', label: 'HuggingFace API' },
                        { value: 'openrouter', label: 'OpenRouter (Pro)' },
                        { value: 'google', label: 'Google Gemini' },
                        { value: 'openai', label: 'OpenAI GPT' },
                        { value: 'litserve', label: 'LitServe (Local)' }
                     ]}
                  />
               </div>

               {provider === 'litserve' && (
                  <div className="space-y-3 bg-zinc-900/50 backdrop-blur-md p-4 rounded-3xl border border-white/5 shadow-2xl">
                     <label className="text-[10px] font-black text-indigo-400 uppercase tracking-widest ml-1 flex items-center gap-1.5">
                        <Zap size={10} className="text-indigo-400" /> Serving Engine
                     </label>
                     <CustomSelect
                        value={servingEngine}
                        onChange={setServingEngine}
                        options={[
                           { value: 'litserve', label: 'LitServe Worker' },
                           { value: 'vllm', label: 'vLLM Engine' },
                           { value: 'llama.cpp', label: 'llama.cpp GGUF' }
                        ]}
                     />
                     <div className="text-[10px] text-zinc-500 font-mono mt-1">
                        Active: <span className="text-indigo-400 font-bold">{servingEngine.toUpperCase()}</span>
                      </div>
                  </div>
               )}

               <div className="space-y-3">
                  <label className="text-xs font-black text-zinc-400 uppercase tracking-widest ml-1">Foundation Model</label>
                  {provider === 'litserve' && localModels.length > 0 ? (
                     <CustomSelect
                        value={model}
                        onChange={setModel}
                        options={[
                           { value: model, label: `Hub Mode: ${model}` },
                           ...localModels.map(m => ({ value: m, label: `Local Adapter: ${m}` }))
                        ]}
                     />
                  ) : (
                     <input type="text" value={model} onChange={e => setModel(e.target.value)} className="w-full bg-black/40 border border-white/10 rounded-2xl px-4 py-3 text-sm text-zinc-200 outline-none" />
                  )}
               </div>

               <div className="space-y-3">
                  <label className="text-xs font-black text-zinc-400 uppercase tracking-widest ml-1">System Prompt</label>
                  <textarea value={systemPrompt} onChange={e => setSystemPrompt(e.target.value)} rows={4} className="w-full bg-black/40 border border-white/10 rounded-2xl px-4 py-3 text-xs leading-relaxed text-zinc-300 outline-none resize-none font-medium h-32" />
               </div>

               <div className="space-y-6 pt-4">
                  <div className="space-y-4">
                     <div className="flex justify-between text-xs font-black text-zinc-400 uppercase tracking-widest">
                        <span>Temperature</span>
                        <span className="text-indigo-400">{temperature}</span>
                     </div>
                     <input type="range" min="0" max="1" step="0.1" value={temperature} onChange={e => setTemperature(parseFloat(e.target.value))} className="w-full accent-indigo-500 bg-zinc-900 h-1 rounded-full appearance-none" />
                  </div>

                  <div className="space-y-4">
                     <div className="flex justify-between text-xs font-black text-zinc-400 uppercase tracking-widest">
                        <span>Max Response</span>
                        <span className="text-purple-400">{maxTokens}</span>
                     </div>
                     <input type="range" min="512" max="8192" step="512" value={maxTokens} onChange={e => setMaxTokens(parseInt(e.target.value))} className="w-full accent-purple-500 bg-zinc-900 h-1 rounded-full appearance-none" />
                  </div>
               </div>

               <div className="pt-8">
                  <div className="p-6 bg-indigo-500/5 border border-indigo-500/10 rounded-[32px] space-y-4">
                     <div className="flex items-center gap-3">
                        <ShieldCheck size={18} className="text-indigo-400" />
                        <span className="text-[10px] font-black uppercase tracking-widest">Safety Filters</span>
                     </div>
                     <p className="text-[10px] text-zinc-600 font-medium leading-relaxed">System-level safety checks are active. All queries are proxied via encrypted slm-backend.</p>
                  </div>
               </div>
            </div>
         </div>
      </div>

    </div>
  );
}
