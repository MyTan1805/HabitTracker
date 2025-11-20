import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { Calendar } from 'react-native-calendars';
import { calculateStats } from '../utils/helpers';

export default function HabitDetailScreen({ route }) {
  const { habit } = route.params;
  const { currentStreak, bestStreak, totalDays } = calculateStats(habit);

  // FR-5: Cấu hình lịch (Chấm tròn màu)
  const markedDates = {};
  habit.completedDates.forEach(date => {
      markedDates[date] = { 
          selected: true, 
          selectedColor: habit.color, 
          marked: true 
      };
  });

  // FR-5: Ngày bỏ lỡ (Ví dụ logic đơn giản: nếu hôm qua không làm thì đánh dấu xám)
  // Để đơn giản, ta chỉ highlight ngày Đã làm. React-native-calendars mặc định ngày khác là bình thường.

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
          <Text style={[styles.title, { color: habit.color }]}>{habit.title}</Text>
          <Text style={styles.desc}>{habit.description}</Text>
      </View>

      {/* FR-6: Thống kê Streak */}
      <View style={styles.statsContainer}>
          <View style={styles.statBox}>
              <Text style={styles.statNum}>{currentStreak}</Text>
              <Text style={styles.statLabel}>Streak Hiện Tại</Text>
          </View>
          <View style={styles.statBox}>
              <Text style={styles.statNum}>{bestStreak}</Text>
              <Text style={styles.statLabel}>Streak Tốt Nhất</Text>
          </View>
          <View style={styles.statBox}>
              <Text style={styles.statNum}>{totalDays}</Text>
              <Text style={styles.statLabel}>Tổng Ngày</Text>
          </View>
      </View>

      {/* FR-5: Lịch hiển thị tiến độ tháng */}
      <Text style={styles.sectionTitle}>Lịch sử Hoàn thành</Text>
      <Calendar
        markedDates={markedDates}
        theme={{
            todayTextColor: habit.color,
            arrowColor: habit.color,
            selectedDayBackgroundColor: habit.color
        }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  header: { padding: 20, backgroundColor: 'white', borderBottomWidth: 1, borderColor: '#eee' },
  title: { fontSize: 24, fontWeight: 'bold' },
  desc: { fontSize: 16, color: 'gray', marginTop: 5 },
  statsContainer: { flexDirection: 'row', justifyContent: 'space-around', padding: 20, backgroundColor: 'white', marginTop: 10 },
  statBox: { alignItems: 'center' },
  statNum: { fontSize: 22, fontWeight: 'bold', color: '#333' },
  statLabel: { fontSize: 12, color: 'gray' },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', padding: 20, paddingBottom: 10 },
});