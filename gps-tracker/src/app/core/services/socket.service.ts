import { Injectable } from '@angular/core';
import { io, Socket } from 'socket.io-client';
import { Observable, Subject } from 'rxjs';
import { AuthService } from './auth.service';

@Injectable({
  providedIn: 'root'
})
export class SocketService {
  private socket: Socket | null = null;
  private locationNewSubject = new Subject<any>();

  locationNew$ = this.locationNewSubject.asObservable();

  constructor(private authService: AuthService) {}

  connect(): void {
    const token = this.authService.getToken();
    if (!token) return;

    this.socket = io('http://localhost:5000', {
      auth: { token }
    });

    this.socket.on('location:new', (data) => {
      this.locationNewSubject.next(data);
    });

    this.socket.on('connect_error', (err) => {
      console.error('Socket connection error:', err.message);
    });
  }

  joinSession(token: string): void {
    if (this.socket) {
      this.socket.emit('join:session', token);
    } else {
      // For recipients who don't have an auth token, we connect using the link token
      this.socket = io('http://localhost:5000', {
        auth: { linkToken: token } 
      });
      // Handlers for the new socket
      this.socket.on('connect_error', (err) => {
        console.error('Socket (Recipient) connection error:', err.message);
      });
      console.log('Recipient connecting to socket with linkToken:', token);
    }
  }

  updateLocation(data: { 
    token: string, 
    lat: number, 
    lng: number, 
    accuracy: number,
    altitude?: number,
    speed?: number
  }): void {
    if (this.socket) {
      this.socket.emit('location:update', data);
    }
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }
}
