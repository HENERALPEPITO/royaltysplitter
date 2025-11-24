import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Archive, ArrowRight, Loader2, Sparkles, CheckCircle2 } from 'lucide-react';
import JSZip from 'jszip';

import FileUpload from './components/FileUpload';
import ComposerCard from './components/ArtistCard';
import { processCsvFile, generateCsvContent } from './services/processor';
import { AppState, ProcessedComposerData, ProcessingStats } from './types';

function App() {
  const [file, setFile] = useState<File | null>(null);
  const [appState, setAppState] = useState<AppState>('IDLE');
  const [processedData, setProcessedData] = useState<ProcessedComposerData[]>([]);
  const [stats, setStats] = useState<ProcessingStats | null>(null);
  const [showToast, setShowToast] = useState(false);

  const handleProcess = async () => {
    if (!file) return;

    setAppState('PROCESSING');
    
    // Simulate a minimum loading time for better UX feeling
    const minTime = new Promise(resolve => setTimeout(resolve, 800));
    
    try {
      const [result] = await Promise.all([
        processCsvFile(file),
        minTime
      ]);
      
      setProcessedData(result.data);
      setStats(result.stats);
      setAppState('COMPLETED');
      triggerToast();
    } catch (error) {
      console.error("Error processing CSV:", error);
      alert("Failed to process the CSV file. Please check the format.");
      setAppState('IDLE');
    }
  };

  const handleReset = () => {
    setFile(null);
    setAppState('IDLE');
    setProcessedData([]);
    setStats(null);
  };

  const triggerToast = () => {
    setShowToast(true);
    setTimeout(() => setShowToast(false), 3000);
  };

  const handleDownloadAllZip = async () => {
    const zip = new JSZip();
    
    processedData.forEach(composer => {
      const content = generateCsvContent(composer.rows);
      zip.file(composer.filename, content);
    });

    const content = await zip.generateAsync({ type: "blob" });
    const url = URL.createObjectURL(content);
    const link = document.createElement('a');
    link.href = url;
    link.download = `royalties_split_composers_${new Date().toISOString().slice(0, 10)}.zip`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans selection:bg-blue-100">
      {/* Toast */}
      <AnimatePresence>
        {showToast && (
          <motion.div 
            initial={{ opacity: 0, y: -20, x: '-50%' }}
            animate={{ opacity: 1, y: 0, x: '-50%' }}
            exit={{ opacity: 0, y: -20, x: '-50%' }}
            className="fixed top-6 left-1/2 z-50 flex items-center space-x-2 bg-slate-900 text-white px-6 py-3 rounded-full shadow-lg"
          >
            <CheckCircle2 className="w-5 h-5 text-green-400" />
            <span className="font-medium">Export completed successfully!</span>
          </motion.div>
        )}
      </AnimatePresence>

      <main className="max-w-6xl mx-auto px-6 py-12 md:py-20">
        
        {/* Header */}
        <div className="text-center mb-12">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="inline-flex items-center justify-center p-3 bg-white rounded-2xl shadow-sm mb-6 border border-slate-100"
          >
            <Sparkles className="w-6 h-6 text-indigo-500 mr-2" />
            <span className="font-bold text-slate-800 tracking-tight">RoyaltySplitter</span>
          </motion.div>
          
          <h1 className="text-4xl md:text-5xl font-extrabold text-slate-900 tracking-tight mb-4">
            Split Royalties by Good Life
          </h1>
          <p className="text-lg text-slate-500 max-w-2xl mx-auto">
            Upload your master CSV file. We'll automatically parse, group by Song Composer(s), and export individual reports.
          </p>
        </div>

        {/* Input Section */}
        <div className="mb-12">
          <FileUpload 
            onFileSelect={setFile} 
            selectedFile={file} 
            onClear={handleReset} 
          />

          <div className="flex justify-center mt-8 h-16">
            <AnimatePresence>
              {file && appState === 'IDLE' && (
                <motion.button
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  onClick={handleProcess}
                  className="group relative flex items-center space-x-3 px-8 py-4 bg-slate-900 text-white rounded-2xl font-semibold shadow-lg shadow-slate-900/20 hover:shadow-xl hover:shadow-slate-900/30 hover:-translate-y-1 transition-all duration-300"
                >
                  <span>Process CSV</span>
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </motion.button>
              )}

              {appState === 'PROCESSING' && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex items-center space-x-3 px-8 py-4 bg-white text-slate-600 rounded-2xl border border-slate-200 shadow-sm"
                >
                  <Loader2 className="w-5 h-5 animate-spin text-blue-500" />
                  <span className="font-medium">Processing records...</span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Results Section */}
        <AnimatePresence>
          {appState === 'COMPLETED' && (
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-slate-100/50 rounded-[2rem] p-8 md:p-10 border border-slate-200/60"
            >
              <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
                <div>
                  <h2 className="text-2xl font-bold text-slate-800 mb-2">Processed Results</h2>
                  <div className="flex items-center space-x-4 text-sm text-slate-500">
                    <span className="bg-white px-3 py-1 rounded-full border border-slate-200">
                      {stats?.totalComposers} Composers
                    </span>
                    <span className="bg-white px-3 py-1 rounded-full border border-slate-200">
                      {stats?.totalRows} Rows
                    </span>
                    <span className="bg-white px-3 py-1 rounded-full border border-slate-200">
                      {stats?.processingTimeMs}ms
                    </span>
                  </div>
                </div>

                <div className="flex space-x-3">
                  <button 
                    onClick={handleReset}
                    className="px-5 py-2.5 text-slate-600 font-medium hover:bg-white rounded-xl transition-colors"
                  >
                    Start Over
                  </button>
                  <button 
                    onClick={handleDownloadAllZip}
                    className="flex items-center space-x-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-medium shadow-md shadow-indigo-200 transition-colors"
                  >
                    <Archive className="w-4 h-4" />
                    <span>Download ZIP</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {processedData.map((composer, index) => (
                  <ComposerCard key={composer.composerName} data={composer} index={index} />
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}

export default App;