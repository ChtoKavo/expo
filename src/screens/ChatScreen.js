import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  FlatList,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import io from 'socket.io-client';
import { messageAPI } from '../services/api';

const ChatScreen = ({ route, navigation }) => {
  const { user } = route.params;
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [currentUser, setCurrentUser] = useState(null);
  const [socket, setSocket] = useState(null);
  const flatListRef = useRef(null);

  useEffect(() => {
    loadCurrentUser();
  }, []);

  useEffect(() => {
    if (currentUser) {
      loadMessages();
      
      const socketConnection = io('http://151.241.228.247:3001', {
        transports: ['websocket', 'polling'],
        upgrade: true,
        rememberUpgrade: true
      });
      setSocket(socketConnection);
      
      socketConnection.on('connect', () => {
        console.log('Подключено к WebSocket');
      });
      
      socketConnection.on('disconnect', () => {
        console.log('Отключено от WebSocket');
      });
      
      const handleNewMessage = (message) => {
        console.log('Получено сообщение:', message);
        console.log('Текущие ID:', { currentUserId: currentUser.id, chatUserId: user.id });
        
        // Проверяем, относится ли сообщение к этому чату
        const isForThisChat = 
          (message.sender_id === user.id && message.receiver_id === currentUser.id) ||
          (message.sender_id === currentUser.id && message.receiver_id === user.id);
        
        if (isForThisChat) {
          console.log('Сообщение подходит для этого чата');
          setMessages(prev => {
            // Проверяем на дубликаты
            const exists = prev.some(msg => msg.id === message.id);
            if (exists) {
              console.log('Сообщение уже существует');
              return prev;
            }
            console.log('Добавляем новое сообщение через WebSocket');
            const newMessages = [...prev, message];
            // Автоскролл только для сообщений от других пользователей
            if (message.sender_id !== currentUser.id) {
              setTimeout(() => scrollToBottom(), 100);
            }
            return newMessages;
          });
        } else {
          console.log('Сообщение не для этого чата');
        }
      };
      
      socketConnection.on('new_message', handleNewMessage);
      
      return () => {
        console.log('Закрываем WebSocket соединение');
        socketConnection.disconnect();
      };
    }
  }, [currentUser?.id, user.id]);

  const loadCurrentUser = async () => {
    const userData = await AsyncStorage.getItem('user');
    setCurrentUser(JSON.parse(userData));
  };

  const scrollToBottom = React.useCallback(() => {
    if (flatListRef.current) {
      flatListRef.current.scrollToEnd({ animated: true });
    }
  }, []);

  const loadMessages = async () => {
    try {
      const response = await messageAPI.getMessages(user.id);
      setMessages(response.data);
      // Автоскролл только при первой загрузке
      if (response.data.length > 0) {
        setTimeout(() => scrollToBottom(), 300);
      }
    } catch (error) {
      console.error('Ошибка загрузки сообщений:', error);
      if (error.response?.status === 401) {
        Alert.alert('Ошибка', 'Сессия истекла. Войдите снова', [
          { text: 'OK', onPress: () => navigation.replace('Login') }
        ]);
      } else {
        Alert.alert('Ошибка', 'Не удалось загрузить сообщения');
      }
    }
  };

  const sendMessage = async () => {
    if (!newMessage.trim()) {
      Alert.alert('Ошибка', 'Введите сообщение');
      return;
    }
    if (newMessage.length > 1000) {
      Alert.alert('Ошибка', 'Сообщение слишком длинное');
      return;
    }
    
    const messageText = newMessage.trim();
    setNewMessage(''); // Очищаем поле сразу
    
    try {
      console.log('Отправка сообщения:', { receiver_id: user.id, message: messageText });
      const response = await messageAPI.sendMessage({
        receiver_id: user.id,
        message: messageText,
      });
      console.log('Ответ сервера:', response.data);
      
      // Добавляем сообщение сразу в чат
      setMessages(prev => {
        const exists = prev.some(msg => msg.id === response.data.id);
        if (exists) return prev;
        setTimeout(() => scrollToBottom(), 100);
        return [...prev, response.data];
      });
    } catch (error) {
      console.error('Ошибка отправки сообщения:', error);
      setNewMessage(messageText); // Возвращаем текст при ошибке
      
      if (error.response?.status === 401) {
        Alert.alert('Ошибка', 'Сессия истекла. Войдите снова', [
          { text: 'OK', onPress: () => navigation.replace('Login') }
        ]);
      } else {
        const errorMessage = error.response?.data?.error || 'Не удалось отправить сообщение';
        Alert.alert('Ошибка отправки', errorMessage);
      }
    }
  };

  const renderMessage = React.useCallback(({ item }) => {
    const isSent = item.sender_id === currentUser?.id;
    return (
      <View
        style={[
          styles.messageContainer,
          isSent ? styles.sentMessage : styles.receivedMessage,
        ]}
      >
        <Text style={[
          styles.messageText,
          isSent ? styles.sentText : styles.receivedText
        ]}>
          {item.message}
        </Text>
        <Text style={[
          styles.messageTime,
          isSent ? styles.sentTime : styles.receivedTime
        ]}>
          {new Date(item.created_at).toLocaleTimeString()}
        </Text>
      </View>
    );
  }, [currentUser?.id]);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backButton}>← Назад</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{user.username}</Text>
      </View>
      
      <FlatList
        ref={flatListRef}
        data={messages}
        renderItem={renderMessage}
        keyExtractor={(item) => item.id.toString()}
        style={styles.messagesList}
        showsVerticalScrollIndicator={true}
        contentContainerStyle={styles.messagesContainer}
        scrollEnabled={true}
        nestedScrollEnabled={true}
      />
      
      <View style={styles.inputContainer}>
        <TextInput
          style={styles.textInput}
          value={newMessage}
          onChangeText={setNewMessage}
          placeholder="Введите сообщение..."
          multiline
        />
        <TouchableOpacity style={styles.sendButton} onPress={sendMessage}>
          <Text style={styles.sendButtonText}>➤</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  backButton: {
    color: '#007AFF',
    marginRight: 15,
    fontSize: 16,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  messagesList: {
    flex: 1,
    padding: 10,
    paddingBottom: 80,
  },
  messagesContainer: {
    paddingBottom: 10,
  },
  messageContainer: {
    marginVertical: 5,
    padding: 12,
    borderRadius: 15,
    maxWidth: '80%',
  },
  sentMessage: {
    backgroundColor: '#007AFF',
    alignSelf: 'flex-end',
  },
  receivedMessage: {
    backgroundColor: '#fff',
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: '#eee',
  },
  messageText: {
    fontSize: 16,
  },
  sentText: {
    color: '#fff',
  },
  receivedText: {
    color: '#333',
  },
  messageTime: {
    fontSize: 12,
    marginTop: 5,
  },
  sentTime: {
    color: '#fff',
    opacity: 0.7,
  },
  receivedTime: {
    color: '#666',
  },
  inputContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    padding: 10,
    backgroundColor: '#fff',
    alignItems: 'flex-end',
    borderTopWidth: 1,
    borderTopColor: '#eee',
    zIndex: 1000,
    elevation: 10,
  },
  textInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingVertical: 10,
    marginRight: 10,
    maxHeight: 100,
    backgroundColor: '#f9f9f9',
  },
  sendButton: {
    backgroundColor: '#007AFF',
    borderRadius: 20,
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
});

export default ChatScreen;