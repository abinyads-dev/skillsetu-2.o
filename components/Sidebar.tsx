 "use client";

import React, { useState } from 'react';
import { FileText, Type, Loader2 } from 'lucide-react';
import { processFile } from '../app/actions/convert';

export function Sidebar() {
  const [loading, setLoading] = useState<string | null>(null);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>, type: string) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(type);
    const formData = new FormData();
    formData.append("file", file);

    const result = await processFile(formData);
    
    if (result.text) {
      alert("Conversion Successful! Check console for text.");
      console.log("Converted Text:", result.text);
    } else {
      alert(result.error);
    }
    setLoading(null);
  };

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-gray-800">Quick Actions</h2>
      
      {/* TEXT CONVERSION BUTTON */}
      <label className="flex items-center justify-between p-4 bg-blue-50 border border-blue-100 rounded-2xl cursor-pointer hover:bg-blue-100 transition-all group">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-600 text-white rounded-xl group-hover:scale-110 transition-transform">
            {loading === 'txt' ? <Loader2 className="animate-spin" size={22}/> : <Type size={22} />}
          </div>
          <div>
            <p className="font-bold text-blue-900">Text Conversion</p>
            <p className="text-xs text-blue-600">Convert .txt to Document</p>
          </div>
        </div>
        <input type="file" accept=".txt" className="hidden" onChange={(e) => handleFile(e, 'txt')} />
      </label>

      {/* DOCX CONVERSION BUTTON */}
      <label className="flex items-center justify-between p-4 bg-purple-50 border border-purple-100 rounded-2xl cursor-pointer hover:bg-purple-100 transition-all group">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-purple-600 text-white rounded-xl group-hover:scale-110 transition-transform">
            {loading === 'docx' ? <Loader2 className="animate-spin" size={22}/> : <FileText size={22} />}
          </div>
          <div>
            <p className="font-bold text-purple-900">Docx Conversion</p>
            <p className="text-xs text-purple-600">Extract from Word files</p>
          </div>
        </div>
        <input type="file" accept=".docx" className="hidden" onChange={(e) => handleFile(e, 'docx')} />
      </label>
    </div>
  );
}