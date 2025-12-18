import { useState, useEffect, useRef } from 'react';
import { Conversation, Message } from '../types';
import { getConversations, getConversation, createConversation, deleteConversation } from '../services/api';

interface UseChatProps {
  isAuthenticated: boolean;
}

export function useChat({ isAuthenticated }: UseChatProps) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [currentConversationId, setCurrentConversationId] = useState<number | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [streamingContent, setStreamingContent] = useState('');
  const [loading, setLoading] = useState(false);
  const [canContinue, setCanContinue] = useState(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (isAuthenticated) {
      fetchConversations();
    } else {
        setConversations([]);
        setCurrentConversationId(null);
        setMessages([]);
        setCanContinue(false);
    }
  }, [isAuthenticated]);

  const fetchConversations = async () => {
    try {
      const data = await getConversations();
      setConversations(data);
    } catch (err) {
      console.error('Failed to fetch conversations', err);
    }
  };

  const handleSelectConversation = async (id: number) => {
    setCurrentConversationId(id);
    setMessages([]); // Clear while loading
    setStreamingContent('');
    setCanContinue(false);
    try {
      const data = await getConversation(id);
      setMessages(data.messages);
    } catch (err) {
      console.error('Failed to load conversation', err);
    }
  };

  const handleNewChat = async () => {
    setCurrentConversationId(null);
    setMessages([]);
    setStreamingContent('');
    setCanContinue(false);
  };

  const handleDeleteConversation = async (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm('Tem certeza que deseja excluir esta conversa?')) {
      await deleteConversation(id);
      if (currentConversationId === id) {
        handleNewChat();
      }
      fetchConversations();
    }
  };

  const handleStopGeneration = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
      setLoading(false);
      // Se houver conteúdo sendo streamado, salvamos como mensagem parcial
      if (streamingContent) {
          const assistantMsg: Message = {
            id: Date.now() + 1,
            role: 'assistant',
            content: streamingContent.replace(/\[\/?ASSISTANT\]/g, ''),
            created_at: new Date().toISOString()
          };
          setMessages(prev => [...prev, assistantMsg]);
          setStreamingContent('');
      }
    }
  };

  const handleSendMessage = async (text: string, customPrompt?: string) => {
    if (!isAuthenticated) return;
    setCanContinue(false);

    // 1. Create conversation if not exists
    let conversationId = currentConversationId;
    if (!conversationId) {
      try {
        // Use first few words as title
        const title = text.slice(0, 30) + (text.length > 30 ? '...' : '');
        const newConv = await createConversation(title);
        conversationId = newConv.id;
        setCurrentConversationId(conversationId);
        setConversations(prev => [newConv, ...prev]);
      } catch (err) {
        console.error('Failed to create conversation', err);
        return;
      }
    }

    // 2. Add user message locally
    const userMsg: Message = {
      id: Date.now(), // temp id
      role: 'user',
      content: text,
      created_at: new Date().toISOString()
    };
    setMessages(prev => [...prev, userMsg]);
    setLoading(true);

    // 3. Stream response
    abortControllerRef.current = new AbortController();
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:8000/chat/stream', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          prompt: customPrompt || text,
          conversation_id: conversationId,
          max_tokens: 512,
          stream: true
        }),
        signal: abortControllerRef.current.signal
      });

      if (!response.ok) {
        if (response.status === 400) {
           const errData = await response.json().catch(() => ({}));
           if (errData.detail === "LIMITE_CONVERSA_ATINGIDO") {
               alert("Limite de memória da conversa atingido (3MB). Por favor, inicie uma nova conversa.");
               setLoading(false);
               return;
           }
        }
        throw new Error(`Request failed with status ${response.status}`);
      }

      if (!response.body) throw new Error('No response body');

      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let fullResponse = '';
      let buffer = '';

      // setLoading(false); // Manter loading true durante o stream para mostrar botão de parar

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        
        const chunk = decoder.decode(value, { stream: true });
        buffer += chunk;
        
        const lines = buffer.split('\n');
        buffer = lines.pop() || ''; // Keep the last partial line
        
        for (const line of lines) {
            if (!line.trim()) continue;
            try {
                const data = JSON.parse(line);
                
                if (data.content) {
                    let cleanContent = data.content.replace(/\[\/?ASSISTANT\]/g, '');
                    fullResponse += cleanContent;
                    setStreamingContent(prev => prev + cleanContent);
                }
                
                if (data.finish_reason === 'length') {
                    setCanContinue(true);
                }
            } catch (e) {
                console.error("Error parsing JSON chunk", e);
            }
        }
      }

      // Add assistant message locally after stream finishes
      const assistantMsg: Message = {
        id: Date.now() + 1,
        role: 'assistant',
        content: fullResponse, 
        created_at: new Date().toISOString()
      };
      setMessages(prev => [...prev, assistantMsg]);
      setStreamingContent('');
      setLoading(false);
      abortControllerRef.current = null;

    } catch (err: any) {
      if (err.name === 'AbortError') {
        console.log('Geração interrompida pelo usuário');
      } else {
        console.error('Streaming error', err);
      }
      setLoading(false);
    }
  };

  const handleContinue = () => {
      handleSendMessage("Continuar", "Continue a resposta anterior exatamente do ponto onde parou. Não repita o início, apenas complete o restante. Não faça perguntas, apenas gere o conteúdo.");
  };

  return {
    conversations,
    currentConversationId,
    messages,
    streamingContent,
    loading,
    canContinue,
    setCurrentConversationId,
    setMessages,
    setStreamingContent,
    handleSelectConversation,
    handleNewChat,
    handleDeleteConversation,
    handleStopGeneration,
    handleSendMessage,
    handleContinue
  };
}
