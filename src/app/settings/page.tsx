'use client';
import React, { useState, useEffect } from 'react';
import { Save, Key, Globe, Shield, Info, Check } from 'lucide-react';
import { motion } from 'framer-motion';

export default function Settings() {
  const [awsKey, setAwsKey] = useState('');
  const [awsSecret, setAwsSecret] = useState('');
  
  const [hfToken, setHfToken] = useState('');
  const [openRouterKey, setOpenRouterKey] = useState('');
  const [openAiKey, setOpenAiKey] = useState('');

  const [awsSaved, setAwsSaved] = useState(false);
  const [apiSaved, setApiSaved] = useState(false);

  useEffect(() => {
     if (typeof window !== 'undefined') {
        setAwsKey(localStorage.getItem('aws_access_key') || '');
        setAwsSecret(localStorage.getItem('aws_secret_key') || '');
        setHfToken(localStorage.getItem('hf_token') || '');
        setOpenRouterKey(localStorage.getItem('openrouter_key') || '');
        setOpenAiKey(localStorage.getItem('openai_key') || '');
     }
  }, []);

  const saveAws = () => {
     localStorage.setItem('aws_access_key', awsKey);
     localStorage.setItem('aws_secret_key', awsSecret);
     setAwsSaved(true);
     setTimeout(() => setAwsSaved(false), 2000);
  };

  const saveGlobalApi = () => {
     localStorage.setItem('hf_token', hfToken);
     localStorage.setItem('openrouter_key', openRouterKey);
     localStorage.setItem('openai_key', openAiKey);
     setApiSaved(true);
     setTimeout(() => setApiSaved(false), 2000);
  };

  return (
    <div className="h-full overflow-y-auto w-full">
      <div className="p-10 max-w-5xl mx-auto w-full pb-20">
      <header className="mb-10">
        <h1 className="text-4xl font-extrabold tracking-tight text-white mb-2">Cloud Configurations</h1>
        <p className="text-zinc-400 text-sm">Manage Identity profiles, AWS IAM tokens, and Hugging Face connectivity.</p>
      </header>

      <div className="space-y-8">
        {/* AWS Credentials */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="bg-zinc-900 border border-white/5 rounded-2xl overflow-hidden shadow-2xl">
           <div className="p-6 border-b border-white/5 flex items-center gap-3 bg-zinc-950/50">
             <div className="p-2 bg-orange-500/10 rounded-lg"><Key className="text-orange-400" size={20} /></div>
             <h2 className="text-lg font-semibold text-white">AWS Integration</h2>
           </div>
           
           <div className="p-6">
              <div className="mb-6 p-4 bg-blue-500/10 border border-blue-500/20 rounded-xl flex gap-3 text-sm text-blue-200">
                 <Info size={18} className="shrink-0 mt-0.5" />
                 <div>
                    <strong>Guide to fetching AWS Keys:</strong>
                    <ol className="list-decimal ml-4 mt-2 space-y-1 text-blue-300">
                       <li>Login to AWS Management Console and navigate to IAM (Identity and Access Management).</li>
                       <li>Create a specific User with bounded EC2 Provisioning permissions (e.g. `AmazonEC2FullAccess`).</li>
                       <li>Generate an Access Key for CLI/API interactions.</li>
                       <li>Paste the Access Key ID and Secret Key below.</li>
                    </ol>
                 </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                 <div>
                    <label className="block text-sm font-medium text-zinc-400 mb-2">Access Key ID</label>
                    <input 
                      type="password" 
                      placeholder="AKIAIOSFODNN7EXAMPLE"
                      className="w-full bg-black/50 border border-white/10 rounded-lg px-4 py-2.5 text-white placeholder-zinc-600 focus:outline-none focus:border-indigo-500 transition-colors"
                      value={awsKey}
                      onChange={e => setAwsKey(e.target.value)}
                    />
                 </div>
                 <div>
                    <label className="block text-sm font-medium text-zinc-400 mb-2">Secret Access Key</label>
                    <input 
                      type="password" 
                      placeholder="wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY"
                      className="w-full bg-black/50 border border-white/10 rounded-lg px-4 py-2.5 text-white placeholder-zinc-600 focus:outline-none focus:border-indigo-500 transition-colors"
                      value={awsSecret}
                      onChange={e => setAwsSecret(e.target.value)}
                    />
                 </div>
              </div>
           </div>
           <div className="px-6 py-4 bg-black/20 border-t border-white/5 flex justify-end">
              <button onClick={saveAws} className="flex items-center gap-2 bg-white text-black hover:bg-zinc-200 px-6 py-2 rounded-lg text-sm font-medium transition-colors shadow-lg shadow-white/10">
                {awsSaved ? <><Check size={16} className="text-green-600" /> Saved</> : <><Save size={16} /> Save AWS Profile</>}
              </button>
           </div>
        </motion.div>

        {/* Global APIs */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-zinc-900 border border-white/5 rounded-2xl overflow-hidden shadow-2xl">
           <div className="p-6 border-b border-white/5 flex items-center gap-3 bg-zinc-950/50">
             <div className="p-2 bg-indigo-500/10 rounded-lg"><Globe className="text-indigo-400" size={20} /></div>
             <h2 className="text-lg font-semibold text-white">Global Inference Providers</h2>
           </div>
           
           <div className="p-6 space-y-6">
               <div>
                  <label className="block text-sm font-medium text-zinc-400 mb-2">Hugging Face Write Token</label>
                  <input 
                    type="password" 
                    placeholder="hf_xxxxxxxxxxxxxxxxxxx"
                    value={hfToken}
                    onChange={e => setHfToken(e.target.value)}
                    className="w-full max-w-lg bg-black/50 border border-white/10 rounded-lg px-4 py-2.5 text-white placeholder-zinc-600 focus:outline-none focus:border-indigo-500 transition-colors"
                  />
               </div>
               <div>
                  <label className="block text-sm font-medium text-zinc-400 mb-2">OpenRouter API Key</label>
                  <input 
                    type="password" 
                    placeholder="sk-or-v1-xxxxxxxxxxxxxxxx"
                    value={openRouterKey}
                    onChange={e => setOpenRouterKey(e.target.value)}
                    className="w-full max-w-lg bg-black/50 border border-white/10 rounded-lg px-4 py-2.5 text-white placeholder-zinc-600 focus:outline-none focus:border-indigo-500 transition-colors"
                  />
               </div>
               <div>
                  <label className="block text-sm font-medium text-zinc-400 mb-2">OpenAI API Key</label>
                  <input 
                    type="password" 
                    placeholder="sk-xxxxxxxxxxxxxxxxxxx"
                    value={openAiKey}
                    onChange={e => setOpenAiKey(e.target.value)}
                    className="w-full max-w-lg bg-black/50 border border-white/10 rounded-lg px-4 py-2.5 text-white placeholder-zinc-600 focus:outline-none focus:border-indigo-500 transition-colors"
                  />
               </div>
           </div>
           
           <div className="px-6 py-4 bg-black/20 border-t border-white/5 flex justify-end">
              <button onClick={saveGlobalApi} className="flex items-center gap-2 bg-indigo-500 text-white hover:bg-indigo-600 px-6 py-2 rounded-lg text-sm font-medium transition-colors shadow-lg shadow-indigo-500/20">
                {apiSaved ? <><Check size={16} /> Saved Securely</> : <><Shield size={16} /> Update Secure Vault</>}
              </button>
           </div>
        </motion.div>
        </div>
      </div>
    </div>
  );
}
