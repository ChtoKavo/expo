import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Image,
} from 'react-native';
import { friendAPI } from '../services/api';

const FriendsScreen = ({ navigation }) => {
  const [friends, setFriends] = useState([]);
  const [searchResults, setSearchResults] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('friends'); // 'friends' или 'search'
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadFriends();
  }, []);

  const loadFriends = async () => {
    try {
      const response = await friendAPI.getFriends();
      setFriends(response.data);
    } catch (error) {
      console.error('Ошибка загрузки друзей:', error);
      Alert.alert('Ошибка', 'Не удалось загрузить список друзей');
    }
  };

  const searchUsers = async (query) => {
    if (query.length < 2) {
      setSearchResults([]);
      return;
    }

    setLoading(true);
    try {
      const response = await friendAPI.searchUsers(query);
      setSearchResults(response.data);
    } catch (error) {
      console.error('Ошибка поиска:', error);
      Alert.alert('Ошибка', 'Не удалось выполнить поиск');
    } finally {
      setLoading(false);
    }
  };

  const sendFriendRequest = async (userId) => {
    try {
      await friendAPI.sendFriendRequest(userId);
      Alert.alert('Успех', 'Заявка в друзья отправлена');
      loadFriends();
      if (searchQuery) {
        searchUsers(searchQuery);
      }
    } catch (error) {
      const errorMessage = error.response?.data?.error || 'Не удалось отправить заявку';
      Alert.alert('Ошибка', errorMessage);
    }
  };

  const acceptFriend = async (userId) => {
    try {
      await friendAPI.acceptFriend(userId);
      Alert.alert('Успех', 'Заявка принята');
      loadFriends();
      if (searchQuery) {
        searchUsers(searchQuery);
      }
    } catch (error) {
      Alert.alert('Ошибка', 'Не удалось принять заявку');
    }
  };

  const removeFriend = async (userId) => {
    Alert.alert(
      'Удалить из друзей',
      'Вы уверены?',
      [
        { text: 'Отмена', style: 'cancel' },
        {
          text: 'Удалить',
          style: 'destructive',
          onPress: async () => {
            try {
              await friendAPI.removeFriend(userId);
              Alert.alert('Успех', 'Удалено из друзей');
              loadFriends();
            } catch (error) {
              Alert.alert('Ошибка', 'Не удалось удалить из друзей');
            }
          },
        },
      ]
    );
  };

  const renderFriend = ({ item }) => (
    <View style={styles.userItem}>
      {item.avatar ? (
        <Image source={{ uri: item.avatar }} style={styles.avatar} />
      ) : (
        <View style={styles.avatarPlaceholder}>
          <Text style={styles.avatarText}>{item.username[0].toUpperCase()}</Text>
        </View>
      )}
      <View style={styles.userInfo}>
        <Text style={styles.username}>{item.username}</Text>
        <Text style={styles.status}>
          {item.status === 'pending' ? 'Ожидает подтверждения' : 'Друг'}
        </Text>
      </View>
      <View style={styles.actions}>
        {item.status === 'pending' ? (
          <TouchableOpacity
            style={styles.acceptButton}
            onPress={() => acceptFriend(item.id)}
          >
            <Text style={styles.acceptButtonText}>Принять</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={styles.chatButton}
            onPress={() => navigation.navigate('Chat', { user: item })}
          >
            <Text style={styles.chatButtonText}>Чат</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          style={styles.removeButton}
          onPress={() => removeFriend(item.id)}
        >
          <Text style={styles.removeButtonText}>✕</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderSearchResult = ({ item }) => {
    const getButtonContent = () => {
      if (item.friend_status === 'accepted') {
        return { text: 'Друг', style: styles.friendButton, disabled: true };
      }
      if (item.friend_status === 'pending' && item.request_direction === 'sent') {
        return { text: 'Запрос отправлен', style: styles.pendingButton, disabled: true };
      }
      if (item.friend_status === 'pending' && item.request_direction === 'received') {
        return { text: 'Принять', style: styles.acceptButton, disabled: false, action: () => acceptFriend(item.id) };
      }
      return { text: '+ Добавить', style: styles.addButton, disabled: false, action: () => sendFriendRequest(item.id) };
    };

    const buttonContent = getButtonContent();

    return (
      <View style={styles.userItem}>
        {item.avatar ? (
          <Image source={{ uri: item.avatar }} style={styles.avatar} />
        ) : (
          <View style={styles.avatarPlaceholder}>
            <Text style={styles.avatarText}>{item.username[0].toUpperCase()}</Text>
          </View>
        )}
        <View style={styles.userInfo}>
          <Text style={styles.username}>{item.username}</Text>
          <Text style={styles.email}>{item.email}</Text>
        </View>
        <TouchableOpacity
          style={[buttonContent.style, buttonContent.disabled && styles.disabledButton]}
          onPress={buttonContent.action}
          disabled={buttonContent.disabled}
        >
          <Text style={[styles.addButtonText, buttonContent.disabled && styles.disabledButtonText]}>
            {buttonContent.text}
          </Text>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.navigate('UserList')}>
          <Text style={styles.backButton}>← Чаты</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Друзья</Text>
      </View>

      <View style={styles.tabs}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'friends' && styles.activeTab]}
          onPress={() => setActiveTab('friends')}
        >
          <Text style={[styles.tabText, activeTab === 'friends' && styles.activeTabText]}>
            Мои друзья
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'search' && styles.activeTab]}
          onPress={() => setActiveTab('search')}
        >
          <Text style={[styles.tabText, activeTab === 'search' && styles.activeTabText]}>
            Поиск
          </Text>
        </TouchableOpacity>
      </View>

      {activeTab === 'search' && (
        <View style={styles.searchContainer}>
          <TextInput
            style={styles.searchInput}
            value={searchQuery}
            onChangeText={(text) => {
              setSearchQuery(text);
              searchUsers(text);
            }}
            placeholder="Поиск пользователей..."
          />
        </View>
      )}

      <FlatList
        data={activeTab === 'friends' ? friends : searchResults}
        renderItem={activeTab === 'friends' ? renderFriend : renderSearchResult}
        keyExtractor={(item) => item.id.toString()}
        style={styles.list}
        refreshing={loading}
        onRefresh={activeTab === 'friends' ? loadFriends : undefined}
      />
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
  title: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  tabs: {
    flexDirection: 'row',
    backgroundColor: '#fff',
  },
  tab: {
    flex: 1,
    padding: 15,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  activeTab: {
    borderBottomColor: '#007AFF',
  },
  tabText: {
    fontSize: 16,
    color: '#666',
  },
  activeTabText: {
    color: '#007AFF',
    fontWeight: 'bold',
  },
  searchContainer: {
    padding: 15,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  searchInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
    padding: 12,
    fontSize: 16,
  },
  list: {
    flex: 1,
  },
  userItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    marginRight: 15,
  },
  avatarPlaceholder: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  avatarText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  userInfo: {
    flex: 1,
  },
  username: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  status: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  email: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  addButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 15,
  },
  addButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  friendButton: {
    backgroundColor: '#34C759',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 15,
  },
  pendingButton: {
    backgroundColor: '#FF9500',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 15,
  },
  disabledButton: {
    opacity: 0.6,
  },
  disabledButtonText: {
    color: '#fff',
  },
  acceptButton: {
    backgroundColor: '#34C759',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    marginRight: 8,
  },
  acceptButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  chatButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    marginRight: 8,
  },
  chatButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  removeButton: {
    backgroundColor: '#FF3B30',
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  removeButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
});

export default FriendsScreen;