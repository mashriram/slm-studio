'use client';
import React from 'react';
import { BarChart3, ExternalLink } from 'lucide-react';

export default function MLflowPage() {
  return (
    <div className="flex flex-col h-full bg-[#020202] text-white">
      {/* Header */}
      <div className="px-6 md:px-10 pt-8 pb-4 shrink-0 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-white/5">
        <div>
          <h1 className="text-2xl md:text-4xl font-black tracking-tight text-white mb-1 flex items-center gap-3">
             <BarChart3 className="text-indigo-400" /> Experiment Metrics
          </h1>
          <p className="text-zinc-500 font-medium text-sm md:text-base">Track training runs, compare models, and review artifacts via MLflow.</p>
        </div>
        <a 
          href="http://localhost:5000" 
          target="_blank" 
          rel="noreferrer"
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600/10 hover:bg-indigo-600/20 text-indigo-400 rounded-xl text-sm font-bold transition-colors"
        >
          Open in New Tab <ExternalLink size={16} />
        </a>
      </div>

      {/* Embedded MLflow */}
      <div className="flex-1 min-h-0 bg-white">
        <iframe 
          src="http://localhost:5000" 
          className="w-full h-full border-none" 
          title="MLflow Tracking Server"
        />
      </div>
    </div>
  );
}
