"use client";

import { useState } from 'react';
import { Loader2, Printer, RefreshCw } from 'lucide-react';

export default function Home() {
  const [formData, setFormData] = useState({
    partNumber: "ANTIGRVTY 001",
    quantity: 888,
    serialNumber: "999888777",
    mfgDate: "05/06/2026",
    lotNumber: "AG-20260506",
    supplierName: "GOOGLE INC.",
    supplierAddress1: "DeepMind Lab",
    supplierAddress2: "1600 Amphitheatre Pkwy",
    supplierCityStateZip: "Mountain View, CA",
    countryOfOrigin: "US",
    packer: "AI-AGENT",
    internalCode: "DEMO_ZPL_GENERATOR_01"
  });

  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const generateLabel = async () => {
    setLoading(true);
    setError(null);
    
    try {
      // Build traceabilityNumber on the frontend for this demo before sending, 
      // or we can let backend do it. We planned for backend, but passing it is easier if we don't change API route.
      // Wait, in my route.ts, I expect `data.traceabilityNumber`. I should construct it here.
      const qty_padded = String(formData.quantity).padStart(6, '0');
      const parts = formData.mfgDate.split('/');
      const date_compact = parts.length === 3 ? parts[2] + parts[0] + parts[1] : '00000000';
      const supp_prefix = formData.supplierName.substring(0, 5).toUpperCase();
      const traceabilityNumber = `${formData.partNumber}     ${supp_prefix}${qty_padded}${date_compact}${formData.serialNumber}`;

      const payload = { ...formData, traceabilityNumber };

      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to generate');
      }

      setImageUrl(result.imageBase64);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100 p-6 md:p-12 font-sans selection:bg-indigo-500/30">
      <div className="max-w-7xl mx-auto space-y-8">
        
        {/* Header */}
        <header className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-light tracking-tight text-white mb-2">
              ZPL <span className="font-bold text-indigo-400">Generator</span>
            </h1>
            <p className="text-neutral-400 text-sm">Dynamic label generation with Labelary API</p>
          </div>
          <div className="h-12 w-12 rounded-full bg-indigo-500/10 flex items-center justify-center border border-indigo-500/20 shadow-[0_0_15px_rgba(99,102,241,0.2)]">
            <Printer className="w-6 h-6 text-indigo-400" />
          </div>
        </header>

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Left: Form (Glassmorphism) */}
          <div className="lg:col-span-7 bg-neutral-900/50 backdrop-blur-xl border border-neutral-800 rounded-2xl p-6 shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 opacity-50" />
            
            <h2 className="text-lg font-medium mb-6 text-neutral-200 flex items-center gap-2">
              Label Parameters
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {Object.entries(formData).map(([key, value]) => (
                <div key={key} className="space-y-1.5">
                  <label className="text-xs font-medium text-neutral-400 uppercase tracking-wider">
                    {key.replace(/([A-Z])/g, ' $1').trim()}
                  </label>
                  <input
                    type="text"
                    name={key}
                    value={value}
                    onChange={handleChange}
                    className="w-full bg-neutral-950/50 border border-neutral-800 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all text-neutral-200"
                  />
                </div>
              ))}
            </div>

            <div className="mt-8">
              <button
                onClick={generateLabel}
                disabled={loading}
                className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-medium py-3 px-4 rounded-xl shadow-[0_0_20px_rgba(79,70,229,0.3)] transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <RefreshCw className="w-5 h-5" />
                    Generate Label
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Right: Preview */}
          <div className="lg:col-span-5 flex flex-col">
            <div className="flex-1 bg-neutral-900/30 backdrop-blur-md border border-neutral-800/50 rounded-2xl p-6 flex flex-col items-center justify-center min-h-[400px] relative">
              <h2 className="absolute top-6 left-6 text-sm font-medium text-neutral-400 uppercase tracking-wider">Preview</h2>
              
              {error && (
                <div className="bg-red-500/10 border border-red-500/20 text-red-400 px-4 py-3 rounded-lg text-sm max-w-sm text-center">
                  {error}
                </div>
              )}

              {!imageUrl && !error && !loading && (
                <div className="text-neutral-500 flex flex-col items-center gap-3">
                  <Printer className="w-12 h-12 opacity-20" />
                  <p className="text-sm">Click generate to view label</p>
                </div>
              )}

              {loading && (
                <div className="flex flex-col items-center gap-4">
                  <div className="w-12 h-12 border-4 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin" />
                  <p className="text-sm text-indigo-400 animate-pulse">Rendering ZPL...</p>
                </div>
              )}

              {imageUrl && !loading && !error && (
                <div className="w-full max-w-md bg-white rounded-lg p-2 shadow-2xl animate-in fade-in zoom-in duration-500">
                  {/* The image is a label designed for 4x6, so it's a 2:3 aspect ratio */}
                  <img 
                    src={imageUrl} 
                    alt="Generated ZPL Label" 
                    className="w-full h-auto object-contain rounded border border-neutral-200"
                  />
                </div>
              )}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
