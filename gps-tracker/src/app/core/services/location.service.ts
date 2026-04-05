import { Injectable } from '@angular/core';
import { Observable, Subject } from 'rxjs';

export interface GeoPoint {
  lat: number;
  lng: number;
  accuracy: number;
  timestamp: Date;
}

@Injectable({
  providedIn: 'root'
})
export class LocationService {
  private watchId: number | null = null;
  private locationSubject = new Subject<GeoPoint>();

  constructor() {}

  watchLocation(): Observable<GeoPoint> {
    if (!navigator.geolocation) {
      this.locationSubject.error('Geolocation not supported');
      return this.locationSubject.asObservable();
    }

    this.watchId = navigator.geolocation.watchPosition(
      (pos) => {
        this.locationSubject.next({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
          timestamp: new Date(pos.timestamp)
        });
      },
      (err) => {
        this.locationSubject.error(err.message);
      },
      {
        enableHighAccuracy: true,
        timeout: 5000,
        maximumAge: 0
      }
    );

    return this.locationSubject.asObservable();
  }

  stopWatching(): void {
    if (this.watchId !== null) {
      navigator.geolocation.clearWatch(this.watchId);
      this.watchId = null;
    }
  }

  // Helper to simulate movement for testing
  simulateMovement(start: GeoPoint): Observable<GeoPoint> {
    const simSubject = new Subject<GeoPoint>();
    let current = { ...start };
    
    setInterval(() => {
      current.lat += (Math.random() - 0.5) * 0.001;
      current.lng += (Math.random() - 0.5) * 0.001;
      current.timestamp = new Date();
      simSubject.next({ ...current });
    }, 3000);

    return simSubject.asObservable();
  }
}
