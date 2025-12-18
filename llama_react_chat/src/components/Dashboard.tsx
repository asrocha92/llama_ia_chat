import { Menu } from 'lucide-react';
import { useState } from 'react';
import { Sidebar } from './Sidebar';
import { ChatArea } from './ChatArea';
import { InputArea } from './InputArea';
import { ThemeToggle } from './ThemeToggle';
import { Conversation, Message } from '../types';

interface DashboardProps {
  conversations: Conversation[];
  currentConversationId: number | null;
  messages: Message[];
  streamingContent: string;
  loading: boolean;
  canContinue: boolean;
  onSelectConversation: (id: number) => void;
  onNewChat: () => void;
  onDeleteConversation: (id: number, e: React.MouseEvent) => void;
  onLogout: () => void;
  onSendMessage: (text: string) => void;
  onStopGeneration: () => void;
  onContinue: () => void;
}

export function Dashboard({
  conversations,
  currentConversationId,
  messages,
  streamingContent,
  loading,
  canContinue,
  onSelectConversation,
  onNewChat,
  onDeleteConversation,
  onLogout,
  onSendMessage,
  onStopGeneration,
  onContinue
}: DashboardProps) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const handleSelectConversation = (id: number) => {
    onSelectConversation(id);
    setIsSidebarOpen(false);
  };

  const handleNewChat = () => {
    onNewChat();
    setIsSidebarOpen(false);
  };

  return (
    <div className="flex h-screen bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 overflow-hidden">
      <Sidebar
        conversations={conversations}
        currentConversationId={currentConversationId}
        onSelectConversation={handleSelectConversation}
        onNewChat={handleNewChat}
        onDeleteConversation={onDeleteConversation}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        onLogout={onLogout}
      />
      
      <div className="flex-1 flex flex-col min-w-0 relative h-full">
        {/* Top Mobile Bar */}
        <div className="md:hidden flex items-center p-4 border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 z-10">
            <button 
                onClick={() => setIsSidebarOpen(true)}
                className="p-2 mr-2 -ml-2 text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
            >
                <Menu size={24} />
            </button>
            <span className="font-semibold text-gray-900 dark:text-white">Llama Chat</span>
        </div>

        <div className="absolute top-4 right-4 z-10 flex items-center gap-2 hidden md:flex">
           <ThemeToggle />
           <button 
             onClick={onLogout}
             className="bg-white dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-800 dark:text-white text-xs px-3 py-2 rounded-md border border-gray-200 dark:border-gray-700 transition-colors shadow-sm"
           >
             Sair
           </button>
        </div>
        
        <div className="flex-1 flex flex-col overflow-hidden relative">
            <ChatArea
              messages={messages}
              loading={loading}
              streamingContent={streamingContent}
              canContinue={canContinue}
              onContinue={onContinue}
            />
            
            <div className="w-full bg-gradient-to-t from-white via-white to-transparent dark:from-gray-900 dark:via-gray-900 pb-6 pt-2 shrink-0 z-20">
              <InputArea
                onSendMessage={onSendMessage}
                onStop={onStopGeneration}
                disabled={loading || !!streamingContent}
              />
            </div>
        </div>
      </div>
    </div>
  );
}
