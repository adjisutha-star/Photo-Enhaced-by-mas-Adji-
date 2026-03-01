/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useCallback, useRef } from 'react';
import { GoogleGenAI } from "@google/genai";
import { 
  Upload, 
  Image as ImageIcon, 
  Sparkles, 
  Download, 
  RefreshCw, 
  ChevronRight, 
  Layers,
  Maximize2,
  User,
  Camera,
  Layout
} from 'lucide-react';
import { useDropzone } from 'react-dropzone';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// --- Types ---

type Pose = 'depan' | 'samping' | 'belakang';
type View = 'sama' | 'full' | 'waist' | 'face';
type AspectRatio = '9:16' | '16:9';

interface GenerationResult {
  id: string;
  url: string;
  timestamp: number;
}

// --- Constants ---

const DEFAULT_COMMAND = "Perjelas foto ini struktur kulit wajahnya bulu halus tampak lebih nyata hasil akhir seperti foto baru dengan kualitas standar";

export default function App() {
  const [image, setImage] = useState<string | null>(null);
  const [command, setCommand] = useState(DEFAULT_COMMAND);
  const [pose, setPose] = useState<Pose>('depan');
  const [view, setView] = useState<View>('sama');
  const [description, setDescription] = useState('');
  const [variations, setVariations] = useState(1);
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('9:16');
  
  const [isGenerating, setIsGenerating] = useState(false);
  const [results, setResults] = useState<GenerationResult[]>([]);
  const [error, setError] = useState<string | null>(null);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        setImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'image/*': ['.jpeg', '.jpg', '.png', '.webp'] },
    multiple: false
  } as any);

  const generateImage = async (isReload = false, reloadId?: string) => {
    if (!image) {
      setError("Silakan unggah foto terlebih dahulu.");
      return;
    }

    setIsGenerating(true);
    setError(null);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      
      const base64Data = image.split(',')[1];
      const mimeType = image.split(';')[0].split(':')[1];

      const promptParts = [
        {
          inlineData: {
            data: base64Data,
            mimeType: mimeType,
          },
        },
        {
          text: `
            Task: Enhance and modify this image based on the following requirements.
            Main Command: ${command}
            Pose: ${pose === 'depan' ? 'Front view' : pose === 'samping' ? 'Side view' : 'Back view'}
            View: ${view === 'sama' ? 'Same as original' : view === 'full' ? 'Full body' : view === 'waist' ? 'Waist to head' : 'Face close-up'}
            Additional Description: ${description}
            Aspect Ratio: ${aspectRatio}
            
            Strictly follow the skin texture enhancement instructions. Ensure fine hairs and skin pores are visible and realistic. The final output should look like a high-quality professional photograph.
          `.trim(),
        },
      ];

      const count = isReload ? 1 : variations;
      const newResults: GenerationResult[] = [];

      for (let i = 0; i < count; i++) {
        const response = await ai.models.generateContent({
          model: 'gemini-2.5-flash-image',
          contents: { parts: promptParts },
          config: {
            imageConfig: {
              aspectRatio: aspectRatio as any,
            }
          }
        });

        let generatedUrl = '';
        for (const part of response.candidates?.[0]?.content?.parts || []) {
          if (part.inlineData) {
            generatedUrl = `data:image/png;base64,${part.inlineData.data}`;
            break;
          }
        }

        if (generatedUrl) {
          newResults.push({
            id: Math.random().toString(36).substr(2, 9),
            url: generatedUrl,
            timestamp: Date.now()
          });
        }
      }

      if (isReload && reloadId) {
        setResults(prev => prev.map(r => r.id === reloadId ? newResults[0] : r));
      } else {
        setResults(prev => [...newResults, ...prev]);
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Gagal menghasilkan gambar. Silakan coba lagi.");
    } finally {
      setIsGenerating(false);
    }
  };

  const downloadImage = (url: string, id: string) => {
    const link = document.createElement('a');
    link.href = url;
    link.download = `by-mas-adji-${id}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen bg-[#0F0F12] text-zinc-100 font-sans selection:bg-emerald-500/30">
      {/* Header */}
      <header className="border-b border-white/5 bg-[#15151A]/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-emerald-500 rounded-lg flex items-center justify-center shadow-lg shadow-emerald-500/20">
              <Sparkles className="w-5 h-5 text-black" />
            </div>
            <h1 className="text-lg font-bold tracking-tight">
              BY <span className="text-emerald-500">MAS ADJI</span>
            </h1>
          </div>
          <div className="flex items-center gap-4 text-xs font-medium text-zinc-400 uppercase tracking-widest">
            <span className="flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              AI Engine Ready
            </span>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8 grid grid-cols-1 lg:grid-cols-[400px_1fr] gap-8">
        {/* Sidebar Controls */}
        <aside className="space-y-6">
          <div className="bg-[#15151A] border border-white/5 rounded-2xl p-6 space-y-6 shadow-xl">
            {/* Image Upload */}
            <div className="space-y-3">
              <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wider flex items-center gap-2">
                <Upload className="w-3.5 h-3.5" />
                Input Image
              </label>
              <div 
                {...getRootProps()} 
                className={cn(
                  "relative aspect-square rounded-xl border-2 border-dashed transition-all cursor-pointer overflow-hidden group",
                  isDragActive ? "border-emerald-500 bg-emerald-500/5" : "border-white/10 hover:border-white/20 bg-white/[0.02]",
                  image ? "border-none" : ""
                )}
              >
                <input {...getInputProps()} />
                {image ? (
                  <>
                    <img src={image} alt="Preview" className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <p className="text-sm font-medium">Ganti Foto</p>
                    </div>
                  </>
                ) : (
                  <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center space-y-3">
                    <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center">
                      <ImageIcon className="w-6 h-6 text-zinc-400" />
                    </div>
                    <div>
                      <p className="text-sm font-medium">Klik atau seret foto</p>
                      <p className="text-xs text-zinc-500 mt-1">PNG, JPG up to 10MB</p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Main Command */}
            <div className="space-y-3">
              <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wider flex items-center gap-2">
                <Layers className="w-3.5 h-3.5" />
                Perintah Utama
              </label>
              <textarea 
                value={command}
                onChange={(e) => setCommand(e.target.value)}
                className="w-full bg-white/[0.03] border border-white/10 rounded-xl p-3 text-sm focus:outline-none focus:border-emerald-500/50 transition-colors min-h-[100px] resize-none"
                placeholder="Masukkan perintah perbaikan..."
              />
            </div>

            {/* Pose & View Grid */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-3">
                <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wider flex items-center gap-2">
                  <User className="w-3.5 h-3.5" />
                  Pose
                </label>
                <select 
                  value={pose}
                  onChange={(e) => setPose(e.target.value as Pose)}
                  className="w-full bg-white/[0.03] border border-white/10 rounded-xl p-2.5 text-sm focus:outline-none focus:border-emerald-500/50 transition-colors appearance-none cursor-pointer"
                >
                  <option value="depan">Depan</option>
                  <option value="samping">Samping</option>
                  <option value="belakang">Belakang</option>
                </select>
              </div>
              <div className="space-y-3">
                <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wider flex items-center gap-2">
                  <Camera className="w-3.5 h-3.5" />
                  Tampilan
                </label>
                <select 
                  value={view}
                  onChange={(e) => setView(e.target.value as View)}
                  className="w-full bg-white/[0.03] border border-white/10 rounded-xl p-2.5 text-sm focus:outline-none focus:border-emerald-500/50 transition-colors appearance-none cursor-pointer"
                >
                  <option value="sama">Sama Foto</option>
                  <option value="full">Full Body</option>
                  <option value="waist">Pinggang-Kepala</option>
                  <option value="face">Wajah Saja</option>
                </select>
              </div>
            </div>

            {/* Description */}
            <div className="space-y-3">
              <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wider flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5" />
                Deskripsi Perubahan Baru
              </label>
              <input 
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full bg-white/[0.03] border border-white/10 rounded-xl p-3 text-sm focus:outline-none focus:border-emerald-500/50 transition-colors"
                placeholder="Contoh: Tambahkan pencahayaan dramatis..."
              />
            </div>

            {/* Output Config */}
            <div className="grid grid-cols-2 gap-4 pt-2">
              <div className="space-y-3">
                <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wider flex items-center gap-2">
                  <Maximize2 className="w-3.5 h-3.5" />
                  Variasi
                </label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4].map(num => (
                    <button
                      key={num}
                      onClick={() => setVariations(num)}
                      className={cn(
                        "flex-1 py-2 rounded-lg text-xs font-bold transition-all",
                        variations === num 
                          ? "bg-emerald-500 text-black shadow-lg shadow-emerald-500/20" 
                          : "bg-white/5 text-zinc-400 hover:bg-white/10"
                      )}
                    >
                      {num}
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-3">
                <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wider flex items-center gap-2">
                  <Layout className="w-3.5 h-3.5" />
                  Ratio
                </label>
                <div className="flex items-center gap-2">
                  {(['9:16', '16:9'] as AspectRatio[]).map(ratio => (
                    <button
                      key={ratio}
                      onClick={() => setAspectRatio(ratio)}
                      className={cn(
                        "flex-1 py-2 rounded-lg text-xs font-bold transition-all",
                        aspectRatio === ratio 
                          ? "bg-emerald-500 text-black shadow-lg shadow-emerald-500/20" 
                          : "bg-white/5 text-zinc-400 hover:bg-white/10"
                      )}
                    >
                      {ratio}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Generate Button */}
            <button
              onClick={() => generateImage()}
              disabled={isGenerating || !image}
              className={cn(
                "w-full py-4 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all shadow-xl",
                isGenerating || !image
                  ? "bg-zinc-800 text-zinc-500 cursor-not-allowed"
                  : "bg-emerald-500 text-black hover:bg-emerald-400 active:scale-[0.98] shadow-emerald-500/20"
              )}
            >
              {isGenerating ? (
                <>
                  <RefreshCw className="w-5 h-5 animate-spin" />
                  Memproses...
                </>
              ) : (
                <>
                  Generate
                  <ChevronRight className="w-5 h-5" />
                </>
              )}
            </button>

            {error && (
              <p className="text-xs text-red-400 text-center bg-red-400/10 p-3 rounded-lg border border-red-400/20">
                {error}
              </p>
            )}
          </div>
        </aside>

        {/* Results Area */}
        <section className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-widest text-zinc-500 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-500" />
              Generated Results
            </h2>
            <p className="text-xs text-zinc-600">
              {results.length} images generated
            </p>
          </div>

          {results.length === 0 && !isGenerating ? (
            <div className="h-[600px] border border-white/5 bg-[#15151A]/50 rounded-2xl flex flex-col items-center justify-center text-center p-12 space-y-4">
              <div className="w-20 h-20 rounded-full bg-white/5 flex items-center justify-center">
                <ImageIcon className="w-10 h-10 text-zinc-700" />
              </div>
              <div>
                <h3 className="text-lg font-bold">Belum ada hasil</h3>
                <p className="text-zinc-500 text-sm max-w-xs mt-2">
                  Unggah foto dan klik tombol generate untuk melihat keajaiban AI.
                </p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {isGenerating && variations > 0 && results.length === 0 && (
                Array.from({ length: variations }).map((_, i) => (
                  <div key={i} className="flex flex-col gap-4">
                    <div className={cn(
                      "rounded-2xl bg-white/5 border border-white/10 animate-pulse",
                      aspectRatio === '9:16' ? "aspect-[9/16]" : "aspect-[16/9]"
                    )} />
                    <div className="h-12 bg-white/5 rounded-xl animate-pulse" />
                  </div>
                ))
              )}
              
              {results.map((res) => (
                <div 
                  key={res.id} 
                  className="flex flex-col gap-4 group"
                >
                  <div className={cn(
                    "relative rounded-2xl bg-[#15151A] border border-white/5 overflow-hidden shadow-2xl transition-all group-hover:border-emerald-500/30",
                    aspectRatio === '9:16' ? "aspect-[9/16]" : "aspect-[16/9]"
                  )}>
                    <img 
                      src={res.url} 
                      alt="Generated Result" 
                      className="w-full h-full object-cover"
                    />
                    
                    {/* Label */}
                    <div className="absolute top-4 left-4 bg-black/50 backdrop-blur-md px-3 py-1.5 rounded-lg border border-white/10">
                      <p className="text-[10px] font-black uppercase tracking-widest text-emerald-500">
                        BY MAS ADJI
                      </p>
                    </div>
                  </div>
                  
                  {/* Action Bar */}
                  <div className="flex items-center gap-3">
                    <button 
                      onClick={() => generateImage(true, res.id)}
                      disabled={isGenerating}
                      className="flex-1 bg-white/5 hover:bg-white/10 border border-white/10 py-3.5 rounded-xl flex items-center justify-center gap-2 text-sm font-bold transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <RefreshCw className={cn("w-4 h-4", isGenerating && "animate-spin")} />
                      Reload
                    </button>
                    <button 
                      onClick={() => downloadImage(res.url, res.id)}
                      className="flex-1 bg-emerald-500 hover:bg-emerald-400 text-black py-3.5 rounded-xl flex items-center justify-center gap-2 text-sm font-bold transition-all active:scale-[0.98] shadow-lg shadow-emerald-500/10"
                    >
                      <Download className="w-4 h-4" />
                      Download
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      <footer className="max-w-7xl mx-auto px-6 py-12 border-t border-white/5 flex flex-col md:flex-row items-center justify-between gap-6 text-zinc-600">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 bg-zinc-800 rounded flex items-center justify-center">
            <Sparkles className="w-3.5 h-3.5" />
          </div>
          <p className="text-xs font-medium uppercase tracking-widest">
            AI Photo Enhancer Engine v2.5
          </p>
        </div>
        <p className="text-xs">
          &copy; 2024 BY MAS ADJI. All rights reserved.
        </p>
      </footer>
    </div>
  );
}
