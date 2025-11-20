import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, Dimensions, ScrollView, ActivityIndicator } from 'react-native';
import { BarChart, LineChart } from 'react-native-chart-kit';
import { useFocusEffect } from '@react-navigation/native';
import { getHabits } from '../utils/storage';

const screenWidth = Dimensions.get("window").width;

export default function StatsScreen() {
  const [loading, setLoading] = useState(true);
  
  // Data cho biểu đồ 7 ngày
  const [weeklyData, setWeeklyData] = useState({
    labels: [],
    datasets: [{ data: [] }]
  });

  // Data cho biểu đồ 6 tháng (MỚI)
  const [monthlyData, setMonthlyData] = useState({
    labels: [],
    datasets: [{ data: [] }]
  });

  const [topHabits, setTopHabits] = useState([]);

  useFocusEffect(
    useCallback(() => {
      calculateStats();
    }, [])
  );

  const calculateStats = async () => {
    setLoading(true);
    const habits = await getHabits();

    // --- 1. TÍNH TOÁN 7 NGÀY GẦN NHẤT (Bar Chart) ---
    const last7Days = [...Array(7)].map((_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      return d.toISOString().split('T')[0];
    });

    const weeklyPoints = last7Days.map(date => {
      return habits.reduce((count, habit) => {
        return count + (habit.completedDates.includes(date) ? 1 : 0);
      }, 0);
    });

    const weeklyLabels = last7Days.map(date => {
      const parts = date.split('-');
      return `${parts[2]}/${parts[1]}`; // DD/MM
    });

    setWeeklyData({
      labels: weeklyLabels,
      datasets: [{ data: weeklyPoints }]
    });

    // --- 2. TÍNH TOÁN 6 THÁNG GẦN NHẤT (Line Chart) ---
    const last6Months = [...Array(6)].map((_, i) => {
      const d = new Date();
      d.setMonth(d.getMonth() - (5 - i)); // Lùi lại 5 tháng từ tháng hiện tại
      return {
        label: `T${d.getMonth() + 1}`, // Tên hiển thị: T10, T11...
        key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}` // Key so sánh: 2023-10
      };
    });

    const monthlyPoints = last6Months.map(month => {
      // Đếm tổng số check-in của TẤT CẢ thói quen trong tháng đó
      let count = 0;
      habits.forEach(habit => {
        habit.completedDates.forEach(date => {
          if (date.startsWith(month.key)) {
            count++;
          }
        });
      });
      return count;
    });

    setMonthlyData({
      labels: last6Months.map(m => m.label),
      datasets: [{ data: monthlyPoints }]
    });

    // --- 3. TOP THÓI QUEN ---
    const sortedHabits = [...habits].sort((a, b) => b.completedDates.length - a.completedDates.length);
    setTopHabits(sortedHabits.slice(0, 5));
    
    setLoading(false);
  };

  if (loading) {
    return <View style={styles.center}><ActivityIndicator size="large" color="#007AFF"/></View>;
  }

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      
      {/* --- BIỂU ĐỒ TUẦN --- */}
      <View style={styles.chartCard}>
        <Text style={styles.header}>📅 7 ngày qua</Text>
        <BarChart
          data={weeklyData}
          width={screenWidth - 40}
          height={220}
          yAxisLabel=""
          chartConfig={chartConfig}
          style={styles.chartStyle}
          showValuesOnTopOfBars={true}
          fromZero={true}
        />
      </View>

      {/* --- BIỂU ĐỒ THÁNG (MỚI) --- */}
      <View style={styles.chartCard}>
        <Text style={styles.header}>📈 Xu hướng 6 tháng</Text>
        <LineChart
          data={monthlyData}
          width={screenWidth - 40}
          height={220}
          yAxisLabel=""
          chartConfig={{
            ...chartConfig,
            color: (opacity = 1) => `rgba(255, 45, 85, ${opacity})`, // Màu đỏ hồng
          }}
          style={styles.chartStyle}
          bezier // Đường cong mềm mại
        />
        <Text style={styles.subNote}>Tổng số lần hoàn thành theo tháng</Text>
      </View>

      {/* --- BẢNG XẾP HẠNG --- */}
      <Text style={styles.sectionTitle}>🏆 Thói quen chăm chỉ nhất</Text>
      {topHabits.length > 0 ? (
        topHabits.map((item, index) => (
          <View key={item.id} style={styles.rankItem}>
            <Text style={styles.rankIndex}>#{index + 1}</Text>
            <View style={{flex: 1}}>
              <Text style={styles.habitTitle}>{item.title}</Text>
              <Text style={styles.habitSub}>Tổng cộng: {item.completedDates.length} lần</Text>
            </View>
            <View style={[styles.badge, {backgroundColor: item.color}]}>
               <Text style={styles.badgeText}>
                 Top {index + 1}
               </Text>
            </View>
          </View>
        ))
      ) : (
        <Text style={{textAlign: 'center', color: 'gray', marginTop: 20}}>Chưa có dữ liệu thống kê</Text>
      )}
      
      <View style={{height: 50}}/>
    </ScrollView>
  );
}

// Cấu hình màu sắc chung cho biểu đồ
const chartConfig = {
  backgroundColor: "#ffffff",
  backgroundGradientFrom: "#ffffff",
  backgroundGradientTo: "#ffffff",
  decimalPlaces: 0,
  color: (opacity = 1) => `rgba(0, 122, 255, ${opacity})`,
  labelColor: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
  style: { borderRadius: 16 },
  propsForDots: { r: "5", strokeWidth: "2", stroke: "#ffa726" }
};

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: '#F2F2F7' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  
  chartCard: { backgroundColor: 'white', borderRadius: 16, padding: 10, marginBottom: 20, elevation: 2, shadowColor: "#000", shadowOpacity: 0.1, shadowRadius: 4 },
  header: { fontSize: 16, fontWeight: 'bold', marginBottom: 10, marginLeft: 5, color: '#333' },
  chartStyle: { borderRadius: 16, paddingRight: 20 }, // paddingRight để số liệu cuối k bị cắt
  subNote: { textAlign: 'center', fontSize: 12, color: 'gray', marginTop: 5 },

  sectionTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 15, color: '#333', marginLeft: 5 },
  rankItem: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'white', padding: 15, borderRadius: 12, marginBottom: 10, elevation: 1 },
  rankIndex: { fontSize: 18, fontWeight: 'bold', color: '#BDBDBD', marginRight: 15, width: 30 },
  habitTitle: { fontSize: 16, fontWeight: '600', color: '#333' },
  habitSub: { fontSize: 13, color: 'gray', marginTop: 2 },
  badge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  badgeText: { color: 'white', fontWeight: 'bold', fontSize: 12 }
});