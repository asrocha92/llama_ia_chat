import ReactMarkdown from 'react-markdown';
import { Bot, User } from 'lucide-react';
import { Message } from '../types';
import { useEffect, useRef } from 'react';

interface ChatAreaProps {
  messages: Message[];
  loading: boolean;
  streamingContent: string;
  canContinue: boolean;
  onContinue: () => void;
}

export function ChatArea({ messages, loading, streamingContent, canContinue, onContinue }: ChatAreaProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streamingContent]);

  if (messages.length === 0 && !loading && !streamingContent) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-gray-800 dark:text-gray-100 h-full">
        <div className="w-16 h-16 bg-white dark:bg-gray-700 rounded-full flex items-center justify-center mb-4 shadow-sm">
          <Bot size={32} className="text-gray-500 dark:text-gray-300" />
        </div>
        <h2 className="text-2xl font-semibold mb-2">Como posso ajudar hoje?</h2>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto scroll-smooth">
      <div className="flex flex-col">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`w-full border-b border-black/10 dark:border-gray-900/50 text-gray-800 dark:text-gray-100 ${
              msg.role === 'assistant' ? 'bg-gray-50 dark:bg-[#444654]' : 'bg-white dark:bg-[#343541]'
            }`}
          >
            <div className="max-w-3xl mx-auto flex gap-4 p-4 md:p-6 text-base">
              <div className="w-8 h-8 shrink-0 rounded-sm flex items-center justify-center overflow-hidden">
                {msg.role === 'user' ? (
                  <div className="w-full h-full bg-green-600 flex items-center justify-center text-white">
                    <User size={20} />
                  </div>
                ) : (
                  <div className="w-full h-full bg-emerald-500 flex items-center justify-center text-white">
                    <Bot size={20} />
                  </div>
                )}
              </div>
              <div className="relative flex-1 overflow-hidden prose dark:prose-invert max-w-none">
                <ReactMarkdown>{msg.content.replace(/\[\/?ASSISTANT\]/g, '')}</ReactMarkdown>
                <div className="text-xs text-gray-400 mt-1 select-none">
                  {msg.created_at ? new Date(msg.created_at).toLocaleString('pt-BR') : ''}
                </div>
              </div>
            </div>
          </div>
        ))}

        {(loading || streamingContent) && (
          <div className="w-full border-b border-black/10 dark:border-gray-900/50 bg-gray-50 dark:bg-[#444654] text-gray-800 dark:text-gray-100">
            <div className="max-w-3xl mx-auto flex gap-4 p-4 md:p-6 text-base">
              <div className="w-8 h-8 shrink-0 rounded-sm flex items-center justify-center overflow-hidden bg-emerald-500 text-white">
                <Bot size={20} />
              </div>
              <div className="relative flex-1 overflow-hidden prose dark:prose-invert max-w-none">
                {streamingContent ? (
                  <ReactMarkdown>{streamingContent.replace(/\[\/?ASSISTANT\]/g, '')}</ReactMarkdown>
                ) : (
                  <div className="flex items-center gap-1 h-6">
                    <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></span>
                    <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-100"></span>
                    <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-200"></span>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
        
        {canContinue && !loading && (
          <div className="w-full flex justify-center p-4">
             <button
               onClick={onContinue}
               className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md shadow-sm transition-colors flex items-center gap-2"
             >
               Continuar gerando...
             </button>
          </div>
        )}

        <div ref={bottomRef} />
      </div>
    </div>
  );
}
