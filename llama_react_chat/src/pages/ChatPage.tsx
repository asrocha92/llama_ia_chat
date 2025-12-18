import { useNavigate } from 'react-router-dom';
import { Dashboard } from '../components/Dashboard';
import { useAuth } from '../hooks/useAuth';
import { useChat } from '../hooks/useChat';

export function ChatPage() {
  const { isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  
  // Note: useChat internally checks isAuthenticated to fetch conversations,
  // but we also protect this route with ProtectedRoute or check here.
  const {
    conversations,
    currentConversationId,
    messages,
    streamingContent,
    loading,
    canContinue,
    handleSelectConversation,
    handleNewChat,
    handleDeleteConversation,
    handleStopGeneration,
    handleSendMessage,
    handleContinue
  } = useChat({ isAuthenticated });

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <Dashboard
      conversations={conversations}
      currentConversationId={currentConversationId}
      messages={messages}
      streamingContent={streamingContent}
      loading={loading}
      canContinue={canContinue}
      onSelectConversation={handleSelectConversation}
      onNewChat={handleNewChat}
      onDeleteConversation={handleDeleteConversation}
      onLogout={handleLogout}
      onSendMessage={handleSendMessage}
      onStopGeneration={handleStopGeneration}
      onContinue={handleContinue}
    />
  );
}
