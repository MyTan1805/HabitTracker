import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import HomeScreen from './src/screens/HomeScreen';
import AddHabitScreen from './src/screens/AddHabitScreen';
import HabitDetailScreen from './src/screens/HabitDetailScreen';
import StatsScreen from './src/screens/StatsScreen';

const Stack = createStackNavigator();

export default function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName="Home">
        <Stack.Screen name="Home" component={HomeScreen} options={{ title: 'Habit Tracker' }} />
        <Stack.Screen name="AddHabit" component={AddHabitScreen} options={{ title: 'Quản lý Thói Quen' }} />
        <Stack.Screen name="HabitDetail" component={HabitDetailScreen} options={{ title: 'Chi tiết & Lịch' }} />
        <Stack.Screen name="Stats" component={StatsScreen} options={{ title: 'Tổng quan Thống kê' }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}