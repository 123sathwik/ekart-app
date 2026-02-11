import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

/**
 * Requests permissions for local notifications.
 * Sets up Android notification channel.
 * @returns {Promise<string>} The permission status ('granted', 'denied', etc.)
 */
export async function requestLocalNotificationPermission() {
    if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('default', {
            name: 'default',
            importance: Notifications.AndroidImportance.MAX,
            vibrationPattern: [0, 250, 250, 250],
            lightColor: '#FF231F7C',
        });
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
    }

    if (finalStatus !== 'granted') {
        console.log('Failed to get notification permissions!');
    }

    return finalStatus;
}

/**
 * Schedules a local notification to be sent immediately.
 * @param title Notification title
 * @param body Notification body
 */
export async function sendLocalNotification(title: string, body: string) {
    await Notifications.scheduleNotificationAsync({
        content: {
            title,
            body,
            sound: true,
        },
        trigger: null, // send immediately
    });
}
