// src/pages/chats/Inbox.tsx
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Sparkles, MessageCircleCode, UserPlus } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useInbox } from '../../hooks/useInbox';
import { useUserSearch } from '../../hooks/useUserSearch';
import { getOrCreateChatRoom } from '../../services/chats';

export const Inbox: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { threads, loading: inboxLoading } = useInbox();
  
  const [searchQuery, setSearchQuery] = useState('');
  const { results: searchResults, loading: searchLoading } = useUserSearch(searchQuery);
  const [activeTab, setActiveTab] = useState<'all' | 'unread'>('all');

  // Format timestamp helper
  const formatTimestamp = (timestamp: any): string => {
    if (!timestamp) return 'Just now';
    let date: Date;
    if (typeof timestamp.toMillis === 'function') {
      date = new Date(timestamp.toMillis());
    } else if (timestamp.seconds) {
      date = new Date(timestamp.seconds * 1000);
    } else {
      date = new Date(timestamp);
    }
    
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  // Filter threads based on search input (fallback if not searching globally) and tabs
  const filteredThreads = threads.filter((thread) => {
    const otherUser = thread.otherUser;
    const nameMatch = otherUser
      ? otherUser.username.toLowerCase().includes(searchQuery.toLowerCase())
      : false;
    const msgMatch = thread.room.lastMessage
      ? thread.room.lastMessage.toLowerCase().includes(searchQuery.toLowerCase())
      : false;

    const matchesSearch = nameMatch || msgMatch;

    if (activeTab === 'unread') {
      const myUnread = user ? thread.room.unreadCounts?.[user.uid] || 0 : 0;
      return matchesSearch && myUnread > 0;
    }
    return matchesSearch;
  });

  const handleSelectUser = async (otherUid: string) => {
    if (!user) return;
    try {
      const room = await getOrCreateChatRoom(user.uid, otherUid);
      navigate(`/chats/${room.roomId}`);
    } catch (err) {
      console.error('[MUN-T] Failed to create or retrieve chatroom:', err);
    }
  };

  const isSearching = searchQuery.trim().length > 0;

  return (
    <div className="flex-1 flex flex-col bg-surface/20 border border-border/40 rounded-2xl overflow-hidden glass-panel h-[calc(100vh-140px)] md:h-[calc(100vh-80px)] animate-fade-in">
      {/* Search & Tabs Header */}
      <div className="p-5 border-b border-border/50 bg-surface/50 backdrop-blur-sm space-y-4">
        <div className="flex justify-between items-center">
          <h2 className="text-xl font-bold tracking-tight text-white flex items-center space-x-2">
            <MessageCircleCode size={22} className="text-primary" />
            <span>Secure Inbox</span>
          </h2>
          <span className="text-xs bg-primary/10 border border-primary/20 text-primary px-3 py-1 rounded-full font-bold flex items-center space-x-1 shadow-neon-purple/20">
            <Sparkles size={12} className="animate-spin" style={{ animationDuration: '4s' }} />
            <span>Encrypted</span>
          </span>
        </div>

        {/* Search Field */}
        <div className="relative flex items-center">
          <div className="absolute left-3.5 text-text-muted">
            <Search size={16} />
          </div>
          <input
            type="text"
            placeholder="Search users by username to start chat..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[#0E0E0E] text-white placeholder-text-muted text-xs rounded-xl border border-border/80 pl-10 pr-4 py-3 focus:outline-none focus:border-primary transition-all duration-300"
          />
        </div>

        {/* Tab Filters (only relevant when not searching globally) */}
        {!isSearching && (
          <div className="flex space-x-2 border-b border-border/10 pb-1">
            {(['all', 'unread'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`text-xs font-semibold px-4 py-2 rounded-lg transition-all duration-300 uppercase tracking-wider ${
                  activeTab === tab
                    ? 'bg-primary/25 border border-primary/30 text-white shadow-neon-purple/20'
                    : 'text-text-secondary hover:text-white hover:bg-surface-hover/55'
                }`}
              >
                {tab === 'unread' ? 'Unread Chats' : 'All Chats'}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Chat Threads Scroll Grid / Search Results */}
      <div className="flex-1 overflow-y-auto divide-y divide-border/20 p-2 space-y-1">
        {isSearching ? (
          // Global User Search Mode
          searchLoading ? (
            <div className="text-center py-10 text-xs text-text-secondary">
              Searching network directory...
            </div>
          ) : searchResults.length > 0 ? (
            searchResults.map((searchedUser) => {
              const userInitials = searchedUser.username.slice(0, 2).toUpperCase();
              return (
                <div
                  key={searchedUser.uid}
                  onClick={() => handleSelectUser(searchedUser.uid)}
                  className="flex items-center justify-between p-3.5 rounded-xl cursor-pointer hover:bg-surface-hover/80 transition-all duration-300 group border border-transparent hover:border-border/30 animate-fade-in"
                >
                  <div className="flex items-center space-x-4 min-w-0 flex-1">
                    <div className="relative flex-shrink-0">
                      {searchedUser.profilePicture ? (
                        <img
                          src={searchedUser.profilePicture}
                          alt={searchedUser.username}
                          className="w-12 h-12 rounded-full object-cover border-2 border-border group-hover:border-primary/50 transition-all duration-300"
                        />
                      ) : (
                        <div className="w-12 h-12 bg-surface border-2 border-border group-hover:border-primary/50 text-white flex items-center justify-center font-bold text-xs rounded-full transition-all duration-300">
                          {userInitials}
                        </div>
                      )}
                      {searchedUser.online ? (
                        <span className="absolute bottom-0.5 right-0.5 w-3 h-3 bg-emerald-500 border-[2px] border-surface rounded-full shadow-lg" />
                      ) : (
                        <span className="absolute bottom-0.5 right-0.5 w-3 h-3 bg-zinc-600 border-[2px] border-surface rounded-full shadow-lg" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center space-x-2">
                        <span className="text-sm font-bold text-white group-hover:text-primary transition-colors truncate">
                          {searchedUser.username}
                        </span>
                        <span className="text-[9px] bg-primary/20 text-primary px-1.5 py-0.5 rounded font-black tracking-widest uppercase">
                          Node
                        </span>
                      </div>
                      <p className="text-xs truncate mt-0.5 text-text-secondary">
                        {searchedUser.bio || 'Active operator node.'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center text-primary group-hover:translate-x-1 transition-transform duration-300">
                    <UserPlus size={16} />
                  </div>
                </div>
              );
            })
          ) : (
            <div className="flex flex-col items-center justify-center py-20 text-center px-4">
              <div className="w-12 h-12 rounded-full bg-border/20 flex items-center justify-center text-text-muted mb-3">
                <Search size={20} />
              </div>
              <p className="text-sm text-white font-medium">No Operators Found</p>
              <p className="text-xs text-text-muted mt-1">No usernames match the search request.</p>
            </div>
          )
        ) : (
          // Inbox Thread list Mode
          inboxLoading ? (
            <div className="text-center py-10 text-xs text-text-secondary">
              Synchronizing secure inbox channels...
            </div>
          ) : filteredThreads.length > 0 ? (
            filteredThreads.map((thread) => {
              const room = thread.room;
              const otherUser = thread.otherUser;
              
              if (!otherUser) return null;

              const userInitials = otherUser.username.slice(0, 2).toUpperCase();
              const myUnread = user ? room.unreadCounts?.[user.uid] || 0 : 0;

              return (
                <div
                  key={room.roomId}
                  onClick={() => navigate(`/chats/${room.roomId}`)}
                  className="flex items-center justify-between p-3.5 rounded-xl cursor-pointer hover:bg-surface-hover/80 transition-all duration-300 group border border-transparent hover:border-border/30"
                >
                  <div className="flex items-center space-x-4 min-w-0 flex-1">
                    <div className="relative flex-shrink-0">
                      {otherUser.profilePicture ? (
                        <img
                          src={otherUser.profilePicture}
                          alt={otherUser.username}
                          className="w-12 h-12 rounded-full object-cover border-2 border-border group-hover:border-primary/50 transition-all duration-300"
                        />
                      ) : (
                        <div className="w-12 h-12 bg-surface border-2 border-border group-hover:border-primary/50 text-white flex items-center justify-center font-bold text-xs rounded-full transition-all duration-300">
                          {userInitials}
                        </div>
                      )}
                      {otherUser.online ? (
                        <span className="absolute bottom-0.5 right-0.5 w-3 h-3 bg-emerald-500 border-[2px] border-surface rounded-full shadow-lg" />
                      ) : (
                        <span className="absolute bottom-0.5 right-0.5 w-3 h-3 bg-zinc-600 border-[2px] border-surface rounded-full shadow-lg" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center space-x-2">
                        <span className="text-sm font-bold text-white group-hover:text-primary transition-colors truncate">
                          {otherUser.username}
                        </span>
                        <span className="text-[9px] bg-primary/20 text-primary px-1.5 py-0.5 rounded font-black tracking-widest uppercase">
                          Node
                        </span>
                      </div>
                      <p className={`text-xs truncate mt-0.5 ${
                        myUnread > 0 ? 'text-white font-semibold' : 'text-text-secondary'
                      }`}>
                        {room.lastMessage || 'No transmissions recorded.'}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col items-end space-y-2 ml-4 flex-shrink-0">
                    <span className="text-[10px] text-text-muted">{formatTimestamp(room.lastTimestamp)}</span>
                    {myUnread > 0 ? (
                      <span className="flex items-center justify-center min-w-[20px] h-[20px] rounded-full bg-primary text-[10px] font-black text-white px-1 shadow-neon-purple">
                        {myUnread}
                      </span>
                    ) : (
                      <div className="h-5" />
                    )}
                  </div>
                </div>
              );
            })
          ) : (
            <div className="flex flex-col items-center justify-center py-20 text-center px-4">
              <div className="w-12 h-12 rounded-full bg-border/20 flex items-center justify-center text-text-muted mb-3">
                <MessageCircleCode size={20} />
              </div>
              <p className="text-sm text-white font-medium">No Active Transmissions</p>
              <p className="text-xs text-text-muted mt-1">Use the search directory above to start a secure channel.</p>
            </div>
          )
        )}
      </div>
    </div>
  );
};

export default Inbox;
