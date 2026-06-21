import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, KeyboardAvoidingView, Platform, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeContext';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { sendAIMessage } from '../services/api';

interface Message {
  id: number;
  type: 'user' | 'ai';
  content: string;
  timestamp: string;
  suggestions?: string[];
  contextUsed?: boolean;
  usedMLData?: boolean;
  intent?: string;
  provider?: string;
}

export function AIChatScreen({ navigation, route }: any) {
  const { colors, accent, gradients } = useTheme();
  const initialQuestion = route?.params?.question || null;
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([{
    id: 1, type: 'ai',
    content: "👋 Hello! I'm your EasyCar AI Automotive Assistant. I can help you with:\n\n• 🔍 Diagnosing DTC error codes\n• 📊 Interpreting live vehicle data\n• 🔮 Understanding AI risk predictions\n• 🔧 Maintenance recommendations\n• 🚗 General automotive questions\n\nHow can I assist you today?",
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    suggestions: ['Check my car health', 'What does P0300 mean?', 'Show risk analysis', 'Maintenance tips'],
  }]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<ScrollView>(null);

  // Handle initial question from navigation params (e.g., from OBD screen "Ask AI" button)
  useEffect(() => {
    if (initialQuestion) {
      handleSend(initialQuestion);
    }
  }, []);

  const handleSend = async (text?: string) => {
    const msg = text || inputValue.trim();
    if (!msg || isTyping) return;

    setError(null);
    const userMsg: Message = {
      id: messages.length + 1,
      type: 'user',
      content: msg,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setMessages(prev => [...prev, userMsg]);
    setInputValue('');
    setIsTyping(true);

    try {
      const response = await sendAIMessage(msg, sessionId || undefined);

      if (response.success && response.data) {
        const data = response.data;

        // Store session ID for conversation continuity
        if (data.sessionId) setSessionId(data.sessionId);

        // Build context indicators
        const contextParts: string[] = [];
        if (data.context_used) contextParts.push('📡 Vehicle context applied');
        if (data.used_ml_data) contextParts.push('🤖 ML predictions used');

        let replyContent = data.reply || 'I could not generate a response. Please try again.';
        if (contextParts.length > 0) {
          replyContent = contextParts.join(' | ') + '\n\n' + replyContent;
        }

        // Generate dynamic suggestions based on intent
        const suggestions = getSuggestionsForIntent(data.intent);

        const aiMsg: Message = {
          id: messages.length + 2,
          type: 'ai',
          content: replyContent,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          suggestions,
          contextUsed: data.context_used,
          usedMLData: data.used_ml_data,
          intent: data.intent,
          provider: data.provider,
        };
        setMessages(prev => [...prev, aiMsg]);
      } else {
        const errorMsg: Message = {
          id: messages.length + 2,
          type: 'ai',
          content: `⚠️ ${response.error || 'Failed to get AI response. Please check your connection and try again.'}`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          suggestions: ['Try again', 'Check car health'],
        };
        setMessages(prev => [...prev, errorMsg]);
      }
    } catch (err: any) {
      const errorMsg: Message = {
        id: messages.length + 2,
        type: 'ai',
        content: '⚠️ Network error. Please check your connection and try again.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        suggestions: ['Try again'],
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsTyping(false);
    }
  };

  const getSuggestionsForIntent = (intent?: string): string[] => {
    switch (intent) {
      case 'dtc_query': return ['Check another code', 'Book repair service', 'Show risk analysis'];
      case 'live_data': return ['Show risk prediction', 'Any DTC codes?', 'Maintenance tips'];
      case 'risk_query': return ['Book service now', 'Show live data', 'Explain this prediction'];
      case 'greeting': return ['Check my car health', 'What does P0300 mean?', 'Show risk analysis'];
      default: return ['Check car health', 'Show live data', 'Maintenance tips'];
    }
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.backgroundGradientStart }]} edges={['top']}>
      <LinearGradient colors={[colors.backgroundGradientStart, colors.backgroundGradientMid, colors.backgroundGradientEnd]} style={{ flex: 1 }}>
        {/* Header */}
        <View style={[styles.header, { borderBottomColor: colors.headerBorder }]}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={24} color={colors.textSecondary} />
          </TouchableOpacity>
          <LinearGradient colors={[accent.primary, accent.primaryDark]} style={styles.botAvatar}>
            <Ionicons name="chatbubble-ellipses" size={18} color="#fff" />
          </LinearGradient>
          <View style={{ flex: 1 }}>
            <View style={styles.titleRow}>
              <Text style={[styles.headerTitle, { color: colors.text }]}>AI Assistant</Text>
              <Badge text="Online" variant="lime" icon={<Ionicons name="sparkles" size={10} color="#a3e635" />} />
            </View>
            <Text style={[styles.headerSub, { color: colors.textSecondary }]}>Powered by EasyCar AI{sessionId ? ' • Session active' : ''}</Text>
          </View>
        </View>

        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
          <ScrollView ref={scrollRef} onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })} contentContainerStyle={styles.chatContent}>
            {messages.map((msg) => (
              <View key={msg.id} style={[styles.msgRow, msg.type === 'user' && { justifyContent: 'flex-end' }]}>
                {msg.type === 'ai' && (
                  <LinearGradient colors={[accent.primary, accent.primaryDark]} style={styles.avatarSmall}>
                    <Ionicons name="chatbubble-ellipses" size={14} color="#fff" />
                  </LinearGradient>
                )}
                <View style={{ maxWidth: '78%' }}>
                  <Card style={msg.type === 'user' ? { backgroundColor: colors.userBubble, borderColor: colors.userBubbleBorder } : {}}>
                    <View style={{ padding: 12 }}>
                      <Text style={[styles.msgText, { color: colors.text }]}>{msg.content}</Text>
                    </View>
                  </Card>
                  <View style={styles.metaRow}>
                    <Text style={[styles.timestamp, { color: colors.textMuted }, msg.type === 'user' && { textAlign: 'right' }]}>{msg.timestamp}</Text>
                    {msg.type === 'ai' && msg.provider && (
                      <Text style={[styles.providerTag, { color: colors.textMuted }]}>via {msg.provider}</Text>
                    )}
                  </View>
                  {msg.suggestions && msg.suggestions.length > 0 && (
                    <View style={styles.suggestionsRow}>
                      {msg.suggestions.map((s, i) => (
                        <TouchableOpacity key={i} onPress={() => handleSend(s)} style={[styles.suggestionBtn, { borderColor: colors.inputBorder }]}>
                          <Ionicons name="sparkles" size={12} color={colors.textAccent} />
                          <Text style={[styles.suggestionText, { color: colors.textAccent }]}>{s}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  )}
                </View>
                {msg.type === 'user' && (
                  <LinearGradient colors={gradients.cyan} style={styles.avatarSmall}>
                    <Ionicons name="person" size={14} color="#fff" />
                  </LinearGradient>
                )}
              </View>
            ))}
            {isTyping && (
              <View style={styles.msgRow}>
                <LinearGradient colors={[accent.primary, accent.primaryDark]} style={styles.avatarSmall}>
                  <Ionicons name="chatbubble-ellipses" size={14} color="#fff" />
                </LinearGradient>
                <Card>
                  <View style={styles.typingContainer}>
                    <ActivityIndicator size="small" color={accent.primary} />
                    <Text style={[styles.typingText, { color: colors.textSecondary }]}>AI is thinking...</Text>
                  </View>
                </Card>
              </View>
            )}
          </ScrollView>

          {/* Quick Actions */}
          <View style={[styles.quickBar, { borderTopColor: colors.cardBorder }]}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 12 }}>
              {[
                { icon: 'checkmark-circle', label: 'Health Check' },
                { icon: 'warning', label: 'Check P0300' },
                { icon: 'analytics', label: 'Risk Analysis' },
                { icon: 'build', label: 'Maintenance Tips' },
                { icon: 'speedometer', label: 'Live Data' },
              ].map((item, i) => (
                <TouchableOpacity key={i} style={[styles.quickBtn, { borderColor: colors.cardBorder }]} onPress={() => handleSend(item.label)}>
                  <Ionicons name={item.icon as any} size={14} color={colors.textSecondary} />
                  <Text style={[styles.quickLabel, { color: colors.textSecondary }]}>{item.label}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* Input */}
          <View style={[styles.inputBar, { borderTopColor: colors.cardBorder }]}>
            <TextInput
              value={inputValue}
              onChangeText={setInputValue}
              placeholder="Ask me anything about your car..."
              placeholderTextColor={colors.textMuted}
              style={[styles.chatInput, { backgroundColor: colors.chatInput, borderColor: colors.cardBorder, color: colors.text }]}
              returnKeyType="send"
              onSubmitEditing={() => handleSend()}
              editable={!isTyping}
            />
            <TouchableOpacity onPress={() => handleSend()} disabled={!inputValue.trim() || isTyping}>
              <LinearGradient colors={[accent.primary, accent.primaryDark]} style={[styles.sendBtn, (!inputValue.trim() || isTyping) && { opacity: 0.5 }]}>
                <Ionicons name="send" size={20} color="#fff" />
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </LinearGradient>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1 },
  botAvatar: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headerTitle: { fontSize: 15, fontWeight: '600' },
  headerSub: { fontSize: 11 },
  chatContent: { padding: 14, gap: 14, paddingBottom: 10 },
  msgRow: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  avatarSmall: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  msgText: { fontSize: 14, lineHeight: 20 },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 4, marginTop: 4 },
  timestamp: { fontSize: 11 },
  providerTag: { fontSize: 10, fontStyle: 'italic' },
  suggestionsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  suggestionBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, borderWidth: 1 },
  suggestionText: { fontSize: 12 },
  typingContainer: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 14 },
  typingText: { fontSize: 13 },
  quickBar: { borderTopWidth: 1, paddingVertical: 8 },
  quickBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, borderWidth: 1 },
  quickLabel: { fontSize: 12 },
  inputBar: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 10, borderTopWidth: 1 },
  chatInput: { flex: 1, borderWidth: 1, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 12, fontSize: 14 },
  sendBtn: { width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
});
