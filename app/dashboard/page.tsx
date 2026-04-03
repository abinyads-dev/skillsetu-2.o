  "use client";

import React, { useState } from 'react';
import { FileText, Type, Loader2, Zap } from 'lucide-react';
// Import the server action from app/actions/convert
import { processFile } from '../actions/convert';

export default function DashboardPage() {
  const [loadingType, setLoadingType] = useState<string | null>(null);
  const [extractedContent, setExtractedContent] = useState("");

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>, type: string) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoadingType(type);
    const formData = new FormData();
    formData.append("file", file);

    try {
      const result = await processFile(formData);
      if (result.text) {
        setExtractedContent(result.text);
        alert(`Successfully converted: ${file.name}`);
        console.log("Full Content:", result.text);
      } else {
        alert(result.error);
      }
    } catch (err) {
      alert("Something went wrong with the conversion.");
    } finally {
      setLoadingType(null);
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* LEFT/CENTER CONTENT (Your existing stats/charts go here) */}
        <div className="md:col-span-2 space-y-6">
           <h1 className="text-2xl font-bold">Dashboard</h1>
           <div className="p-10 bg-gray-100 rounded-3xl border-2 border-dashed border-gray-300 flex items-center justify-center">
             <p className="text-gray-500 italic">Your main dashboard content...</p>
           </div>
           
           {/* Result Preview Box (Appears after conversion) */}
           {extractedContent && (
             <div className="p-4 bg-gray-900 text-green-400 rounded-2xl font-mono text-xs h-40 overflow-y-auto border-t-4 border-green-500">
               <p className="mb-2 text-white font-bold">// EXTRACTED CONTENT:</p>
               {extractedContent}
             </div>
           )}
        </div>

        {/* RIGHT SIDEBAR: QUICK ACTIONS */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 mb-4">
            <Zap className="text-yellow-500" size={20} fill="currentColor" />
            <h2 className="text-xl font-bold text-gray-800">Quick Actions</h2>
          </div>

          {/* TEXT CONVERSION BUTTON */}
          <label className="flex items-center justify-between p-4 bg-blue-50 border border-blue-100 rounded-2xl cursor-pointer hover:bg-blue-100 transition-all group shadow-sm">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-blue-600 text-white rounded-xl group-hover:scale-105 transition-transform shadow-lg shadow-blue-200">
                {loadingType === 'txt' ? <Loader2 className="animate-spin" size={22}/> : <Type size={22} />}
              </div>
              <div>
                <p className="font-bold text-blue-900">Text Conversion</p>
                <p className="text-xs text-blue-600 font-medium">Process .txt files</p>
              </div>
            </div>
            {/* Hidden Input that makes the button work */}
            <input 
              type="file" 
              accept=".txt" 
              className="hidden" 
              onChange={(e) => handleFileChange(e, 'txt')} 
              disabled={!!loadingType}
            />
          </label>

          {/* DOCX CONVERSION BUTTON */}
          <label className="flex items-center justify-between p-4 bg-purple-50 border border-purple-100 rounded-2xl cursor-pointer hover:bg-purple-100 transition-all group shadow-sm">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-purple-600 text-white rounded-xl group-hover:scale-105 transition-transform shadow-lg shadow-purple-200">
                {loadingType === 'docx' ? <Loader2 className="animate-spin" size={22}/> : <FileText size={22} />}
              </div>
              <div>
                <p className="font-bold text-purple-900">Docx Conversion</p>
                <p className="text-xs text-purple-600 font-medium">Extract from Word</p>
              </div>
            </div>
            {/* Hidden Input that makes the button work */}
            <input 
              type="file" 
              accept=".docx" 
              className="hidden" 
              onChange={(e) => handleFileChange(e, 'docx')}
              disabled={!!loadingType}
            />
          </label>

          <p className="text-[10px] text-center text-gray-400 mt-4 uppercase tracking-widest font-bold">
            Powered by SkillSetu AI
          </p>
        </div>

      </div>
    </div>
  );
}