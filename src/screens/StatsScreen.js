import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, Dimensions, FlatList, ScrollView } from 'react-native';
import { BarChart } from 'react-native-chart-kit';
import { useFocusEffect } from '@react-navigation/native';
import { getHabits } from '../utils/storage';

const screenWidth = Dimensions.get("window").width;

export default function StatsScreen() {
  const [chartData, setChartData] = useState({
    labels: [],
    datasets: [{ data: [] }]
  });
  const [topHabits, setTopHabits] = useState([]);

  useFocusEffect(
    useCallback(() => {
      calculateGlobalStats();
    }, [])
  );

  const calculateGlobalStats = async () => {
    const habits = await getHabits();

    // 1. Xử lý dữ liệu cho Biểu đồ (7 ngày gần nhất)
    const last7Days = [...Array(7)].map((_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i)); // Lấy từ 6 ngày trước đến hôm nay
      return d.toISOString().split('T')[0];
    });

    const dataPoints = last7Days.map(date => {
      // Đếm tổng số thói quen hoàn thành trong ngày đó
      return habits.reduce((count, habit) => {
        return count + (habit.completedDates.includes(date) ? 1 : 0);
      }, 0);
    });

    // Format lại nhãn ngày (VD: 25/10) cho gọn
    const formattedLabels = last7Days.map(date => {
      const parts = date.split('-');
      return `${parts[2]}/${parts[1]}`;
    });

    setChartData({
      labels: formattedLabels,
      datasets: [{ data: dataPoints }]
    });

    // 2. Tìm thói quen chăm chỉ nhất (Sort theo số ngày hoàn thành)
    const sortedHabits = [...habits].sort((a, b) => b.completedDates.length - a.completedDates.length);
    setTopHabits(sortedHabits.slice(0, 5)); // Lấy top 5
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.header}>📊 Hiệu suất 7 ngày qua</Text>
      
      {/* FR-10: Biểu đồ cột */}
      <BarChart
        data={chartData}
        width={screenWidth - 40}
        height={220}
        yAxisLabel=""
        chartConfig={{
          backgroundColor: "#ffffff",
          backgroundGradientFrom: "#ffffff",
          backgroundGradientTo: "#ffffff",
          decimalPlaces: 0,
          color: (opacity = 1) => `rgba(0, 122, 255, ${opacity})`,
          labelColor: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
          barPercentage: 0.7,
        }}
        style={styles.chart}
        showValuesOnTopOfBars={true}
      />

      {/* FR-9: Báo cáo thói quen tốt nhất */}
      <Text style={styles.header}>🏆 Thói quen chăm chỉ nhất</Text>
      {topHabits.map((item, index) => (
        <View key={item.id} style={styles.rankItem}>
          <Text style={styles.rankIndex}>#{index + 1}</Text>
          <View style={{flex: 1}}>
            <Text style={styles.habitTitle}>{item.title}</Text>
            <Text style={styles.habitSub}>Tổng: {item.completedDates.length} ngày</Text>
          </View>
          <View style={[styles.badge, {backgroundColor: item.color}]}>
             <Text style={{color: 'white', fontWeight: 'bold'}}>{((item.completedDates.length / 30) * 100).toFixed(0)}%</Text>
          </View>
        </View>
      ))}
      
      <View style={{height: 50}}/>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#f5f5f5' },
  header: { fontSize: 18, fontWeight: 'bold', marginBottom: 15, marginTop: 10, color: '#333' },
  chart: { borderRadius: 16, elevation: 4, backgroundColor: 'white', paddingVertical: 10 },
  rankItem: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'white', padding: 15, borderRadius: 10, marginBottom: 10, elevation: 2 },
  rankIndex: { fontSize: 18, fontWeight: 'bold', color: '#888', marginRight: 15, width: 30 },
  habitTitle: { fontSize: 16, fontWeight: '600' },
  habitSub: { fontSize: 12, color: 'gray' },
  badge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 15 }
});