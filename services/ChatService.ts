import { supabase } from './SupabaseClient';

export interface Message {
  id: string;
  chatId: string;
  senderId: string;
  content: string;
  type: 'text' | 'image' | 'video' | 'snap';
  timestamp: number;
  isRead: boolean;
  mediaUrl?: string;
  duration?: number; // For snaps
}

export interface Chat {
  id: string;
  name: string;
  avatar: string;
  lastMessage: string;
  lastMessageTime: number;
  unreadCount: number;
  isGroup: boolean;
  participants: string[];
}

export interface Snap {
  id: string;
  senderId: string;
  recipientId: string;
  mediaUrl: string;
  type: 'image' | 'video';
  duration: number;
  timestamp: number;
  isViewed: boolean;
  isOpened: boolean;
  viewTime?: number;
}

class ChatService {
  async initialize() {
    // Nothing to init for Supabase client
    return;
  }

  async getChats(): Promise<Chat[]> {
    const { data, error } = await supabase.from('chats').select('*').order('last_message_time', { ascending: false });
    if (error || !data) return [];
    return data.map((row: any) => ({
      id: row.id,
      name: row.name,
      avatar: row.avatar,
      lastMessage: row.last_message,
      lastMessageTime: row.last_message_time,
      unreadCount: row.unread_count,
      isGroup: Boolean(row.is_group),
      participants: row.participants || [],
    }));
  }

  async createChat(chat: Omit<Chat, 'id' | 'lastMessage' | 'lastMessageTime' | 'unreadCount'>): Promise<string> {
    const id = `chat_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const now = Date.now();
    const { error } = await supabase.from('chats').insert([{
      id,
      name: chat.name,
      avatar: chat.avatar,
      last_message: '',
      last_message_time: now,
      unread_count: 0,
      is_group: chat.isGroup ? 1 : 0,
      participants: chat.participants,
    }]);

    if (error) return '';
    return id;
  }

  async getMessages(chatId: string): Promise<Message[]> {
    const { data, error } = await supabase.from('messages').select('*').eq('chat_id', chatId).order('timestamp', { ascending: true });
    if (error || !data) return [];
    return data.map((row: any) => ({
      id: row.id,
      chatId: row.chat_id,
      senderId: row.sender_id,
      content: row.content,
      type: row.type,
      timestamp: row.timestamp,
      isRead: Boolean(row.is_read),
      mediaUrl: row.media_url,
      duration: row.duration,
    }));
  }

  async sendMessage(message: Omit<Message, 'id' | 'timestamp' | 'isRead'>): Promise<string> {
    const id = `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const timestamp = Date.now();
    const { error } = await supabase.from('messages').insert([{
      id,
      chat_id: message.chatId,
      sender_id: message.senderId,
      content: message.content,
      type: message.type,
      timestamp,
      is_read: 0,
      media_url: message.mediaUrl,
      duration: message.duration,
    }]);

    if (error) return '';

    // increment unread_count safely
    const { data: chatRow } = await supabase.from('chats').select('unread_count').eq('id', message.chatId).single();
    const current = (chatRow as any)?.unread_count || 0;
    await supabase.from('chats').update({ last_message: message.content, last_message_time: timestamp, unread_count: current + 1 }).eq('id', message.chatId);

    return id;
  }

  async markMessageAsRead(messageId: string) {
    await supabase.from('messages').update({ is_read: 1 }).eq('id', messageId);
  }

  async sendSnap(snap: Omit<Snap, 'id' | 'timestamp' | 'isViewed' | 'isOpened'>): Promise<string> {
    const id = `snap_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const timestamp = Date.now();
    const { error } = await supabase.from('snaps').insert([{
      id,
      sender_id: snap.senderId,
      recipient_id: snap.recipientId,
      media_url: snap.mediaUrl,
      type: snap.type,
      duration: snap.duration,
      timestamp,
      is_viewed: 0,
      is_opened: 0,
    }]);

    if (error) return '';
    return id;
  }

  async getSnaps(userId: string): Promise<Snap[]> {
    const { data, error } = await supabase.from('snaps').select('*').eq('recipient_id', userId).order('timestamp', { ascending: false });
    if (error || !data) return [];
    return data.map((row: any) => ({
      id: row.id,
      senderId: row.sender_id,
      recipientId: row.recipient_id,
      mediaUrl: row.media_url,
      type: row.type,
      duration: row.duration,
      timestamp: row.timestamp,
      isViewed: Boolean(row.is_viewed),
      isOpened: Boolean(row.is_opened),
      viewTime: row.view_time,
    }));
  }

  async viewSnap(snapId: string) {
    await supabase.from('snaps').update({ is_viewed: 1, is_opened: 1, view_time: Date.now() }).eq('id', snapId);
  }

  async deleteSnap(snapId: string) {
    await supabase.from('snaps').delete().eq('id', snapId);
  }

  async clearAllData() {
    await supabase.from('messages').delete();
    await supabase.from('snaps').delete();
    await supabase.from('chats').delete();
  }
}

export const chatService = new ChatService();


