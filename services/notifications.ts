import * as Notifications from 'expo-notifications';
import { Marker, UserLocation } from '../types';

interface ActiveNotification {
    markerId: number;
    notificationId: string;
    timestamp: number;
}

Notifications.setNotificationHandler({
    handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
        shouldShowBanner: false,
        shouldShowList: false
    }),
});

class NotificationManager {
    private activeNotifications: Map<number, ActiveNotification>;

    private async setupNotifications(): Promise<void> {
        const { status } = await Notifications.requestPermissionsAsync();
        if (status !== 'granted') {
            console.warn('Разрешение на уведомления не предоставлено');
        }
    }

    constructor() {
        this.activeNotifications = new Map();
        this.setupNotifications();
    }

    private calculateDistance(
        lat1: number, lon1: number,
        lat2: number, lon2: number
    ): number {
        const R = 6371000;
        const dLat = (lat2 - lat1) * Math.PI / 180;
        const dLon = (lon2 - lon1) * Math.PI / 180;
        const a =
            Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLon / 2) * Math.sin(dLon / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return R * c;
    }

    async checkProximity(
        userLocation: UserLocation,
        markers: Marker[]
    ): Promise<void> {
        markers.forEach(marker => {
            const distance = this.calculateDistance(
                userLocation.latitude,
                userLocation.longitude,
                marker.latitude,
                marker.longitude
            );

            if (distance <= 300) {
                this.showNotification(marker);
                console.log("Маркер " + marker.id + " находится рядом");
            } else {
                if (marker.id !== undefined)
                    this.removeNotification(marker.id);
            }
        });
    };

    async showNotification(marker: Marker): Promise<void> {
        if (marker.id === undefined || this.activeNotifications.has(marker.id)) {
            return;
        }

        try {
            const notificationId = await Notifications.scheduleNotificationAsync({
                content: {
                    title: "Вы рядом с меткой!",
                    body: `Вы находитесь рядом с точкой #` + marker.id,
                },
                trigger: null
            });

            this.activeNotifications.set(marker.id, {
                markerId: marker.id,
                notificationId,
                timestamp: Date.now()
            });
        } catch (error) {
            console.error('Ошибка при отправке уведомления:', error);
        }
    }

    async removeNotification(markerId: number): Promise<void> {
        try {
            const notification = this.activeNotifications.get(markerId);
            if (notification) {
                await Notifications.cancelScheduledNotificationAsync(notification.notificationId);
                await Notifications.dismissNotificationAsync(notification.notificationId);
                this.activeNotifications.delete(markerId);
            }
        } catch (error) {
            console.error('Ошибка при удалении уведомления:', error);
        }
    }
}

export default NotificationManager;