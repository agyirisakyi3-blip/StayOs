
import React, { useState, useEffect, useRef } from 'react';
import {
  MessageSquare,
  Search,
  Send,
  CheckCheck,
  MoreVertical,
  Users
} from 'lucide-react';
import { StaffConversation, StaffMember } from '../types';

interface StaffMessagingProps {
  conversations: StaffConversation[];
  staff: StaffMember[];
  currentUserId: string;
  onSendMessage: (conversationId: string, text: string) => void;
  onMarkAsRead?: (conversationId: string) => void;
}

const StaffMessaging: React.FC<StaffMessagingProps> = ({
  conversations,
  staff,
  currentUserId,
  onSendMessage,
  onMarkAsRead
}) => {
  const [selectedId, setSelectedId] = useState<string | null>(conversations[0]?.id || null);
  const [inputText, setInputText] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const chatEndRef = useRef<HTMLDivElement>(null);

  const filteredConversations = conversations.filter(conv =>
    conv.participantNames.some(name =>
      name.toLowerCase().includes(searchQuery.toLowerCase())
    ) ||
    conv.lastMessage.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const selectedConversation = conversations.find(c => c.id === selectedId);

  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
    if (selectedConversation && selectedConversation.unreadCount > 0 && onMarkAsRead) {
      onMarkAsRead(selectedConversation.id);
    }
  }, [selectedId, selectedConversation?.messages.length]);

  const handleSend = () => {
    if (!inputText.trim() || !selectedId) return;
    onSendMessage(selectedId, inputText);
    setInputText('');
  };

  const getOtherParticipants = (conv: StaffConversation) => {
    return conv.participantNames.filter((_, i) => conv.participants[i] !== currentUserId);
  };

  const getOtherAvatars = (conv: StaffConversation) => {
    return conv.participantAvatars.filter((_, i) => conv.participants[i] !== currentUserId);
  };

  return (
    <div className="flex h-[calc(100vh-12rem)] bg-white rounded-[32px] border border-slate-200 overflow-hidden shadow-sm">
      {/* Sidebar */}
      <div className="w-80 border-r border-slate-100 flex flex-col bg-slate-50/30">
        <div className="p-6 border-b border-slate-100">
          <h3 className="text-xl font-black text-slate-800 mb-4">Staff Chat</h3>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input
              type="text"
              placeholder="Search conversations..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {filteredConversations.length === 0 ? (
            <div className="p-8 text-center text-slate-400">
              <p className="text-xs">No conversations found</p>
            </div>
          ) : (
            filteredConversations.map(conv => {
              const otherNames = getOtherParticipants(conv);
              const otherAvatars = getOtherAvatars(conv);
              const label = otherNames.length > 0 ? otherNames.join(', ') : conv.participantNames.join(', ');
              return (
                <button
                  key={conv.id}
                  onClick={() => setSelectedId(conv.id)}
                  className={`w-full p-4 flex items-start gap-3 transition-all hover:bg-white border-b border-slate-100/50 ${selectedId === conv.id ? 'bg-white shadow-sm' : ''}`}
                >
                  <div className="relative">
                    <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center font-black">
                      {otherAvatars.length > 0 ? (
                        <img src={otherAvatars[0]} alt="" className="w-full h-full rounded-2xl object-cover" />
                      ) : (
                        <Users size={20} />
                      )}
                    </div>
                    {conv.unreadCount > 0 && (
                      <div className="absolute -top-1 -right-1 w-5 h-5 bg-rose-500 text-white text-[10px] font-black flex items-center justify-center rounded-full border-2 border-slate-50">
                        {conv.unreadCount}
                      </div>
                    )}
                  </div>
                  <div className="flex-1 text-left">
                    <div className="flex items-center justify-between mb-0.5">
                      <span className="text-sm font-bold text-slate-800 truncate">{label}</span>
                      <span className="text-[10px] text-slate-400 font-medium shrink-0 ml-2">
                        {new Date(conv.lastTimestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 line-clamp-1">{conv.lastMessage}</p>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col bg-white">
        {selectedConversation ? (
          <>
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 bg-slate-900 text-white rounded-xl flex items-center justify-center">
                  <Users size={20} />
                </div>
                <div>
                  <h4 className="font-bold text-slate-800">
                    {getOtherParticipants(selectedConversation).join(', ') || 'Group Chat'}
                  </h4>
                  <div className="flex items-center gap-1.5">
                    <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full" />
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                      {selectedConversation.participants.length} participants
                    </span>
                  </div>
                </div>
              </div>
              <button
                aria-label="More options"
                className="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-50"
              >
                <MoreVertical size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-slate-50/30">
              {selectedConversation.messages.map(msg => {
                const isMine = msg.senderId === currentUserId;
                const member = staff.find(s => s.id === msg.senderId);
                return (
                  <div key={msg.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'} group`}>
                    <div className={`max-w-[70%] flex flex-col ${isMine ? 'items-end' : 'items-start'}`}>
                      {!isMine && (
                        <div className="flex items-center gap-2 mb-1.5">
                          <img
                            src={member?.avatar || 'https://picsum.photos/seed/default/100'}
                            alt=""
                            className="w-5 h-5 rounded-full object-cover"
                          />
                          <span className="text-[10px] font-bold text-slate-500">{msg.senderName}</span>
                        </div>
                      )}
                      <div className={`p-4 rounded-[24px] text-sm leading-relaxed shadow-sm ${isMine
                          ? 'bg-indigo-600 text-white rounded-tr-none'
                          : 'bg-white text-slate-700 border border-slate-100 rounded-tl-none'
                        }`}>
                        {msg.text}
                      </div>
                      <div className="flex items-center gap-2 mt-2">
                        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                          {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                        {isMine && <CheckCheck size={12} className="text-indigo-400" />}
                      </div>
                    </div>
                  </div>
                );
              })}
              <div ref={chatEndRef} />
            </div>

            <div className="p-6 border-t border-slate-100 bg-white">
              <div className="flex items-center gap-3 bg-slate-50 p-2 rounded-[24px] border border-slate-100">
                <input
                  type="text"
                  value={inputText}
                  onChange={e => setInputText(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleSend()}
                  placeholder="Type a message..."
                  className="flex-1 bg-transparent border-none focus:outline-none px-4 py-2 text-sm font-medium text-slate-700"
                />
                <button
                  onClick={handleSend}
                  disabled={!inputText.trim()}
                  aria-label="Send message"
                  className="w-12 h-12 bg-indigo-600 text-white rounded-2xl hover:bg-indigo-700 disabled:opacity-50 transition-all flex items-center justify-center shadow-lg shadow-indigo-900/10"
                >
                  <Send size={20} />
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-300">
            <MessageSquare size={64} className="mb-4 opacity-10" />
            <p className="font-bold">Select a conversation to start chatting</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default StaffMessaging;
