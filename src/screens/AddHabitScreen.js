import React, { useState, useEffect } from 'react';
import { 
  View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, 
  Switch, Alert, Platform, KeyboardAvoidingView 
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import { getHabits, saveHabits } from '../utils/storage';
import * as Notifications from 'expo-notifications';

// Cấu hình để hiện thông báo khi App đang mở (quan trọng cho test)
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export default function AddHabitScreen({ navigation, route }) {
  const editingHabit = route.params?.habit;

  const [title, setTitle] = useState(editingHabit?.title || '');
  const [description, setDescription] = useState(editingHabit?.description || '');
  const [frequency, setFrequency] = useState(editingHabit?.frequency || 'daily');
  const [customDays, setCustomDays] = useState(editingHabit?.frequencyDays || []); 
  const [selectedIcon, setSelectedIcon] = useState(editingHabit?.icon || 'fitness');
  const [selectedColor, setSelectedColor] = useState(editingHabit?.color || '#007AFF');
  
  const [hasReminder, setHasReminder] = useState(!!editingHabit?.reminderTime);
  
  // Mặc định lấy giờ hiện tại
  const [reminderTime, setReminderTime] = useState(editingHabit?.reminderTime ? new Date(editingHabit.reminderTime) : new Date());
  
  const [customMessage, setCustomMessage] = useState(editingHabit?.reminderMessage || "Đến giờ thực hiện mục tiêu rồi! 💪");
  const [showTimePicker, setShowTimePicker] = useState(false);

  const icons = ['fitness', 'book', 'water', 'code', 'bed', 'bicycle', 'cafe', 'construct', 'game-controller', 'musical-notes', 'heart', 'sunny'];
  const colors = ['#007AFF', '#FF9500', '#FF2D55', '#4CD964', '#5856D6', '#5AC8FA', '#FFCC00', '#8E8E93'];
  const weekDays = [{ key: 'Mon', label: 'T2' }, { key: 'Tue', label: 'T3' }, { key: 'Wed', label: 'T4' }, { key: 'Thu', label: 'T5' }, { key: 'Fri', label: 'T6' }, { key: 'Sat', label: 'T7' }, { key: 'Sun', label: 'CN' }];

  // Xin quyền
  useEffect(() => {
    async function requestPermissions() {
      const { status } = await Notifications.getPermissionsAsync();
      if (status !== 'granted') {
        await Notifications.requestPermissionsAsync();
      }
    }
    requestPermissions();
  }, []);

  const toggleDay = (dayKey) => {
    if (customDays.includes(dayKey)) {
      setCustomDays(customDays.filter(d => d !== dayKey));
    } else {
      setCustomDays([...customDays, dayKey]);
    }
  };

  // --- HÀM QUAN TRỌNG ĐÃ SỬA ---
  const scheduleNotifications = async (habitTitle, habitId) => {
    // 1. Hủy thông báo cũ của habit này
    await Notifications.cancelScheduledNotificationAsync(`reminder-${habitId}`);

    if (hasReminder) {
        // 2. Lấy giờ và phút chính xác từ state
        const triggerDate = new Date(reminderTime);
        const hour = triggerDate.getHours();
        const minute = triggerDate.getMinutes();

        console.log(`Đang đặt lịch nhắc cho ID ${habitId} lúc: ${hour}:${minute}`);

        try {
            // 3. Cấu hình Trigger cho iOS
            // Quan trọng: Chỉ truyền hour và minute, KHÔNG truyền Date object
            const trigger = {
                hour: hour,
                minute: minute,
                repeats: true, // Lặp lại hàng ngày
            };

            await Notifications.scheduleNotificationAsync({
                identifier: `reminder-${habitId}`,
                content: { 
                    title: "🔔 Nhắc nhở thói quen", 
                    body: customMessage,
                    sound: 'default',
                },
                trigger: trigger, // Truyền object {hour, minute, repeats}
            });
            
        } catch (e) {
            console.log("Lỗi đặt lịch:", e);
        }
    }
  };

  const handleSave = async () => {
    if (!title.trim()) return Alert.alert("Thiếu thông tin", "Vui lòng nhập tên thói quen!");
    if (frequency === 'custom' && customDays.length === 0) {
        return Alert.alert("Thiếu thông tin", "Vui lòng chọn ít nhất một ngày thực hiện!");
    }

    const newHabit = {
      id: editingHabit ? editingHabit.id : Date.now().toString(),
      title,
      description,
      frequency,
      frequencyDays: frequency === 'custom' ? customDays : [],
      startDate: new Date().toISOString(),
      icon: selectedIcon,
      color: selectedColor,
      reminderTime: hasReminder ? reminderTime.toISOString() : null,
      reminderMessage: customMessage,
      completedDates: editingHabit ? editingHabit.completedDates : [],
    };

    const habits = await getHabits();
    const updatedHabits = editingHabit 
        ? habits.map(h => h.id === editingHabit.id ? newHabit : h)
        : [...habits, newHabit];

    await saveHabits(updatedHabits);
    
    // Gọi hàm đặt lịch
    await scheduleNotifications(title, newHabit.id);
    
    navigation.goBack();
  };

  const formatTime = (date) => {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <KeyboardAvoidingView 
        style={{ flex: 1 }} 
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 100 : 0}
    >
        <ScrollView 
            style={styles.container} 
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 100 }}
        >
        
        <View style={styles.section}>
            <Text style={styles.headerTitle}>Thông tin thói quen</Text>
            <Text style={styles.label}>Tên thói quen</Text>
            <TextInput style={styles.input} value={title} onChangeText={setTitle} placeholder="VD: Đọc sách 30 phút" placeholderTextColor="#999"/>
            <Text style={styles.label}>Mô tả ngắn</Text>
            <TextInput style={styles.input} value={description} onChangeText={setDescription} placeholder="VD: Đọc chương mới cuốn Đắc Nhân Tâm..." placeholderTextColor="#999"/>
        </View>

        <View style={styles.section}>
            <Text style={styles.headerTitle}>Tần suất thực hiện</Text>
            <View style={styles.freqRow}>
                {['daily', 'weekly', 'custom'].map(type => {
                    const labelMap = { daily: 'Hàng ngày', weekly: 'Hàng tuần', custom: 'Tùy chọn' };
                    const isActive = frequency === type;
                    return (
                        <TouchableOpacity key={type} onPress={() => setFrequency(type)} 
                            style={[styles.freqBtn, isActive && { backgroundColor: selectedColor, borderColor: selectedColor }]}>
                            <Text style={[styles.freqText, isActive && { color: 'white', fontWeight: 'bold' }]}>{labelMap[type]}</Text>
                        </TouchableOpacity>
                    );
                })}
            </View>
            {frequency === 'custom' && (
                <View style={styles.daysContainer}>
                    <Text style={styles.subLabel}>Chọn ngày trong tuần:</Text>
                    <View style={styles.daysRow}>
                        {weekDays.map((day) => {
                            const isSelected = customDays.includes(day.key);
                            return (
                                <TouchableOpacity key={day.key} onPress={() => toggleDay(day.key)}
                                    style={[styles.dayBtn, isSelected && { backgroundColor: selectedColor, borderColor: selectedColor }]}>
                                    <Text style={[styles.dayText, isSelected && { color: 'white' }]}>{day.label}</Text>
                                </TouchableOpacity>
                            );
                        })}
                    </View>
                </View>
            )}
        </View>

        <View style={styles.section}>
            <Text style={styles.headerTitle}>Giao diện</Text>
            <Text style={styles.label}>Biểu tượng</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.scrollRow}>
                {icons.map(icon => (
                <TouchableOpacity key={icon} onPress={() => setSelectedIcon(icon)} 
                    style={[styles.iconOption, selectedIcon === icon && { borderColor: selectedColor, backgroundColor: '#F0F8FF' }]}>
                    <Ionicons name={icon} size={28} color={selectedIcon === icon ? selectedColor : '#555'} />
                </TouchableOpacity>
                ))}
            </ScrollView>
            <Text style={styles.label}>Màu chủ đạo</Text>
            <View style={styles.row}>
                {colors.map(color => (
                <TouchableOpacity key={color} onPress={() => setSelectedColor(color)} 
                    style={[styles.colorOption, { backgroundColor: color }, selectedColor === color && styles.selectedColorBorder]} />
                ))}
            </View>
        </View>

        <View style={styles.reminderCard}>
            <View style={styles.switchRow}>
                <View style={{flexDirection: 'row', alignItems: 'center'}}>
                    <View style={[styles.iconBox, {backgroundColor: selectedColor}]}>
                        <Ionicons name="alarm" size={20} color="white" />
                    </View>
                    <Text style={styles.cardTitle}>Nhắc nhở hàng ngày</Text>
                </View>
                <Switch value={hasReminder} onValueChange={setHasReminder} trackColor={{ false: "#767577", true: selectedColor }} thumbColor={hasReminder ? "#fff" : "#f4f3f4"}/>
            </View>

            {hasReminder && (
                <View style={styles.reminderBody}>
                    <Text style={styles.subLabel}>Thời gian nhắc:</Text>
                    <TouchableOpacity style={styles.timeDisplayBtn} onPress={() => setShowTimePicker(true)}>
                        <Text style={[styles.bigTimeText, { color: selectedColor }]}>{formatTime(reminderTime)}</Text>
                        <Ionicons name="create-outline" size={20} color={selectedColor} style={{marginLeft: 8}}/>
                    </TouchableOpacity>
                    {(showTimePicker || Platform.OS === 'ios') && (
                        <View style={styles.pickerContainer}>
                            <DateTimePicker 
                                value={reminderTime} 
                                mode="time" 
                                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                                onChange={(event, date) => {
                                    if (Platform.OS === 'android') setShowTimePicker(false);
                                    if (date) setReminderTime(date);
                                }} 
                                style={{height: 120}}
                            />
                        </View>
                    )}
                    <Text style={styles.subLabel}>Lời nhắn:</Text>
                    <View style={styles.inputWithIcon}>
                        <Ionicons name="chatbubble-ellipses-outline" size={20} color="#888" style={{marginRight: 10}} />
                        <TextInput style={{flex: 1, fontSize: 16, color: '#000', height: 40}} value={customMessage} onChangeText={setCustomMessage} placeholder="Nhập lời nhắn..." placeholderTextColor="#999"/>
                    </View>
                </View>
            )}
        </View>

        <TouchableOpacity style={[styles.btnSave, { backgroundColor: selectedColor }]} onPress={handleSave}>
            <Text style={styles.btnText}>{editingHabit ? "LƯU THAY ĐỔI" : "TẠO THÓI QUEN"}</Text>
        </TouchableOpacity>
        </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F2F2F7', padding: 16 },
  section: { backgroundColor: 'white', borderRadius: 12, padding: 16, marginBottom: 16 },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: '#333', marginBottom: 12 },
  label: { fontSize: 14, fontWeight: '600', color: '#666', marginBottom: 8, marginTop: 8 },
  subLabel: { fontSize: 13, color: '#888', marginBottom: 5, marginTop: 10 },
  input: { borderWidth: 1, borderColor: '#E5E5EA', borderRadius: 8, padding: 12, fontSize: 16, backgroundColor: '#FAFAFA', color: '#000' },
  freqRow: { flexDirection: 'row', justifyContent: 'space-between' },
  freqBtn: { flex: 1, paddingVertical: 10, borderWidth: 1, borderColor: '#E5E5EA', borderRadius: 8, marginHorizontal: 4, alignItems: 'center', backgroundColor: '#FAFAFA' },
  freqText: { color: '#666', fontSize: 14 },
  daysContainer: { marginTop: 12, padding: 12, backgroundColor: '#F9F9F9', borderRadius: 8 },
  daysRow: { flexDirection: 'row', justifyContent: 'space-between' },
  dayBtn: { width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderColor: '#E0E0E0', justifyContent: 'center', alignItems: 'center', backgroundColor: 'white' },
  dayText: { fontSize: 12, fontWeight: '600', color: '#555' },
  scrollRow: { flexDirection: 'row', marginBottom: 5 },
  iconOption: { padding: 10, borderWidth: 1, borderColor: '#E5E5EA', borderRadius: 12, marginRight: 12, backgroundColor: '#FAFAFA' },
  row: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 5 },
  colorOption: { width: 32, height: 32, borderRadius: 16, marginRight: 12, marginBottom: 8 },
  selectedColorBorder: { borderWidth: 3, borderColor: '#333', transform: [{scale: 1.1}] },
  reminderCard: { backgroundColor: 'white', borderRadius: 12, padding: 16, marginBottom: 20, shadowColor: "#000", shadowOffset: {width: 0, height: 2}, shadowOpacity: 0.05, shadowRadius: 3.84, elevation: 2 },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  iconBox: { width: 32, height: 32, borderRadius: 8, justifyContent: 'center', alignItems: 'center', marginRight: 10 },
  cardTitle: { fontSize: 16, fontWeight: 'bold', color: '#333' },
  reminderBody: { marginTop: 15, paddingTop: 15, borderTopWidth: 1, borderTopColor: '#F0F0F0' },
  timeDisplayBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#F5F5F5', paddingVertical: 15, borderRadius: 10, marginVertical: 5 },
  bigTimeText: { fontSize: 32, fontWeight: 'bold', letterSpacing: 1 },
  pickerContainer: { alignItems: 'center', marginVertical: 5 },
  inputWithIcon: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#E5E5EA', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 5, backgroundColor: '#FAFAFA' },
  btnSave: { paddingVertical: 16, borderRadius: 12, alignItems: 'center', shadowColor: "#000", shadowOffset: {width: 0, height: 4}, shadowOpacity: 0.2, shadowRadius: 4, elevation: 5 },
  btnText: { color: 'white', fontWeight: '800', fontSize: 16, letterSpacing: 0.5 }
});