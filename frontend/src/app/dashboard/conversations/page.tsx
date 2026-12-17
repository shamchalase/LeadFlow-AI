'use client';

import React, { useEffect, useRef, useState } from 'react';
import { MessageSquare, Plus, Send, Users } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Badge, Modal } from '@/components/ui/Feedback';
import { Input } from '@/components/ui/Input';
import { useGetTeamMembersQuery } from '@/features/employees/employeesApi';
import {
  useCreateConversationMutation,
  useGetConversationsQuery,
  useGetMessagesQuery,
  useMarkConversationReadMutation,
  useSendChatMessageMutation,
} from '@/features/integrations/workspaceApi';
import { useAppDispatch, useAppSelector } from '@/hooks/useRedux';
import { formatDateTime } from '@/lib/utils';
import { api } from '@/services/api';
import { getSocket } from '@/services/socket';
import { addToast } from '@/store/uiSlice';

export default function ConversationsPage() {
  const dispatch = useAppDispatch();
  const currentUser = useAppSelector((s) => s.auth.user);

  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [messageText, setMessageText] = useState('');
  const [typingUser, setTypingUser] = useState<string | null>(null);
  const [newChatOpen, setNewChatOpen] = useState(false);
  const [chatType, setChatType] = useState<'direct' | 'group'>('direct');
  const [groupName, setGroupName] = useState('');
  const [selectedParticipants, setSelectedParticipants] = useState<string[]>([]);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { data: convData } = useGetConversationsQuery();
  const { data: teamData } = useGetTeamMembersQuery({});
  const { data: msgData } = useGetMessagesQuery(activeConvId || '', {
    skip: !activeConvId,
  });

  const [createConversation, { isLoading: creating }] =
    useCreateConversationMutation();
  const [sendMessage, { isLoading: sending }] = useSendChatMessageMutation();
  const [markRead] = useMarkConversationReadMutation();

  const conversations = convData?.data || [];
  const team = (teamData?.data?.users || []).filter(
    (u) => u.id !== currentUser?.id && u.isActive
  );
  const messages = msgData?.data || [];

  useEffect(() => {
    if (!activeConvId && conversations.length > 0) {
      setActiveConvId(String(conversations[0].id));
    }
  }, [conversations, activeConvId]);

  useEffect(() => {
    if (activeConvId) {
      markRead(activeConvId);
    }
  }, [activeConvId, markRead]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    const handleTyping = (payload: {
      conversationId: string;
      userName: string;
      isTyping: boolean;
    }) => {
      if (payload.conversationId === activeConvId) {
        setTypingUser(payload.isTyping ? payload.userName : null);
      }
    };

    const handlePresence = () => {
      dispatch(api.util.invalidateTags(['Chat', 'Team']));
    };

    const handleRead = () => {
      if (activeConvId) {
        dispatch(api.util.invalidateTags([{ type: 'Chat', id: activeConvId }]));
      }
    };

    socket.on('chat:typing', handleTyping);
    socket.on('presence:update', handlePresence);
    socket.on('chat:read', handleRead);

    return () => {
      socket.off('chat:typing', handleTyping);
      socket.off('presence:update', handlePresence);
      socket.off('chat:read');
    };
  }, [activeConvId, dispatch]);

  const handleTypingEmit = (isTyping: boolean) => {
    const socket = getSocket();
    if (socket && activeConvId) {
      socket.emit('chat:typing', { conversationId: activeConvId, isTyping });
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConvId || !messageText.trim()) return;
    await sendMessage({ conversationId: activeConvId, content: messageText }).unwrap();
    setMessageText('');
    handleTypingEmit(false);
  };

  const handleCreateConversation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedParticipants.length === 0) return;
    try {
      const res = await createConversation({
        type: chatType,
        ...(chatType === 'group' ? { name: groupName } : {}),
        participantIds: selectedParticipants,
      }).unwrap();
      setActiveConvId(String(res.data.id));
      setNewChatOpen(false);
      setSelectedParticipants([]);
      setGroupName('');
    } catch {
      dispatch(addToast({ title: 'Could not start conversation', variant: 'error' }));
    }
  };

  const getConversationTitle = (conv: Record<string, unknown>) => {
    if (conv.type === 'group' && conv.name) return String(conv.name);
    const participants = (conv.participants || []) as Array<Record<string, unknown>>;
    const others = participants.filter((p) => String(p.id) !== currentUser?.id);
    return others.map((p) => String(p.name)).join(', ') || 'Direct Chat';
  };

  const isOtherOnline = (conv: Record<string, unknown>) => {
    const participants = (conv.participants || []) as Array<Record<string, unknown>>;
    return participants.some(
      (p) => String(p.id) !== currentUser?.id && Boolean(p.isOnline)
    );
  };

  const activeConv = conversations.find((c) => String(c.id) === activeConvId);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Team Conversations
          </h1>
          <p className="text-sm text-slate-500">
            Real-time organization-isolated chat via Socket.io.
          </p>
        </div>
        <Button onClick={() => setNewChatOpen(true)}>
          <Plus className="h-4 w-4" /> New Chat
        </Button>
      </div>

      <Card className="grid h-[70vh] overflow-hidden md:grid-cols-3">
        {/* Conversation List */}
        <div className="border-r border-slate-200 overflow-y-auto dark:border-slate-800">
          {conversations.length === 0 ? (
            <div className="p-6 text-center text-sm text-slate-500">
              No conversations yet. Start a chat with a teammate.
            </div>
          ) : (
            conversations.map((conv) => {
              const id = String(conv.id);
              const unread = Number(conv.unreadCount || 0);
              const active = id === activeConvId;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveConvId(id)}
                  className={`flex w-full items-start justify-between border-b border-slate-100 px-4 py-3.5 text-left transition-colors dark:border-slate-800 ${
                    active
                      ? 'bg-indigo-50/80 dark:bg-indigo-950/40'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className={`h-2 w-2 rounded-full ${
                          isOtherOnline(conv) ? 'bg-emerald-500' : 'bg-slate-300'
                        }`}
                      />
                      <span className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                        {getConversationTitle(conv)}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-xs text-slate-500">
                      {String(conv.lastMessageText || 'No messages yet')}
                    </p>
                  </div>
                  {unread > 0 && (
                    <Badge className="bg-indigo-600 text-white">{unread}</Badge>
                  )}
                </button>
              );
            })
          )}
        </div>

        {/* Message Thread */}
        <div className="flex flex-col md:col-span-2">
          {activeConv ? (
            <>
              <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-indigo-600" />
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                    {getConversationTitle(activeConv)}
                  </h2>
                </div>
                {typingUser && (
                  <span className="text-xs italic text-indigo-600">
                    {typingUser} is typing...
                  </span>
                )}
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto p-5">
                {messages.map((msg) => {
                  const sender = (msg.sender || msg.senderId || {}) as Record<
                    string,
                    unknown
                  >;
                  const isMine = String(sender.id || sender._id) === currentUser?.id;
                  const readBy = (msg.readBy || []) as string[];
                  return (
                    <div
                      key={String(msg.id)}
                      className={`flex flex-col ${
                        isMine ? 'items-end' : 'items-start'
                      }`}
                    >
                      <span className="mb-1 text-[11px] text-slate-400">
                        {String(sender.name || 'Team Member')} ·{' '}
                        {formatDateTime(String(msg.createdAt))}
                      </span>
                      <div
                        className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm ${
                          isMine
                            ? 'bg-indigo-600 text-white'
                            : 'bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-slate-100'
                        }`}
                      >
                        {String(msg.content)}
                      </div>
                      {isMine && readBy.length > 1 && (
                        <span className="mt-0.5 text-[10px] text-slate-400">
                          Read
                        </span>
                      )}
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>

              <form
                onSubmit={handleSend}
                className="flex items-center gap-2 border-t border-slate-200 p-3 dark:border-slate-800"
              >
                <input
                  value={messageText}
                  onChange={(e) => {
                    setMessageText(e.target.value);
                    handleTypingEmit(e.target.value.length > 0);
                  }}
                  placeholder="Write a message to your teammate..."
                  className="h-10 flex-1 rounded-lg border border-slate-300 bg-white px-3 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950"
                />
                <Button type="submit" loading={sending}>
                  <Send className="h-4 w-4" />
                </Button>
              </form>
            </>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center p-8 text-slate-400">
              <MessageSquare className="mb-2 h-10 w-10" />
              <p className="text-sm">Select or start a conversation</p>
            </div>
          )}
        </div>
      </Card>

      <Modal
        open={newChatOpen}
        onClose={() => setNewChatOpen(false)}
        title="Start Team Conversation"
      >
        <form onSubmit={handleCreateConversation} className="space-y-4">
          <div className="flex gap-2">
            <Button
              type="button"
              size="sm"
              variant={chatType === 'direct' ? 'primary' : 'outline'}
              onClick={() => setChatType('direct')}
            >
              1-to-1 Chat
            </Button>
            <Button
              type="button"
              size="sm"
              variant={chatType === 'group' ? 'primary' : 'outline'}
              onClick={() => setChatType('group')}
            >
              Group Channel
            </Button>
          </div>

          {chatType === 'group' && (
            <Input
              label="Group Name"
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              placeholder="Sales Team Standup"
              required
            />
          )}

          <div className="space-y-2">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Select Team Members
            </p>
            <div className="max-h-48 space-y-2 overflow-y-auto rounded-lg border border-slate-200 p-3 dark:border-slate-800">
              {team.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Invite another team member on the Employees page first.
                </p>
              ) : (
                team.map((member) => (
                  <label
                    key={member.id}
                    className="flex items-center gap-2 text-sm"
                  >
                    <input
                      type="checkbox"
                      checked={selectedParticipants.includes(member.id)}
                      onChange={(e) => {
                        if (chatType === 'direct') {
                          setSelectedParticipants(
                            e.target.checked ? [member.id] : []
                          );
                        } else {
                          setSelectedParticipants((prev) =>
                            e.target.checked
                              ? [...prev, member.id]
                              : prev.filter((id) => id !== member.id)
                          );
                        }
                      }}
                    />
                    <span>
                      {member.name} ({member.role.replace('_', ' ')})
                    </span>
                  </label>
                ))
              )}
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setNewChatOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              loading={creating}
              disabled={selectedParticipants.length === 0}
            >
              Start Chat
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
