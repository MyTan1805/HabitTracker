import React, { useLayoutEffect, useState, useCallback } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { getHabits, saveHabits } from '../utils/storage';
import { calculateStats } from '../utils/helpers';
import * as Notifications from 'expo-notifications';

export default function HomeScreen({ navigation }) {
  const [habits, setHabits] = useState([]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  const loadData = async () => {
    const data = await getHabits();
    setHabits(data);
  };

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity onPress={() => navigation.navigate('Stats')} style={{ marginRight: 15 }}>
          <Ionicons name="stats-chart" size={24} color="black" />
        </TouchableOpacity>
      ),
    });
  }, [navigation]);

  const toggleComplete = async (id) => {
    const today = new Date().toISOString().split('T')[0];
    const habit = habits.find(h => h.id === id);
    
    if (!habit) return;

    const isCompleted = habit.completedDates.includes(today);
    let newDates;

    if (isCompleted) {
      // TRƯỜNG HỢP 1: BỎ check (Chưa làm xong)
      // -> Phải đặt lại thông báo nhắc nhở cho tối nay (nếu có cài nhắc nhở)
      newDates = habit.completedDates.filter(d => d !== today);
      
      if (habit.reminderTime) {
        // Lấy giờ phút từ reminderTime đã lưu
        const triggerDate = new Date(habit.reminderTime);
        const now = new Date();
        
        // Chỉ đặt lại nếu giờ nhắc nhở chưa trôi qua trong ngày hôm nay
        // (Ví dụ: Giờ là 19h, nhắc lúc 20h -> Đặt lại. Nếu nhắc lúc 7h sáng thì thôi khỏi đặt vì qua rồi)
        if (triggerDate.getHours() > now.getHours() || 
           (triggerDate.getHours() === now.getHours() && triggerDate.getMinutes() > now.getMinutes())) {
             
             await Notifications.scheduleNotificationAsync({
                identifier: `reminder-${habit.id}`, // Đặt ID cố định để quản lý
                content: { title: "Đừng quên nhé!", body: `Bạn chưa hoàn thành: ${habit.title}` },
                trigger: { hour: triggerDate.getHours(), minute: triggerDate.getMinutes(), repeats: true },
             });
        }
      }

    } else {
      // TRƯỜNG HỢP 2: ĐÃ check (Làm xong rồi)
      // -> Hủy thông báo nhắc nhở để tối không bị làm phiền
      newDates = [...habit.completedDates, today];
      
      // Hủy thông báo theo ID (chúng ta quy ước ID là `reminder-ID_THOI_QUEN`)
      await Notifications.cancelScheduledNotificationAsync(`reminder-${habit.id}`);
    }

    // Lưu dữ liệu
    const updatedHabits = habits.map(h => {
      if (h.id === id) return { ...h, completedDates: newDates };
      return h;
    });
    
    setHabits(updatedHabits);
    await saveHabits(updatedHabits);
  };

  const handleDelete = (id) => {
      Alert.alert("Xóa", "Bạn muốn xóa thói quen này?", [
          { text: "Hủy" },
          { text: "Xóa", style: 'destructive', onPress: async () => {
              const newHabits = habits.filter(h => h.id !== id);
              setHabits(newHabits);
              await saveHabits(newHabits);
          }}
      ]);
  };

  const renderItem = ({ item }) => {
    const today = new Date().toISOString().split('T')[0];
    const isDone = item.completedDates.includes(today);
    const { currentStreak } = calculateStats(item);

    return (
      <TouchableOpacity 
        style={[styles.card, { borderLeftColor: item.color }]}
        onPress={() => navigation.navigate('HabitDetail', { habit: item })} // Vào xem lịch chi tiết
      >
        <View style={styles.row}>
            <View style={styles.iconContainer}>
                <Ionicons name={item.icon} size={24} color={item.color} />
            </View>
            <View style={{ flex: 1 }}>
                <Text style={styles.title}>{item.title}</Text>
                <Text style={styles.subtitle}>🔥 Streak: {currentStreak} ngày</Text>
            </View>
            
            {/* Nút Check hoàn thành */}
            <TouchableOpacity onPress={() => toggleComplete(item.id)}>
                <Ionicons name={isDone ? "checkmark-circle" : "ellipse-outline"} size={32} color={isDone ? "green" : "gray"} />
            </TouchableOpacity>
        </View>

        {/* Nút Edit/Delete nhanh */}
        <View style={styles.actions}>
             <TouchableOpacity onPress={() => navigation.navigate('AddHabit', { habit: item })} style={{marginRight: 15}}>
                 <Text style={{color: 'blue', fontSize: 12}}>Sửa</Text>
             </TouchableOpacity>
             <TouchableOpacity onPress={() => handleDelete(item.id)}>
                 <Text style={{color: 'red', fontSize: 12}}>Xóa</Text>
             </TouchableOpacity>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <FlatList 
        data={habits}
        renderItem={renderItem}
        keyExtractor={item => item.id}
        ListEmptyComponent={<Text style={styles.empty}>Chưa có thói quen nào. Bấm + để thêm!</Text>}
      />
      <TouchableOpacity style={styles.fab} onPress={() => navigation.navigate('AddHabit')}>
        <Ionicons name="add" size={30} color="white" />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5', padding: 10 },
  card: { backgroundColor: 'white', padding: 15, marginBottom: 10, borderRadius: 10, borderLeftWidth: 5, elevation: 2 },
  row: { flexDirection: 'row', alignItems: 'center' },
  iconContainer: { marginRight: 15 },
  title: { fontSize: 18, fontWeight: 'bold' },
  subtitle: { color: 'gray', fontSize: 12 },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 10 },
  empty: { textAlign: 'center', marginTop: 50, color: 'gray' },
  fab: { position: 'absolute', bottom: 20, right: 20, backgroundColor: '#007AFF', width: 60, height: 60, borderRadius: 30, justifyContent: 'center', alignItems: 'center', elevation: 5 }
});