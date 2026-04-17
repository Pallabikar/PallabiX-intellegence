import React, { useState, useEffect, useRef } from "react";
import axios from "axios";
import { FaUserCircle, FaTrashAlt, FaRobot, FaCopy, FaCheck } from "react-icons/fa";
import { IoSendSharp, IoSparkles, IoClose } from "react-icons/io5";
import { motion, AnimatePresence } from "framer-motion";
import ReactMarkdown from "react-markdown";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { vscDarkPlus } from "react-syntax-highlighter/dist/esm/styles/prism";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:4002/bot/v1";

function Bot() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [showClearModal, setShowClearModal] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const res = await axios.get(`${API_BASE_URL}/history`);
        setMessages(res.data);
      } catch (error) {
        console.error("Error fetching history:", error.message);
      }
    };
    fetchHistory();
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  const handleSubmit = async () => {
    if (!input.trim() || loading) return;

    const userMessage = { text: input, sender: "user" };
    setMessages((prev) => [...prev, userMessage]);
    setLoading(true);
    setInput("");

    try {
      const res = await axios.post(`${API_BASE_URL}/message`, {
        text: input
      });

      const botMessage = { text: res.data.botMessage, sender: "bot" };
      setMessages((prev) => [...prev, botMessage]);
    } catch (error) {
      console.error("Error in Message Controller:", error.message);
      const errorMessage = { 
        text: "Sorry, I'm having trouble connecting to the neural network. Please check your connection or the server status.", 
        sender: "bot" 
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  const handleClearChat = async () => {
    setShowClearModal(false);
    try {
      await axios.delete(`${API_BASE_URL}/clear`);
      setMessages([]);
    } catch (error) {
      console.error("Error clearing history:", error.message);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") handleSubmit();
  };

  return (
    <div className="relative flex flex-col h-screen bg-[#050505] text-white font-sans overflow-hidden selection:bg-cyan-500/30">
      {/* ---- Animated Background Blobs ---- */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <motion.div 
          animate={{ x: [0, 50, 0], y: [0, 100, 0], scale: [1, 1.2, 1] }} 
          transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
          className="absolute -top-1/4 -left-1/4 w-[600px] h-[600px] bg-green-900/10 rounded-full blur-[120px]" 
        />
        <motion.div 
          animate={{ x: [0, -80, 0], y: [0, -50, 0], scale: [1, 1.1, 1] }} 
          transition={{ duration: 15, repeat: Infinity, ease: "linear", delay: 2 }}
          className="absolute -bottom-1/4 -right-1/4 w-[500px] h-[500px] bg-blue-900/10 rounded-full blur-[100px]" 
        />
      </div>

      {/* ---- Navigation Bar ---- */}
      <nav className="fixed top-0 left-0 w-full z-50 border-b border-white/5 bg-black/40 backdrop-blur-2xl">
        <div className="max-w-7xl mx-auto px-6 h-20 flex justify-between items-center">
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center space-x-4 group cursor-default"
          >
            <div className="relative">
              <div className="w-10 h-10 bg-gradient-to-br from-green-400 to-cyan-500 rounded-xl flex items-center justify-center shadow-[0_0_20px_rgba(34,197,94,0.3)] group-hover:shadow-[0_0_30px_rgba(34,197,94,0.5)] transition-all duration-500">
                <FaRobot className="text-black text-xl translate-y-[1px]" />
              </div>
              <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-green-500 border-2 border-black rounded-full shadow-lg" />
            </div>
            <div>
              <h1 className="text-lg font-black tracking-tighter uppercase flex items-center">
                PallabiX <span className="text-green-400 ml-1.5 opacity-80 group-hover:opacity-100 transition-opacity">Intelligence</span>
              </h1>
              <div className="flex items-center text-[10px] text-gray-500 font-bold tracking-[0.2em] uppercase">
                <IoSparkles className="mr-1 text-green-500/50" />
                Neural Network v2.0
              </div>
            </div>
          </motion.div>

          <div className="flex items-center space-x-8">
            <button 
              onClick={() => setShowClearModal(true)}
              className="text-[10px] font-bold text-gray-500 hover:text-red-400 transition-all flex items-center space-x-2.5 uppercase tracking-widest group"
            >
              <FaTrashAlt className="opacity-30 group-hover:opacity-100 transition-opacity" />
              <span className="hidden sm:inline">Purge Stream</span>
            </button>
            <div className="w-10 h-10 rounded-full border border-white/10 p-0.5 group cursor-pointer hover:border-green-500/50 transition-colors">
              <FaUserCircle className="w-full h-full text-gray-700 group-hover:text-green-500 transition-colors" />
            </div>
          </div>
        </div>
      </nav>

      {/* ---- Neural Stream (Chat Area) ---- */}
      <main className="flex-1 overflow-y-auto pt-28 pb-36 px-4 custom-scrollbar scroll-smooth">
        <div className="max-w-4xl mx-auto space-y-12">
          <AnimatePresence mode="popLayout">
            {messages.length === 0 && !loading ? (
              <motion.div 
                key="nexus-init"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex flex-col items-center justify-center min-h-[50vh] text-center"
              >
                <div className="p-8 rounded-[3rem] bg-white/[0.02] border border-white/5 backdrop-blur-3xl shadow-2xl">
                  <motion.div 
                    animate={{ rotate: 360 }}
                    transition={{ duration: 30, repeat: Infinity, ease: "linear" }}
                    className="w-32 h-32 border-4 border-dashed border-green-500/20 rounded-full flex items-center justify-center mb-8 mx-auto"
                  >
                    <div className="text-5xl">⚡</div>
                  </motion.div>
                  <h2 className="text-4xl font-black mb-4 bg-gradient-to-b from-white to-gray-500 bg-clip-text text-transparent">
                    Awaiting Directives
                  </h2>
                  <p className="text-gray-500 max-w-sm mx-auto leading-relaxed text-sm font-medium">
                    Initialize communication with PallabiX AI. Your queries are processed through Gemini 2.0 Flash architecture.
                  </p>
                </div>
              </motion.div>
            ) : (
              <div className="flex flex-col space-y-10">
                {messages.map((msg, idx) => (
                  <motion.div
                    key={idx}
                    initial={{ opacity: 0, y: 30, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    className={`flex ${msg.sender === "user" ? "justify-end" : "justify-start"}`}
                  >
                    <div className="flex flex-col max-w-[85%] space-y-2">
                      <div
                        className={`px-8 py-5 rounded-[2rem] shadow-2xl relative overflow-hidden transition-all duration-500 ${
                          msg.sender === "user"
                            ? "bg-gradient-to-br from-cyan-600 to-blue-700 text-white rounded-tr-sm"
                            : "bg-white/[0.03] backdrop-blur-xl border border-white/10 text-gray-200 rounded-tl-sm"
                        }`}
                      >
                        {/* Shimmer Effect for bot messages */}
                        {msg.sender === "bot" && <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/[0.02] to-transparent -translate-x-full animate-[shimmer_3s_infinite]" />}
                        
                        <div className="prose prose-invert prose-sm max-w-none relative z-10 leading-relaxed">
                          <ReactMarkdown
                            components={{
                              code({ node, inline, className, children, ...props }) {
                                const match = /language-(\w+)/.exec(className || "");
                                const [copied, setCopied] = useState(false);
                                
                                const handleCopy = () => {
                                  navigator.clipboard.writeText(String(children));
                                  setCopied(true);
                                  setTimeout(() => setCopied(false), 2000);
                                };

                                return !inline && match ? (
                                  <div className="rounded-2xl overflow-hidden my-6 border border-white/5 bg-black/60 shadow-2xl group/code">
                                    <div className="bg-white/5 px-5 py-2.5 flex justify-between items-center border-b border-white/5">
                                      <span className="text-[10px] font-black text-cyan-400/70 uppercase tracking-widest">{match[1]}</span>
                                      <div className="flex items-center space-x-4">
                                        <button 
                                          onClick={handleCopy}
                                          className="text-gray-500 hover:text-white transition-colors flex items-center space-x-1.5"
                                        >
                                          {copied ? <FaCheck className="text-green-500 text-[10px]" /> : <FaCopy className="text-[10px]" />}
                                          <span className="text-[9px] font-black uppercase tracking-tighter">{copied ? "Copied" : "Copy"}</span>
                                        </button>
                                        <div className="flex space-x-1.5 border-l border-white/10 pl-4">
                                          <div className="w-2 h-2 rounded-full bg-red-500/20" />
                                          <div className="w-2 h-2 rounded-full bg-yellow-500/20" />
                                          <div className="w-2 h-2 rounded-full bg-green-500/20" />
                                        </div>
                                      </div>
                                    </div>
                                    <SyntaxHighlighter
                                      style={vscDarkPlus}
                                      language={match[1]}
                                      PreTag="div"
                                      customStyle={{ margin: 0, padding: '1.5rem', background: 'transparent', fontSize: '0.8rem' }}
                                      {...props}
                                    >
                                      {String(children).replace(/\n$/, "")}
                                    </SyntaxHighlighter>
                                  </div>
                                ) : (
                                  <code className="bg-cyan-500/10 px-1.5 py-0.5 rounded text-cyan-300 font-mono text-xs border border-cyan-500/10" {...props}>
                                    {children}
                                  </code>
                                );
                              },
                            }}
                          >
                            {msg.text}
                          </ReactMarkdown>
                        </div>
                      </div>
                      <div className={`flex items-center space-x-2 opacity-30 group-hover:opacity-60 transition-opacity ${msg.sender === "user" ? "justify-end mr-4" : "ml-4"}`}>
                         {msg.sender === "bot" && <IoSparkles className="text-[8px] text-green-500" />}
                         <span className="text-[9px] uppercase tracking-[0.3em] font-black">
                           {msg.sender === "bot" ? "Neural Node 01" : "Verified User"}
                         </span>
                      </div>
                    </div>
                  </motion.div>
                ))}

                {loading && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex justify-start">
                    <div className="bg-white/[0.02] backdrop-blur-md border border-white/10 px-8 py-5 rounded-[2rem] rounded-tl-sm flex items-center space-x-4">
                      <div className="flex space-x-1.5">
                        {[0, 0.2, 0.4].map((delay) => (
                          <motion.div key={delay} animate={{ y: [0, -6, 0] }} transition={{ repeat: Infinity, duration: 1, delay }} className="w-1.5 h-1.5 bg-green-500 rounded-full shadow-[0_0_10px_rgba(34,197,94,0.5)]" />
                        ))}
                      </div>
                      <span className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-500">Processing Node...</span>
                    </div>
                  </motion.div>
                )}
              </div>
            )}
          </AnimatePresence>
          <div ref={messagesEndRef} className="h-10" />
        </div>
      </main>

      {/* ---- Data Input Nexus ---- */}
      <footer className="fixed bottom-0 left-0 w-full z-50 p-6">
        <div className="max-w-4xl mx-auto relative cursor-none group/input">
          {/* Glowing Ring */}
          <div className="absolute inset-0 bg-gradient-to-r from-green-500/20 to-blue-500/20 rounded-[2.5rem] blur-2xl opacity-0 group-focus-within/input:opacity-100 transition-opacity duration-1000" />
          
          <motion.div 
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="relative flex items-center bg-black/60 backdrop-blur-3xl border border-white/10 rounded-[2.5rem] p-2 pr-4 shadow-[0_20px_50px_rgba(0,0,0,0.5)] focus-within:border-cyan-500/40 transition-all duration-500"
          >
            <input
              type="text"
              className="flex-1 bg-transparent outline-none text-white placeholder-gray-600 py-5 px-8 text-sm font-medium"
              placeholder="Inject query into Neural Stream..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={loading}
            />
            <button
              onClick={handleSubmit}
              disabled={loading || !input.trim()}
              className={`p-4 rounded-full transition-all duration-500 relative group/btn ${
                loading || !input.trim()
                  ? "bg-white/5 text-gray-700"
                  : "bg-gradient-to-br from-green-400 to-cyan-600 text-black shadow-lg shadow-cyan-500/20 hover:scale-110 active:scale-95"
              }`}
            >
              <IoSendSharp className={`${!loading && input.trim() ? "animate-pulse" : ""}`} />
            </button>
          </motion.div>
          <div className="text-[9px] text-center text-gray-600 mt-4 font-black uppercase tracking-[0.4em] opacity-40">
            System Identity: PallabiX Core · Status: Online · Auth: Verified
          </div>
        </div>
      </footer>

      {/* ---- Premium Clear History Modal ---- */}
      <AnimatePresence>
        {showClearModal && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/80 backdrop-blur-md"
          >
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="w-full max-w-md bg-[#0a0a0a] border border-white/10 rounded-[2.5rem] p-10 shadow-[0_0_100px_rgba(34,197,94,0.1)] relative overflow-hidden"
            >
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-red-500/50 to-transparent" />
              <button 
                onClick={() => setShowClearModal(false)}
                className="absolute top-6 right-6 text-gray-500 hover:text-white transition-colors"
              >
                <IoClose size={24} />
              </button>
              
              <div className="mb-8">
                <div className="w-16 h-16 bg-red-500/10 rounded-2xl flex items-center justify-center mb-6 border border-red-500/20">
                  <FaTrashAlt className="text-red-500 text-2xl" />
                </div>
                <h3 className="text-2xl font-black mb-2 uppercase tracking-tighter">Purge Neural Stream?</h3>
                <p className="text-gray-500 text-sm font-medium leading-relaxed">
                  This action will permanently delete all conversation logs from the database. This process cannot be reversed.
                </p>
              </div>

              <div className="flex flex-col space-y-3">
                <button 
                  onClick={handleClearChat}
                  className="w-full py-4 bg-red-600 hover:bg-red-500 text-white font-black rounded-2xl transition-all shadow-lg shadow-red-600/20 uppercase tracking-widest text-xs"
                >
                  Confirm Memory Purge
                </button>
                <button 
                  onClick={() => setShowClearModal(false)}
                  className="w-full py-4 bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white font-black rounded-2xl transition-all uppercase tracking-widest text-xs"
                >
                  Abort Protocol
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      
      <style jsx="true">{`
        @keyframes shimmer {
          100% { transform: translateX(100%); }
        }
        .custom-scrollbar::-webkit-scrollbar {
          width: 5px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.05);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(34, 197, 94, 0.2);
        }
      `}</style>
    </div>
  );
}

export default Bot;
