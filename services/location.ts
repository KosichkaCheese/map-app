import * as Location from 'expo-location';
import { useEffect, useState } from 'react';
import { Marker, UserLocation } from '../types';
import NotificationManager from './notifications';

interface UseUserLocationReturn {
    userLocation: UserLocation | null;
    error: string | null;
    requestLocationPermissions: () => Promise<boolean>;
    startLocationUpdates: () => Promise<void>;
    stopWatching: () => void;
    updateMarkers: (newMarkers: Marker[]) => void;
}

export const useUserLocation = (): UseUserLocationReturn => {
    const [userLocation, setUserLocation] = useState<UserLocation | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [markers, setMarkers] = useState<Marker[]>([]);
    const [watchSubscription, setWatchSubscription] = useState<Location.LocationSubscription | null>(null);
    const [notificationManager] = useState(() => new NotificationManager());

    const requestLocationPermissions = async (): Promise<boolean> => {
        try {
            const { status } = await Location.requestForegroundPermissionsAsync();
            return status === 'granted';
        } catch (error) {
            console.error('Error requesting location permissions:', error);
            setError('Error requesting location permissions');
            return false;
        }
    };

    const updateMarkers = (newMarkers: Marker[]) => {
        setMarkers(newMarkers);
    };

    useEffect(() => {
        if (userLocation && markers.length > 0) {
            notificationManager.checkProximity(userLocation, markers);
        }
    }, [userLocation, markers]);

    const startLocationUpdates = async () => {
        try {
            const hasPermission = await requestLocationPermissions();
            if (!hasPermission) {
                return;
            }

            stopWatching();

            const subscription = await Location.watchPositionAsync(
                {
                    accuracy: Location.Accuracy.Balanced,
                    timeInterval: 5000,
                    distanceInterval: 10
                },
                (location) => {
                    setUserLocation({
                        latitude: location.coords.latitude,
                        longitude: location.coords.longitude,
                    });
                    // notificationManager.checkProximity(location.coords, markers);
                }
            );

            setWatchSubscription(subscription);
        } catch (error) {
            console.error('Error starting location updates:', error);
            setError('Error starting location updates');
        }
    };

    const stopWatching = (): void => {
        if (watchSubscription) {
            watchSubscription.remove();
            setWatchSubscription(null);
        }
    };

    useEffect(() => {
        startLocationUpdates();
        return () => {
            stopWatching();
        };
    }, []);

    return {
        userLocation,
        error,
        requestLocationPermissions,
        startLocationUpdates,
        stopWatching,
        updateMarkers,
    };

}
