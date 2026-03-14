import React, { useState, useRef, useEffect } from 'react';
import { GoogleGenAI } from "@google/genai";
import { Upload, Shirt, User, Sparkles, X, Loader2, Image as ImageIcon, RotateCcw } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface ImageFile {
  id: string;
  url: string;
  base64: string;
  mimeType: string;
}

export default function App() {
  const [modelImage, setModelImage] = useState<ImageFile | null>(null);
  const [accessories, setAccessories] = useState<ImageFile[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [resultImage, setResultImage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [prompt, setPrompt] = useState("Viste al modelo con estos complementos de forma realista, a cuerpo entero. Importante: la modelo solo puede llevar un bolso.");

  const handleModelUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = (reader.result as string).split(',')[1];
        setModelImage({
          id: Math.random().toString(36).substr(2, 9),
          url: URL.createObjectURL(file),
          base64,
          mimeType: file.type
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAccessoryUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []) as File[];
    files.forEach(file => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = (reader.result as string).split(',')[1];
        setAccessories(prev => [...prev, {
          id: Math.random().toString(36).substr(2, 9),
          url: URL.createObjectURL(file),
          base64,
          mimeType: file.type
        }]);
      };
      reader.readAsDataURL(file);
    });
  };

  const removeAccessory = (id: string) => {
    setAccessories(prev => prev.filter(a => a.id !== id));
  };

  const resetAll = () => {
    setModelImage(null);
    setAccessories([]);
    setResultImage(null);
    setError(null);
    setPrompt("Viste al modelo con estos complementos de forma realista, a cuerpo entero. Importante: la modelo solo puede llevar un bolso.");
  };

  const generateTryOn = async () => {
    if (!modelImage || accessories.length === 0) {
      setError("Por favor, sube una imagen del modelo y al menos un complemento.");
      return;
    }

    setIsGenerating(true);
    setError(null);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      
      const parts = [
        { text: prompt },
        {
          inlineData: {
            data: modelImage.base64,
            mimeType: modelImage.mimeType
          }
        },
        ...accessories.map(acc => ({
          inlineData: {
            data: acc.base64,
            mimeType: acc.mimeType
          }
        }))
      ];

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: { parts },
        config: {
          imageConfig: {
            aspectRatio: "3:4"
          }
        }
      });

      let foundImage = false;
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) {
          setResultImage(`data:image/png;base64,${part.inlineData.data}`);
          foundImage = true;
          break;
        }
      }

      if (!foundImage) {
        setError("No se pudo generar la imagen. Inténtalo de nuevo.");
      }
    } catch (err: any) {
      console.error(err);
      setError("Error al generar la imagen: " + (err.message || "Error desconocido"));
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="min-h-screen bg-white text-zinc-900 font-sans selection:bg-emerald-500/30">
      {/* Header */}
      <header className="border-b border-zinc-200 bg-white/80 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-emerald-600 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-600/20">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-xl font-semibold tracking-tight">Virtual Try-On AI</h1>
          </div>
          <button 
            onClick={resetAll}
            className="flex items-center gap-2 px-4 py-2 bg-zinc-100 hover:bg-zinc-200 border border-zinc-200 rounded-xl text-sm font-medium transition-all text-zinc-600 hover:text-zinc-900"
          >
            <RotateCcw className="w-4 h-4" />
            Reiniciar Todo
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8 space-y-8">
        {/* Upload Section */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Left: Model */}
          <section className="space-y-4">
            <div className="flex items-center gap-2 text-zinc-500">
              <User className="w-4 h-4" />
              <h2 className="text-sm font-medium uppercase tracking-wider">Modelo</h2>
            </div>
            <div className="relative group">
              <label className={`
                relative flex flex-col items-center justify-center w-full aspect-[3/4] rounded-3xl border-2 border-dashed transition-all cursor-pointer overflow-hidden
                ${modelImage ? 'border-zinc-200 bg-zinc-50' : 'border-zinc-200 hover:border-emerald-500/50 bg-zinc-50 hover:bg-zinc-100'}
              `}>
                {modelImage ? (
                  <>
                    <img src={modelImage.url} alt="Model" className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <p className="text-sm font-medium text-white">Cambiar Imagen</p>
                    </div>
                  </>
                ) : (
                  <div className="flex flex-col items-center gap-3 text-zinc-400">
                    <div className="p-4 bg-white shadow-sm rounded-2xl">
                      <Upload className="w-6 h-6" />
                    </div>
                    <p className="text-sm">Sube la foto del modelo</p>
                  </div>
                )}
                <input type="file" className="hidden" accept="image/*" onChange={handleModelUpload} />
              </label>
            </div>
          </section>

          {/* Right: Accessories */}
          <section className="space-y-4">
            <div className="flex items-center gap-2 text-zinc-500">
              <Shirt className="w-4 h-4" />
              <h2 className="text-sm font-medium uppercase tracking-wider">Complementos</h2>
            </div>
            <div className="bg-zinc-50 border border-zinc-200 rounded-3xl p-6 min-h-[400px] flex flex-col">
              <div className="grid grid-cols-3 gap-4 mb-6">
                <AnimatePresence>
                  {accessories.map((acc) => (
                    <motion.div 
                      key={acc.id}
                      initial={{ scale: 0.8, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.8, opacity: 0 }}
                      className="relative aspect-square rounded-2xl overflow-hidden bg-white shadow-sm group"
                    >
                      <img src={acc.url} alt="Accessory" className="w-full h-full object-cover" />
                      <button 
                        onClick={() => removeAccessory(acc.id)}
                        className="absolute top-2 right-2 p-1.5 bg-black/60 hover:bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-all"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </motion.div>
                  ))}
                </AnimatePresence>
                
                <label className="aspect-square rounded-2xl border-2 border-dashed border-zinc-200 hover:border-emerald-500/50 bg-white/50 hover:bg-white transition-all cursor-pointer flex flex-col items-center justify-center gap-2 text-zinc-400">
                  <Upload className="w-5 h-5" />
                  <span className="text-[10px] uppercase font-bold tracking-tighter">Añadir</span>
                  <input type="file" className="hidden" accept="image/*" multiple onChange={handleAccessoryUpload} />
                </label>
              </div>

              <div className="mt-auto space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between items-end">
                    <label className="text-[10px] uppercase font-bold text-zinc-400 tracking-widest">Instrucciones Adicionales</label>
                    <span className="text-[9px] text-emerald-600 font-medium">✨ Máx. 1 bolso</span>
                  </div>
                  <textarea 
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    className="w-full bg-white border border-zinc-200 rounded-2xl p-4 text-sm focus:outline-none focus:border-emerald-500/50 transition-colors shadow-sm resize-none h-24"
                    placeholder="Ej: Viste al modelo con la chaqueta y los pantalones..."
                  />
                </div>
                <button 
                  onClick={generateTryOn}
                  disabled={isGenerating || !modelImage || accessories.length === 0}
                  className="w-full py-4 bg-emerald-600 hover:bg-emerald-700 disabled:bg-zinc-200 disabled:text-zinc-400 text-white rounded-2xl font-medium transition-all flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/20"
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Generando...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-5 h-5" />
                      Probar Ropa
                    </>
                  )}
                </button>
              </div>
            </div>
          </section>
        </div>

        {/* Error Message */}
        {error && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-4 bg-red-50 border border-red-100 rounded-2xl text-red-600 text-sm text-center"
          >
            {error}
          </motion.div>
        )}

        {/* Result Section */}
        <section className="space-y-4">
          <div className="flex items-center gap-2 text-zinc-500">
            <ImageIcon className="w-4 h-4" />
            <h2 className="text-sm font-medium uppercase tracking-wider">Resultado</h2>
          </div>
          <div className="relative w-full min-h-[600px] rounded-[40px] bg-zinc-50 border border-zinc-200 overflow-hidden flex items-center justify-center shadow-inner">
            {resultImage ? (
              <motion.img 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                src={resultImage} 
                alt="Result" 
                className="w-full h-full object-contain" 
              />
            ) : (
              <div className="text-center space-y-4 text-zinc-400">
                <div className="w-20 h-20 bg-white shadow-sm rounded-full flex items-center justify-center mx-auto">
                  <Sparkles className="w-10 h-10 text-zinc-200" />
                </div>
                <p className="text-lg font-medium text-zinc-500">Tu diseño aparecerá aquí</p>
                <p className="text-sm max-w-xs mx-auto">Sube las imágenes y haz clic en "Probar Ropa" para ver la magia de la IA.</p>
              </div>
            )}
            
            {isGenerating && (
              <div className="absolute inset-0 bg-white/60 backdrop-blur-sm flex flex-col items-center justify-center gap-4">
                <div className="relative">
                  <div className="w-16 h-16 border-4 border-emerald-100 border-t-emerald-600 rounded-full animate-spin" />
                  <Sparkles className="absolute inset-0 m-auto w-6 h-6 text-emerald-600 animate-pulse" />
                </div>
                <p className="text-emerald-700 font-medium animate-pulse">Tejiendo tu estilo...</p>
              </div>
            )}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="max-w-7xl mx-auto px-6 py-12 border-t border-zinc-100 text-center">
        <p className="text-zinc-400 text-xs uppercase tracking-[0.2em]">Powered by Gemini 2.5 Flash Image</p>
      </footer>
    </div>
  );
}
