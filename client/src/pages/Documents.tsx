import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, FileText, Trash2, CheckCircle, AlertCircle, File, BookOpen } from 'lucide-react';
import { documentsAPI } from '../lib/api';
import LoadingSpinner from '../components/LoadingSpinner';

export default function Documents() {
  const [documents, setDocuments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [chunkCount, setChunkCount] = useState(0);
  const [dragOver, setDragOver] = useState(false);
  const [uploadMsg, setUploadMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => { load(); }, []);

  const load = async () => {
    try {
      const res = await documentsAPI.list();
      setDocuments(res.data.documents);
      setChunkCount(res.data.chunkCount);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const upload = async (file: File) => {
    setUploading(true); setUploadMsg(null);
    try {
      const res = await documentsAPI.upload(file);
      setUploadMsg({ type: 'success', text: `✅ "${file.name}" uploaded! ${res.data.chunksCreated} chunks indexed.` });
      await load();
    } catch (e: any) {
      setUploadMsg({ type: 'error', text: '❌ ' + (e.response?.data?.error || 'Upload failed') });
    } finally { setUploading(false); }
  };

  const handleFiles = (files: FileList | null) => {
    if (!files?.length) return;
    Array.from(files).forEach(upload);
  };

  const deleteDoc = async (id: string, name: string) => {
    if (!confirm(`Delete "${name}"?`)) return;
    await documentsAPI.delete(id);
    await load();
  };

  if (loading) return <LoadingSpinner size="lg" text="Loading documents..." />;

  return (
    <div className="space-y-6 animate-slide-in max-w-3xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-white mb-1">Documents</h1>
        <p className="text-gray-400 text-sm">Upload textbooks, notes, and past questions for AI-powered learning</p>
      </div>

      {/* Preloaded banner */}
      <div className="flex items-center gap-3 p-4 rounded-2xl bg-indigo-950/50 border border-indigo-500/30">
        <BookOpen size={18} className="text-indigo-400 flex-shrink-0" />
        <div>
          <div className="text-sm font-semibold text-indigo-300">PHY 132 Textbook Pre-Loaded</div>
          <div className="text-xs text-gray-400 mt-0.5">{chunkCount} knowledge chunks indexed and ready for AI search</div>
        </div>
        <CheckCircle size={16} className="text-green-400 ml-auto flex-shrink-0" />
      </div>

      {/* Upload area */}
      <div
        className={`border-2 border-dashed rounded-2xl p-8 text-center transition-all cursor-pointer ${dragOver ? 'border-indigo-400 bg-indigo-500/10' : 'border-white/20 hover:border-indigo-500/40 hover:bg-white/5'}`}
        onDragOver={e => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={e => { e.preventDefault(); setDragOver(false); handleFiles(e.dataTransfer.files); }}
        onClick={() => fileRef.current?.click()}
      >
        <input ref={fileRef} type="file" accept=".pdf,.docx,.txt" multiple hidden onChange={e => handleFiles(e.target.files)} />
        <div className="w-12 h-12 rounded-2xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center mx-auto mb-4">
          <Upload size={22} className="text-indigo-400" />
        </div>
        {uploading ? (
          <div>
            <div className="w-6 h-6 border-2 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin mx-auto mb-2" />
            <p className="text-indigo-400 font-medium">Uploading & indexing...</p>
            <p className="text-xs text-gray-500 mt-1">This may take a moment for large files</p>
          </div>
        ) : (
          <>
            <p className="text-white font-semibold mb-1">Drop files here or click to upload</p>
            <p className="text-gray-400 text-sm">Supports PDF, DOCX, and TXT files (up to 50MB)</p>
          </>
        )}
      </div>

      <AnimatePresence>
        {uploadMsg && (
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className={`flex items-center gap-3 p-4 rounded-xl border ${uploadMsg.type === 'success' ? 'bg-green-500/10 border-green-500/30' : 'bg-red-500/10 border-red-500/30'}`}>
            {uploadMsg.type === 'success' ? <CheckCircle size={16} className="text-green-400" /> : <AlertCircle size={16} className="text-red-400" />}
            <span className={`text-sm ${uploadMsg.type === 'success' ? 'text-green-300' : 'text-red-300'}`}>{uploadMsg.text}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Document list */}
      <div>
        <h2 className="text-lg font-semibold text-white mb-3">Indexed Documents ({documents.length})</h2>
        {documents.length === 0 ? (
          <div className="text-center py-10 bg-gray-900 border border-white/10 rounded-2xl">
            <File size={32} className="text-gray-600 mx-auto mb-3" />
            <p className="text-gray-400 text-sm">No additional documents uploaded yet</p>
          </div>
        ) : (
          <div className="space-y-3">
            {documents.map((doc, i) => (
              <motion.div key={doc.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.05 }}
                className="flex items-center gap-4 p-4 bg-gray-900 border border-white/10 rounded-xl hover:border-indigo-500/20 transition-all group">
                <div className="w-10 h-10 rounded-xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center flex-shrink-0">
                  <FileText size={16} className="text-indigo-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-white font-medium truncate">{doc.name}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{new Date(doc.createdAt).toLocaleDateString()} • {doc.content?.length?.toLocaleString()} chars</p>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <div className="hidden sm:flex items-center gap-1 px-2 py-1 rounded-lg bg-green-500/10 border border-green-500/20">
                    <CheckCircle size={12} className="text-green-400" />
                    <span className="text-xs text-green-400">Indexed</span>
                  </div>
                  <button onClick={() => deleteDoc(doc.id, doc.name)}
                    className="p-2 rounded-lg text-gray-600 hover:text-red-400 hover:bg-red-500/10 transition-all opacity-0 group-hover:opacity-100">
                    <Trash2 size={15} />
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Info */}
      <div className="bg-gray-900 border border-white/10 rounded-2xl p-5">
        <h3 className="text-sm font-semibold text-white mb-3">How it works</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            { step: '1', title: 'Upload', desc: 'Add your textbooks, lecture notes, and past questions' },
            { step: '2', title: 'Index', desc: 'AI processes and indexes all content into a knowledge base' },
            { step: '3', title: 'Learn', desc: 'The AI tutor answers questions directly from your materials' },
          ].map(s => (
            <div key={s.step} className="text-center">
              <div className="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center text-sm font-bold text-white mx-auto mb-2">{s.step}</div>
              <div className="text-sm font-medium text-white">{s.title}</div>
              <div className="text-xs text-gray-500 mt-0.5">{s.desc}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
