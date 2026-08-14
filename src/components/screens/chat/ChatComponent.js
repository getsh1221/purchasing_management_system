import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  ScrollView
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Typography from '../../ui/Typography';
import Card from '../../ui/Card';
import Button from '../../ui/Button';
import { 
  sendMessageRTDB as sendMessage,
  getMessagesRTDB as getMessages,
  subscribeToMessagesRTDB as subscribeToMessages
} from '../../../config/firebase';

const ChatComponent = ({ 
  theme, 
  userRole, 
  userId, 
  userName,
  recipientRole,
  productInfo, 
  requestId,
  onClose 
}) => {
  console.log("ChatComponent rendering with props:", { userRole, userId, userName, recipientRole, requestId });
  console.log("Product info:", productInfo);
  
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const flatListRef = useRef(null);
  
  // Initialize the chat
  useEffect(() => {
    let isMounted = true;
    let timeoutId;
    
    console.log(`[ChatComponent] useEffect for requestId: ${requestId} - Mounted: ${isMounted}`);
    
    const fetchInitialMessages = async () => {
      try {
        if (!isMounted || !requestId) return;
        setLoading(true);
        console.log(`[ChatComponent] Fetching initial messages (RTDB) for request: ${requestId}`);
        
        const result = await getMessages(requestId);
        if (!isMounted) return;
        
        if (result.success) {
          console.log(`[ChatComponent] Successfully loaded ${result.messages.length} initial messages (RTDB):`, JSON.stringify(result.messages, null, 2));
          setMessages(result.messages);
        } else {
          console.error('[ChatComponent] Error getting initial messages (RTDB):', result.message);
        }
      } catch (error) {
        console.error('[ChatComponent] Exception fetching initial messages (RTDB):', error);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };
    
    if (requestId) {
      fetchInitialMessages();
    } else {
      console.warn("[ChatComponent] No requestId provided, skipping initial fetch and subscription.");
      setLoading(false);
      setMessages([]);
    }
    
    timeoutId = setTimeout(() => {
      if (isMounted && loading) {
        console.log('[ChatComponent] Loading messages timed out (RTDB), continuing anyway');
        setLoading(false);
      }
    }, 10000); // 10 seconds timeout
    
    let unsubscribe = null;
    if (requestId) {
      console.log(`[ChatComponent] Setting up subscription (RTDB) for request: ${requestId}`);
      unsubscribe = subscribeToMessages(requestId, (newMessages) => {
        if (isMounted) {
          console.log(`[ChatComponent] Real-time update received (RTDB) for ${requestId}: ${newMessages.length} messages:`, JSON.stringify(newMessages, null, 2));
          setMessages(newMessages);
        }
      });
    }
    
    return () => {
      console.log(`[ChatComponent] Cleaning up for requestId: ${requestId} (RTDB) - Mounted: false`);
      isMounted = false;
      clearTimeout(timeoutId);
      if (unsubscribe) {
        console.log(`[ChatComponent] Unsubscribing from messages (RTDB) for ${requestId}`);
        unsubscribe();
      }
    };
  }, [requestId]);
  
  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (messages.length > 0 && flatListRef.current) {
      setTimeout(() => {
        flatListRef.current.scrollToEnd({ animated: true });
      }, 200);
    }
  }, [messages]);
  
  // Handle sending a new message
  const handleSendMessage = async () => {
    if (!newMessage.trim() || !requestId) {
      console.warn("[ChatComponent] Cannot send message: empty or no requestId");
      return;
    }
    
    try {
      setSending(true);
      const messageData = {
        text: newMessage,
        senderId: userId,
        senderName: userName,
        senderRole: userRole,
        requestId,
        relatedProduct: productInfo ? {
          name: productInfo.name,
          quantity: productInfo.quantity
        } : null,
        timestamp: new Date().toISOString()
      };
      
      console.log("[ChatComponent] Sending message (RTDB):", messageData);
      const result = await sendMessage(messageData);
      
      if (result.success) {
        console.log("[ChatComponent] Message sent successfully (RTDB)");
        setNewMessage('');
      } else {
        console.error("[ChatComponent] Failed to send message (RTDB):", result.message);
      }
    } catch (error) {
      console.error('[ChatComponent] Error sending message (RTDB):', error);
    } finally {
      setSending(false);
    }
  };
  
  // Render individual message item
  const renderMessageItem = ({ item }) => {
    if (!item) return null;
    
    const isCurrentUser = item.senderRole === userRole;
    const displayTime = item.timestamp ? new Date(item.timestamp).toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit' 
    }) : (item.createdAt ? new Date(item.createdAt).toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'}) : 'Sending...');
    
    const primaryColor = theme?.colors?.primary || '#007BFF';
    const bgColor = theme?.colors?.backgroundLight || '#F5F5F5';
    const textColor = theme?.colors?.text || '#333';
    const textSecondaryColor = theme?.colors?.textSecondary || '#999';
    
    return (
      <View style={[
        styles.messageContainer,
        isCurrentUser ? styles.currentUserMessage : styles.otherUserMessage
      ]}>
        <View style={[
          styles.messageBubble,
          {
            backgroundColor: isCurrentUser ? primaryColor : bgColor,
            borderBottomLeftRadius: isCurrentUser ? 15 : 5,
            borderBottomRightRadius: isCurrentUser ? 5 : 15,
          }
        ]}>
          <Typography 
            variant="caption" 
            style={{ 
              color: isCurrentUser ? '#FFFFFF' : textSecondaryColor,
              fontWeight: 'bold',
              marginBottom: 3
            }}
          >
            {item.senderName || 'Unknown'} ({item.senderRole || 'User'})
          </Typography>
          
          <Typography 
            variant="body" 
            style={{ 
              color: isCurrentUser ? '#FFFFFF' : textColor,
            }}
          >
            {item.text || ''}
          </Typography>
          
          <Typography 
            variant="caption" 
            style={{ 
              color: isCurrentUser ? 'rgba(255, 255, 255, 0.7)' : textSecondaryColor,
              alignSelf: 'flex-end',
              marginTop: 5,
              fontSize: 10
            }}
          >
            {displayTime}
          </Typography>
        </View>
      </View>
    );
  };
  
  // Render chat header with product information
  const renderChatHeader = () => (
    <View style={styles.chatHeader}>
      <View style={styles.headerContent}>
        <Typography variant="h3" style={{ marginBottom: 5 }}>
          Chat with {recipientRole || 'User'}
        </Typography>
        
        {productInfo && (
          <Card style={styles.productInfoCard}>
            <Typography variant="caption" style={{ color: theme?.colors?.textSecondary || '#999' }}>
              About Item:
            </Typography>
            <Typography variant="body" style={{ fontWeight: 'bold' }}>
              {productInfo.name || 'Unknown Item'} {productInfo.quantity ? `(Qty: ${productInfo.quantity})` : ''}
            </Typography>
          </Card>
        )}
      </View>
      
      <TouchableOpacity 
        onPress={onClose}
        style={styles.closeButton}
      >
        <Ionicons name="close-circle" size={28} color={theme?.colors?.textSecondary || '#999'} />
      </TouchableOpacity>
    </View>
  );
  
  // Render product info card with enhanced metadata
  const renderProductInfo = () => {
    if (!productInfo) return null;

    return (
      <ScrollView style={{ maxHeight: 180, marginHorizontal: 10, marginTop: 5, marginBottom: 10 }} contentContainerStyle={{ flexGrow: 1 }} showsVerticalScrollIndicator={true}>
        <Card style={[styles.productInfoCard, { backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.primary, shadowColor: theme.colors.primary, shadowOpacity: 0.15, shadowRadius: 8, elevation: 4 }]}>        
          <View style={styles.productHeader}>
            <Ionicons name="cube" size={24} color={theme.colors.primary} />
            <Typography variant="h3" style={{ marginLeft: 10, color: theme.colors.text }}>
              Product Information
            </Typography>
          </View>
          <View style={styles.metadataSection}>
            <Typography variant="subtitle" style={styles.sectionTitle}>
              <Ionicons name="cart-outline" size={18} color={theme.colors.primary} /> Purchase Request Details
            </Typography>
            <View style={styles.productDetails}>
              <View style={styles.detailRow}>
                <Ionicons name="cube-outline" size={16} color={theme.colors.textSecondary} />
                <Typography variant="body" style={styles.detailText}>
                  Item Name: {productInfo.name}
                </Typography>
              </View>
              <View style={styles.detailRow}>
                <Ionicons name="calculator-outline" size={16} color={theme.colors.textSecondary} />
                <Typography variant="body" style={styles.detailText}>
                  Quantity Requested: {productInfo.quantity}
                </Typography>
              </View>
              {productInfo.department && (
                <View style={styles.detailRow}>
                  <Ionicons name="business-outline" size={16} color={theme.colors.textSecondary} />
                  <Typography variant="body" style={styles.detailText}>
                    Requesting Department: {productInfo.department}
                  </Typography>
                </View>
              )}
              {productInfo.requestDate && (
                <View style={styles.detailRow}>
                  <Ionicons name="calendar-outline" size={16} color={theme.colors.textSecondary} />
                  <Typography variant="body" style={styles.detailText}>
                    Request Date: {new Date(productInfo.requestDate).toLocaleDateString()}
                  </Typography>
                </View>
              )}
              {productInfo.budgetEstimate && (
                <View style={styles.detailRow}>
                  <Ionicons name="cash-outline" size={16} color={theme.colors.textSecondary} />
                  <Typography variant="body" style={styles.detailText}>
                    Budget Estimate: ETB {productInfo.budgetEstimate}
                  </Typography>
                </View>
              )}
              <View style={styles.detailRow}>
                <Ionicons name="flag-outline" size={16} color={theme.colors.textSecondary} />
                <Typography variant="body" style={[
                  styles.detailText,
                  { color: productInfo.status === 'approved' ? theme.colors.success : theme.colors.warning }
                ]}>
                  Status: {productInfo.status}
                </Typography>
              </View>
              {productInfo.requestId && (
                <View style={styles.detailRow}>
                  <Ionicons name="key-outline" size={16} color={theme.colors.textSecondary} />
                  <Typography variant="body" style={styles.detailText}>
                    Request ID: {productInfo.requestId}
                  </Typography>
                </View>
              )}
            </View>
          </View>
          {productInfo.description && (
            <View style={styles.descriptionSection}>
              <Typography variant="subtitle" style={styles.sectionTitle}>
                <Ionicons name="document-text-outline" size={18} color={theme.colors.primary} /> Description
              </Typography>
              <Typography variant="body" style={styles.descriptionText}>
                {productInfo.description}
              </Typography>
            </View>
          )}
        </Card>
      </ScrollView>
    );
  };
  
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
      keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}
    >
      {renderChatHeader()}
      
      {renderProductInfo()}
      
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme?.colors?.primary} />
          <Typography variant="body" style={{ marginTop: 10, color: theme?.colors?.textSecondary }}>
            Loading messages...
          </Typography>
        </View>
      ) : (
        <>
          <FlatList
            ref={flatListRef}
            data={messages}
            renderItem={renderMessageItem}
            keyExtractor={(item, index) => item?.id || index.toString()}
            style={styles.messagesList}
            contentContainerStyle={styles.messagesContent}
            onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
            onLayout={() => flatListRef.current?.scrollToEnd({ animated: true })}
            ListEmptyComponent={() => (
              <View style={styles.emptyMessages}>
                <Ionicons name="chatbubble-ellipses-outline" size={48} color={theme?.colors?.textSecondary || '#999'} />
                <Typography variant="body" style={{ color: theme?.colors?.textSecondary || '#999', marginTop: 10, textAlign: 'center' }}>
                  No messages yet. Start the conversation!
                </Typography>
              </View>
            )}
          />
          
          <View style={styles.inputContainer}>
            <TextInput
              style={[
                styles.input,
                { 
                  backgroundColor: theme?.colors?.surface,
                  color: theme?.colors?.text,
                  borderColor: theme?.colors?.border
                }
              ]}
              placeholder="Type a message..."
              placeholderTextColor={theme?.colors?.textSecondary}
              value={newMessage}
              onChangeText={setNewMessage}
              multiline
            />
            <TouchableOpacity
              style={[
                styles.sendButton,
                { backgroundColor: theme?.colors?.primary },
                sending && styles.sendingButton
              ]}
              onPress={handleSendMessage}
              disabled={sending || !newMessage.trim()}
            >
              {sending ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Ionicons name="send" size={20} color="#FFFFFF" />
              )}
            </TouchableOpacity>
          </View>
        </>
      )}
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 15,
    overflow: 'hidden',
    width: '100%',
    height: '100%',
  },
  chatHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#EEEEEE',
    backgroundColor: '#FFFFFF',
  },
  headerContent: {
    flex: 1,
  },
  closeButton: {
    padding: 5,
  },
  productInfoCard: {
    margin: 10,
    padding: 15,
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  productHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#EEEEEE',
  },
  metadataSection: {
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
  },
  productDetails: {
    backgroundColor: 'rgba(0, 0, 0, 0.02)',
    padding: 12,
    borderRadius: 8,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    paddingVertical: 4,
  },
  detailText: {
    marginLeft: 8,
    flex: 1,
  },
  descriptionSection: {
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: '#EEEEEE',
  },
  descriptionText: {
    backgroundColor: 'rgba(0, 0, 0, 0.02)',
    padding: 12,
    borderRadius: 8,
    lineHeight: 20,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  messagesList: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  messagesContent: {
    padding: 15,
    paddingBottom: 20,
  },
  emptyMessages: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 50,
  },
  messageContainer: {
    marginBottom: 15,
    maxWidth: '80%',
  },
  currentUserMessage: {
    alignSelf: 'flex-end',
  },
  otherUserMessage: {
    alignSelf: 'flex-start',
  },
  messageBubble: {
    padding: 12,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderTopWidth: 1,
    borderTopColor: '#EEEEEE',
    backgroundColor: '#FFFFFF',
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 20,
    padding: 10,
    maxHeight: 100,
    backgroundColor: '#F9F9F9',
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 10,
  },
  sendingButton: {
    opacity: 0.7,
  },
});

export default ChatComponent; 