'use client';
import React, { useState } from 'react';
import { Cloud, Server, Rocket, Play, RefreshCw, Box } from 'lucide-react';
import { motion } from 'framer-motion';
import { CustomSelect } from '@/components/CustomSelect';
import { usePersistedState } from '@/hooks/usePersistedState';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: any[]) {
  return twMerge(clsx(inputs));
}

export default function Deploy() {
  const [deployTarget, setDeployTarget] = usePersistedState<'local'|'aws'>('dep-target', 'aws');
  const [modelSource, setModelSource] = usePersistedState('dep-model', '');
  const [instanceSize, setInstanceSize] = usePersistedState('dep-instance', 'g4dn.xlarge (1 T4 GPU)');

  return (
    <div className="p-10 max-w-6xl mx-auto w-full">
      <header className="mb-10">
        <h1 className="text-4xl font-extrabold tracking-tight text-white mb-2">Cloud Provisioning Hub</h1>
        <p className="text-zinc-400 text-sm">Deploy Hub artifacts or local adapters via LitServe and vLLM dynamically.</p>
      </header>
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column Config */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-zinc-900 border border-white/5 rounded-2xl p-6">
            <h3 className="text-lg font-semibold text-white mb-4">Model Source</h3>
            <div className="space-y-4">
               <div>
                  <label className="block text-sm uppercase tracking-wider text-zinc-400 font-bold mb-2">Hub ID or Checkpoint Path</label>
                  <input type="text" value={modelSource} onChange={e => setModelSource(e.target.value)} placeholder="e.g. meta-llama/Llama-3-8b" className="w-full bg-black/50 border border-white/10 rounded-lg px-4 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500" />
               </div>
            </div>
            
            <div className="mt-8">
               <h3 className="text-sm font-semibold text-white mb-3">Deployment Target</h3>
               <div className="flex bg-black/50 p-1 rounded-lg border border-white/10">
                  <button onClick={() => setDeployTarget('local')} className={cn("flex-1 py-2 text-sm font-medium rounded-md transition-all flex items-center justify-center gap-2", deployTarget === 'local' ? "bg-zinc-800 text-white shadow" : "text-zinc-400 hover:text-zinc-200")}>
                    <Server size={16} /> Local LitServe
                  </button>
                  <button onClick={() => setDeployTarget('aws')} className={cn("flex-1 py-2 text-sm font-medium rounded-md transition-all flex items-center justify-center gap-2", deployTarget === 'aws' ? "bg-orange-500/20 text-orange-400 shadow" : "text-zinc-400 hover:text-zinc-200")}>
                    <Cloud size={16} /> AWS g4dn
                  </button>
               </div>
            </div>

            {deployTarget === 'aws' && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="mt-6 pt-6 border-t border-white/5 space-y-4">
                 <div>
                    <label className="block text-xs uppercase tracking-wider text-zinc-500 font-bold mb-2">Instance Size</label>
                    <CustomSelect 
                       value={instanceSize} 
                       onChange={setInstanceSize}
                       options={[
                          { value: 'g4dn.xlarge (1 T4 GPU)', label: 'g4dn.xlarge (1 T4 GPU)' },
                          { value: 'g5.2xlarge (1 A10G GPU)', label: 'g5.2xlarge (1 A10G GPU)' },
                          { value: 'p4d.24xlarge (8 A100 GPU)', label: 'p4d.24xlarge (8 A100 GPU)' }
                       ]}
                    />
                 </div>
                 <div className="flex items-center gap-3">
                    <input type="checkbox" defaultChecked className="rounded border-white/10 bg-black/50 accent-orange-500 w-4 h-4" />
                    <span className="text-sm text-zinc-400">Launch with vLLM Accelerator</span>
                 </div>
              </motion.div>
            )}

            <button 
              onClick={async () => {
                if (deployTarget === 'local') {
                  try {
                    const res = await fetch('http://localhost:8003/serve', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        model_path: modelSource || 'meta-llama/Meta-Llama-3-8B-Instruct',
                        config: {
                          model: { repo_id: modelSource || 'meta-llama/Meta-Llama-3-8B-Instruct' },
                          data: { dataset_repo_id: 'dummy/minimal' }
                        },
                        port: 8000,
                        use_vllm: false
                      })
                    });
                    if (res.ok) {
                      localStorage.setItem('chat-provider', '"litserve"');
                      alert('Model deployed on local LitServe at port 8000! Chat inference locked to Local.');
                    } else {
                      alert('Deployment failed: ' + await res.text());
                    }
                  } catch (e: any) {
                    alert('Error deploying: ' + e.message);
                  }
                } else {
                  alert('AWS deployment not fully configured yet.');
                }
              }}
              className={cn("w-full mt-8 py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2 shadow-lg transition-all", deployTarget === 'aws' ? 'bg-orange-500 hover:bg-orange-600 text-white shadow-orange-500/20' : 'bg-indigo-500 hover:bg-indigo-600 text-white shadow-indigo-500/20')}
            >
               <Rocket size={18} /> Process Deployment
            </button>
          </div>
        </div>

        {/* Right Column Instances List */}
        <div className="lg:col-span-2">
           <div className="bg-zinc-900 border border-white/5 rounded-2xl overflow-hidden h-full">
              <div className="p-6 border-b border-white/5 flex items-center justify-between">
                <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                  <Box className="text-zinc-400" size={20} /> Active Provisions
                </h2>
                <button className="text-zinc-400 hover:text-white p-2 bg-black/30 rounded-lg"><RefreshCw size={16} /></button>
              </div>
              <div className="p-6">
                 <div className="text-center py-20 border border-dashed border-white/10 rounded-xl bg-black/20">
                    <Cloud className="mx-auto text-zinc-600 mb-4" size={48} />
                    <h3 className="text-zinc-300 font-medium mb-1">No Active Cloud Infrastructures</h3>
                    <p className="text-sm text-zinc-500">Trigger a deployment payload to spin up an EC2 or local instance.</p>
                 </div>
              </div>
           </div>
        </div>

      </div>
    </div>
  );
}
