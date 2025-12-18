import { Send, Square } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';

interface InputAreaProps {
  onSendMessage: (text: string) => void;
  onStop: () => void;
  disabled: boolean;
}

export function InputArea({ onSendMessage, onStop, disabled }: InputAreaProps) {
  const [input, setInput] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
    }
  }, [input]);

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || disabled) return;
    
    onSendMessage(input);
    setInput('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleStop = () => {
    onStop();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div className="w-full max-w-3xl mx-auto p-4">
      <div className="relative flex items-end w-full p-3 bg-white dark:bg-gray-700 rounded-xl border border-gray-200 dark:border-gray-600 shadow-sm focus-within:ring-1 focus-within:ring-gray-400 dark:focus-within:ring-gray-500">
        <textarea
          ref={textareaRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Envie uma mensagem..."
          disabled={disabled}
          className="w-full max-h-[200px] py-2 px-2 bg-transparent border-0 focus:ring-0 resize-none outline-none dark:text-white dark:placeholder-gray-400 text-sm"
          rows={1}
        />
        {disabled ? (
           <button
             onClick={handleStop}
             className="p-2 rounded-md mb-0.5 ml-2 transition-colors bg-red-500 text-white hover:bg-red-600"
             title="Parar geração"
           >
             <Square size={16} fill="currentColor" />
           </button>
        ) : (
          <button
            onClick={() => handleSubmit()}
            disabled={!input.trim()}
            className={`p-2 rounded-md mb-0.5 ml-2 transition-colors ${
              !input.trim()
                ? 'bg-gray-100 text-gray-400 dark:bg-gray-800 dark:text-gray-500 cursor-not-allowed'
                : 'bg-green-500 text-white hover:bg-green-600'
            }`}
          >
            <Send size={16} />
          </button>
        )}
      </div>
      <div className="text-center text-xs text-gray-400 mt-2">
        LLaMA pode cometer erros. Considere verificar informações importantes.
      </div>
    </div>
  );
}
