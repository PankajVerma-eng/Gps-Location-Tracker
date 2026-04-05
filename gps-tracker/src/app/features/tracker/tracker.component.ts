import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { RippleModule } from 'primeng/ripple';
import { ShareLinkService } from '../../core/services/share-link.service';
import { LocationService, GeoPoint } from '../../core/services/location.service';
import { SocketService } from '../../core/services/socket.service';

type TrackerState = 'loading' | 'permission' | 'sharing' | 'denied' | 'expired';

@Component({
  selector: 'app-tracker',
  standalone: true,
  imports: [CommonModule, ButtonModule, RippleModule],
  templateUrl: './tracker.component.html',
  styleUrl: './tracker.component.scss'
})
export class TrackerComponent implements OnInit, OnDestroy {
  state: TrackerState = 'loading';
  token = '';
  linkLabel = '';
  sharingDuration = 0;
  currentLocation: GeoPoint | null = null;
  private sharingInterval: any;
  private locationSub: any;

  constructor(
    private route: ActivatedRoute,
    private shareLinkService: ShareLinkService,
    private locationService: LocationService,
    private socketService: SocketService
  ) {}

  ngOnInit(): void {
    this.token = this.route.snapshot.paramMap.get('token') || '';
    this.validateToken();
  }

  ngOnDestroy(): void {
    this.stopSharing();
    this.socketService.disconnect();
  }

  private validateToken(): void {
    this.state = 'loading';
    this.shareLinkService.validateToken(this.token).subscribe({
      next: (result) => {
        if (result.valid) {
          this.linkLabel = result.label;
          this.state = 'permission';
        } else {
          this.state = 'expired';
        }
      },
      error: () => {
        this.state = 'expired';
      }
    });
  }

  shareLocation(): void {
    this.state = 'sharing';
    this.sharingDuration = 0;
    
    // Connect socket and join session
    this.socketService.joinSession(this.token);
    
    // Start duration counter
    this.sharingInterval = setInterval(() => {
      this.sharingDuration++;
    }, 1000);

    // Start real location watching
    this.locationSub = this.locationService.watchLocation().subscribe({
      next: (point) => {
        this.currentLocation = point;
        console.log('Location update:', point);
        
        // Stream to socket
        this.socketService.updateLocation({
          token: this.token,
          lat: point.lat,
          lng: point.lng,
          accuracy: point.accuracy
        });
      },
      error: (err) => {
        console.error('Geolocation error:', err);
        this.state = 'denied';
      }
    });
  }

  denyLocation(): void {
    this.state = 'denied';
  }

  stopSharing(): void {
    this.state = 'permission';
    if (this.sharingInterval) clearInterval(this.sharingInterval);
    if (this.locationSub) {
      this.locationSub.unsubscribe();
      this.locationSub = null;
    }
    this.locationService.stopWatching();
    this.sharingDuration = 0;
    this.currentLocation = null;
  }

  formatDuration(seconds: number): string {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  }
}
