
import React, { useState, useRef, useEffect, useMemo } from 'react';
import { GoogleGenAI } from "@google/genai";
import { Sparkles, Send, Bot, User, Loader2, BrainCircuit, RefreshCw, AlertCircle } from 'lucide-react';

interface AiAssistantProps {
  businessData: {
    clients: any[];
    articles: any[];
    budgets: any[];
    orders: any[];
    providers: any[];
  };
}

const AiAssistant: React.FC<AiAssistantProps> = ({ businessData }) => {
  const [messages, setMessages] = useState<{ role: 'user' | 'assistant', text: string }[]>([
    { role: 'assistant', text: '📊 **Hola, soy GESTOR-IA.** ¿En qué puedo ayudarte hoy?' }
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const getApiKey = () => {
    try {
      return (window as any).process?.env?.API_KEY || '';
    } catch(e) { return ''; }
  };

  const handleSend = async () => {
    const userMsg = input.trim();
    if (!userMsg || isTyping) return;

    const apiKey = getApiKey();
    if (!apiKey) {
      setMessages(prev => [...prev, { role: 'user', text: userMsg }, { role: 'assistant', text: '⚠️ **Error:** No se ha configurado la API KEY de Gemini en el servidor.' }]);
      setInput('');
      return;
    }

    setInput('');
    setMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setIsTyping(true);

    try {
      const ai = new GoogleGenAI({ apiKey });
      const model = 'gemini-3-flash-preview';
      
      const context = `Eres un consultor de negocios. Datos: Ventas: ${businessData.budgets.length}, Stock: ${businessData.articles.length}. Responde breve.`;

      const response = await ai.models.generateContent({
        model: model,
        contents: userMsg,
        config: { systemInstruction: context }
      });

      setMessages(prev => [...prev, { role: 'assistant', text: response.text || 'Sin respuesta' }]);
    } catch (err: any) {
      setMessages(prev => [...prev, { role: 'assistant', text: '❌ Error al procesar: ' + err.message }]);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-white rounded-[2rem] shadow-xl overflow-hidden animate-m3-sheet border border-black/5">
      <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Sparkles className="text-emerald-400" size={20} />
          <span className="font-black text-xs uppercase tracking-widest">Gestor IA</span>
        </div>
        <button onClick={() => setMessages([messages[0]])} className="p-2 hover:bg-white/10 rounded-lg"><RefreshCw size={14}/></button>
      </div>
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50 scrollbar-hide">
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[85%] p-3 rounded-2xl text-xs font-bold ${m.role === 'user' ? 'bg-emerald-600 text-white' : 'bg-white text-slate-800 shadow-sm'}`}>
              {m.text}
            </div>
          </div>
        ))}
        {isTyping && <div className="text-[10px] text-slate-400 font-black animate-pulse">Escribiendo...</div>}
      </div>
      <div className="p-3 border-t flex gap-2">
        <input value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleSend()} placeholder="Preguntar..." className="flex-1 bg-slate-100 rounded-xl px-4 py-2 text-xs font-bold outline-none" />
        <button onClick={handleSend} className="p-3 bg-emerald-600 text-white rounded-xl"><Send size={16}/></button>
      </div>
    </div>
  );
};

export default AiAssistant;
