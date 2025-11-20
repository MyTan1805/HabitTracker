import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'HABIT_DATA';

export const getHabits = async () => {
  try {
    const jsonValue = await AsyncStorage.getItem(KEY);
    return jsonValue != null ? JSON.parse(jsonValue) : [];
  } catch (e) {
    return [];
  }
};

export const saveHabits = async (habits) => {
  try {
    const jsonValue = JSON.stringify(habits);
    await AsyncStorage.setItem(KEY, jsonValue);
  } catch (e) {
    console.error(e);
  }
};