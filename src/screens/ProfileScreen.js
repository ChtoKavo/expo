import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Image,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import { profileAPI } from '../services/api';

const ProfileScreen = ({ navigation }) => {
  const [profile, setProfile] = useState({
    username: '',
    email: '',
    bio: '',
    status: '',
    avatar: '',
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      const response = await profileAPI.getProfile();
      setProfile(response.data);
    } catch (error) {
      console.error('Ошибка загрузки профиля:', error);
      Alert.alert('Ошибка', 'Не удалось загрузить профиль');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!profile.username.trim()) {
      Alert.alert('Ошибка', 'Введите имя пользователя');
      return;
    }
    if (profile.username.length < 3) {
      Alert.alert('Ошибка', 'Имя должно быть минимум 3 символа');
      return;
    }

    try {
      await profileAPI.updateProfile(profile);
      await AsyncStorage.setItem('user', JSON.stringify(profile));
      Alert.alert('Успех', 'Профиль обновлен');
    } catch (error) {
      const errorMessage = error.response?.data?.error || 'Не удалось обновить профиль';
      Alert.alert('Ошибка', errorMessage);
    }
  };

  const getAvatarSource = () => {
    if (profile.avatar) {
      return { uri: profile.avatar };
    }
    return null;
  };

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Ошибка', 'Нужно разрешение для доступа к галерее');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.3,
      base64: true,
    });

    if (!result.canceled) {
      const base64Image = `data:image/jpeg;base64,${result.assets[0].base64}`;
      setProfile({...profile, avatar: base64Image});
    }
  };

  const renderAvatar = () => {
    const avatarSource = getAvatarSource();
    if (avatarSource) {
      return <Image source={avatarSource} style={styles.avatar} />;
    }
    return (
      <View style={styles.avatarPlaceholder}>
        <Text style={styles.avatarText}>
          {profile.username ? profile.username[0].toUpperCase() : '?'}
        </Text>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <Text>Загрузка...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backButton}>← Назад</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Профиль</Text>
        <TouchableOpacity onPress={handleSave}>
          <Text style={styles.saveButton}>Сохранить</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.avatarContainer}>
        {renderAvatar()}
        <TouchableOpacity style={styles.changeAvatarButton} onPress={pickImage}>
          <Text style={styles.changeAvatarText}>Изменить фото</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.form}>
        <Text style={styles.label}>URL аватара (опционально)</Text>
        <TextInput
          style={styles.input}
          value={profile.avatar && !profile.avatar.startsWith('data:') ? profile.avatar : ''}
          onChangeText={(text) => setProfile({...profile, avatar: text})}
          placeholder="https://example.com/avatar.jpg"
        />

        <Text style={styles.label}>Имя пользователя</Text>
        <TextInput
          style={styles.input}
          value={profile.username}
          onChangeText={(text) => setProfile({...profile, username: text})}
          placeholder="Введите имя"
        />

        <Text style={styles.label}>Email</Text>
        <TextInput
          style={[styles.input, styles.disabledInput]}
          value={profile.email}
          editable={false}
        />

        <Text style={styles.label}>О себе</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          value={profile.bio || ''}
          onChangeText={(text) => setProfile({...profile, bio: text})}
          placeholder="Расскажите о себе..."
          multiline
          numberOfLines={3}
        />

        <Text style={styles.label}>Статус</Text>
        <TextInput
          style={styles.input}
          value={profile.status || ''}
          onChangeText={(text) => setProfile({...profile, status: text})}
          placeholder="Ваш статус"
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 15,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  backButton: {
    color: '#007AFF',
    fontSize: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  saveButton: {
    color: '#007AFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  avatarContainer: {
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#fff',
    marginBottom: 10,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 3,
    borderColor: '#007AFF',
  },
  avatarPlaceholder: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: '#fff',
    fontSize: 36,
    fontWeight: 'bold',
  },
  changeAvatarButton: {
    marginTop: 10,
    backgroundColor: '#007AFF',
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 20,
  },
  changeAvatarText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  form: {
    backgroundColor: '#fff',
    padding: 15,
  },
  label: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 5,
    color: '#333',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    padding: 12,
    marginBottom: 15,
    borderRadius: 8,
    fontSize: 16,
  },
  disabledInput: {
    backgroundColor: '#f9f9f9',
    color: '#666',
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
});

export default ProfileScreen;