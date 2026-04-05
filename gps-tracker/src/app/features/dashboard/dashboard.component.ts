import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import * as L from 'leaflet';
import { Router, RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { BadgeModule } from 'primeng/badge';
import { AvatarModule } from 'primeng/avatar';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { DropdownModule } from 'primeng/dropdown';
import { InputSwitchModule } from 'primeng/inputswitch';
import { InputNumberModule } from 'primeng/inputnumber';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';
import { RippleModule } from 'primeng/ripple';
import { ChartModule } from 'primeng/chart';
import { CardModule } from 'primeng/card';
import { FormsModule } from '@angular/forms';
import { MessageService } from 'primeng/api';
import { ToastModule } from 'primeng/toast';
import { AuthService } from '../../core/services/auth.service';
import { ShareLinkService, ShareLink, Recipient } from '../../core/services/share-link.service';
import { SocketService } from '../../core/services/socket.service';
import { MapService } from '../../core/services/map.service';

interface MockRecipient {
  id: string;
  name: string;
  lat: number;
  lng: number;
  accuracy: number;
  lastUpdate: Date;
  sessionStart: Date;
  isActive: boolean;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule, RouterLink, FormsModule,
    ButtonModule, BadgeModule, AvatarModule, DialogModule,
    InputTextModule, DropdownModule, InputSwitchModule,
    InputNumberModule, TagModule, TooltipModule, RippleModule,
    ChartModule, CardModule, ToastModule
  ],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss'
})
export class DashboardComponent implements OnInit, OnDestroy {
  Math = Math;
  private map: L.Map | null = null;
  private markers: Map<string, L.Marker> = new Map();
  private paths: Map<string, L.Polyline> = new Map();
  links: ShareLink[] = [];
  recipients: Recipient[] = [];
  selectedRecipient: Recipient | null = null;
  showNewLinkDialog = false;
  showSidebar = true;
  isGenerating = false;
  showSuccess = false;
  generatedLink = '';
  windowOrigin = window.location.origin;

  // Chart Data
  chartData: any;
  chartOptions: any;
  private chartLabels: string[] = [];
  private chartValues: number[] = [];

  // New link form
  newLinkLabel = '';
  newLinkExpiry = { label: '24 Hours', value: 24 };
  newLinkOneTime = false;
  newLinkMaxUses: number | null = null;

  expiryOptions = [
    { label: '1 Hour', value: 1 },
    { label: '6 Hours', value: 6 },
    { label: '24 Hours', value: 24 },
    { label: '3 Days', value: 72 },
    { label: '7 Days', value: 168 }
  ];

  // Mock recipients removed as they now come from service

  constructor(
    public authService: AuthService,
    private shareLinkService: ShareLinkService,
    private socketService: SocketService,
    private messageService: MessageService,
    private mapService: MapService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.initChart();
    this.socketService.connect();
    
    // Listen for real-time updates from socket
    this.socketService.locationNew$.subscribe(data => {
      this.handleNewLocation(data);
    });

    this.shareLinkService.getLinks().subscribe(links => {
      this.links = links;
    });

    // Fetch active sessions now that auth is ready
    this.shareLinkService.refreshSessions();

    this.shareLinkService.getRecipients().subscribe(recipients => {
      // Keep history and markers in sync securely
      recipients.forEach(newR => {
        const oldR = this.recipients.find(r => r.id === newR.id);
        if (oldR && oldR.history) {
          newR.history = oldR.history;
          // Only push to history if position actually changed to save memory
          const lastPos = newR.history[newR.history.length - 1];
          if (!lastPos || lastPos[0] !== newR.lat || lastPos[1] !== newR.lng) {
            newR.history.push([newR.lat, newR.lng]);
          }
        } else {
          newR.history = [[newR.lat, newR.lng]];
        }
      });
      this.recipients = recipients;
      this.updateMarkers();
      this.updateChartData();
      
      // Keep selected recipient in sync
      if (this.selectedRecipient) {
        const updated = this.recipients.find(r => r.id === this.selectedRecipient?.id);
        if (updated) this.selectedRecipient = updated;
      }
    });
  }

  ngOnDestroy(): void {
    this.socketService.disconnect();
  }

  private handleNewLocation(data: any): void {
    const existingIdx = this.recipients.findIndex(r => r.id === data.sessionId);
    const newRecipient: Recipient = {
      id: data.sessionId,
      name: `User ${data.sessionId.substr(0, 4)}`,
      lat: data.lat,
      lng: data.lng,
      accuracy: data.accuracy,
      lastUpdate: new Date(data.timestamp),
      sessionStart: new Date(), // Initial session start time
      isActive: true
    };

    if (existingIdx > -1) {
      // Preserve the session start time and history from the existing record
      newRecipient.sessionStart = this.recipients[existingIdx].sessionStart;
      newRecipient.history = this.recipients[existingIdx].history || [];
      
      const lastPos = newRecipient.history[newRecipient.history.length - 1];
      if (!lastPos || lastPos[0] !== newRecipient.lat || lastPos[1] !== newRecipient.lng) {
        newRecipient.history.push([newRecipient.lat, newRecipient.lng]);
      }
      this.recipients[existingIdx] = newRecipient;
    } else {
      newRecipient.history = [[newRecipient.lat, newRecipient.lng]];
      this.recipients.push(newRecipient);
      this.messageService.add({ 
        severity: 'info', 
        summary: 'New Session', 
        detail: 'A recipient has joined your tracking link.' 
      });
    }
    
    this.updateMarkers();
    this.updateChartData();
  }

  private initChart() {
    this.chartLabels = Array.from({ length: 10 }, (_, i) => `${(9 - i) * 5}s ago`);
    this.chartValues = Array.from({ length: 10 }, () => 0);

    this.chartData = {
      labels: this.chartLabels,
      datasets: [
        {
          label: 'Location Pings',
          data: this.chartValues,
          fill: true,
          borderColor: '#14B8A6',
          backgroundColor: 'rgba(20, 184, 166, 0.1)',
          tension: 0.4,
          pointRadius: 0
        }
      ]
    };

    this.chartOptions = {
      maintainAspectRatio: false,
      aspectRatio: 1.5,
      plugins: {
        legend: { display: false },
        tooltip: { enabled: true }
      },
      scales: {
        x: {
          display: false,
          grid: { display: false }
        },
        y: {
          display: true,
          grid: { color: 'rgba(255, 255, 255, 0.05)' },
          ticks: { color: '#64748B', font: { size: 10 } }
        }
      }
    };
  }

  private updateChartData() {
    // Simulate real-time activity tracking
    const activeCount = this.recipients.filter(r => r.isActive).length;
    
    this.chartValues.push(activeCount + Math.floor(Math.random() * 2)); // Add some noise
    this.chartValues.shift();

    this.chartData = {
      ...this.chartData,
      datasets: [
        {
          ...this.chartData.datasets[0],
          data: [...this.chartValues]
        }
      ]
    };
  }

  async ngAfterViewInit() {
    const mapElement = document.getElementById('osm-map');
    if (mapElement) {
      this.map = await this.mapService.initMap(mapElement, { lat: 28.6139, lng: 77.2090 }, 13);
    }
  }

  private updateMarkers(): void {
    if (!this.map) return;

    // Remove markers and paths for recipients no longer present
    const recipientIds = new Set(this.recipients.map(r => r.id));
    for (const [id, marker] of this.markers.entries()) {
      if (!recipientIds.has(id)) {
        marker.remove();
        this.markers.delete(id);
        
        const path = this.paths.get(id);
        if (path) {
          path.remove();
          this.paths.delete(id);
        }
      }
    }

    // Add or update markers and trails for current recipients
    for (const r of this.recipients) {
      let marker = this.markers.get(r.id);
      
      // 1. Update Marker Position
      if (!marker) {
        marker = this.mapService.createMarker(this.map, { lat: r.lat, lng: r.lng }, r.name);
        this.markers.set(r.id, marker);
        marker.on('click', () => {
          this.selectRecipient(r);
        });
      } else {
        // Automatically smoothly glides to new position thanks to CSS transition
        marker.setLatLng([r.lat, r.lng]);
      }
      
      // 2. Render Path Trail
      if (r.history && r.history.length > 0) {
        let path = this.paths.get(r.id);
        if (!path) {
          path = L.polyline(r.history, { 
            color: '#14b8a6', 
            weight: 3, 
            opacity: 0.6, 
            dashArray: '5, 5' 
          }).addTo(this.map);
          this.paths.set(r.id, path);
        } else {
          path.setLatLngs(r.history);
        }
      }
    }
  }

  getLinkStatus(link: ShareLink): string {
    return this.shareLinkService.getLinkStatus(link);
  }

  getStatusSeverity(status: string): 'success' | 'info' | 'warning' | 'danger' | 'secondary' | 'contrast' | undefined {
    switch (status) {
      case 'live': return 'success';
      case 'expired': return 'warning';
      case 'revoked': return 'danger';
      default: return 'info';
    }
  }

  selectRecipient(r: Recipient): void {
    this.selectedRecipient = r;
    if (this.map) {
      this.map.setView([r.lat, r.lng], 15);
    }
  }

  copyLink(token: string): void {
    const url = `${window.location.origin}/track/${token}`;
    navigator.clipboard?.writeText(url);
    this.messageService.add({ severity: 'success', summary: 'Copied', detail: 'Link copied to clipboard' });
  }

  copyLinkFromToken(): void {
    if (this.generatedLink) {
      navigator.clipboard?.writeText(this.generatedLink);
      this.messageService.add({ severity: 'success', summary: 'Copied', detail: 'Link copied' });
    }
  }

  closeDialog(): void {
    this.showNewLinkDialog = false;
    this.showSuccess = false;
    this.newLinkLabel = '';
    this.newLinkOneTime = false;
    this.newLinkMaxUses = null;
    this.generatedLink = '';
  }

  revokeLink(token: string): void {
    this.shareLinkService.revokeLink(token).subscribe();
  }

  generateLink(): void {
    console.log('Generate Link button clicked');
    if (this.isGenerating) return;
    this.isGenerating = true;

    console.log('Sending request to generate link with label:', this.newLinkLabel);
    this.shareLinkService.generateLink(
      this.newLinkLabel,
      this.newLinkExpiry.value,
      this.newLinkOneTime,
      this.newLinkMaxUses
    ).subscribe({
      next: (res) => {
        console.log('Link generated successfully:', res);
        this.isGenerating = false;
        this.generatedLink = `${window.location.origin}/track/${res.token}`;
        this.showSuccess = true;
        
        this.messageService.add({ severity: 'success', summary: 'Generated', detail: `Link "${this.newLinkLabel || 'Untitled'}" created successfully` });
      },
      error: (err) => {
        console.error('Error generating link:', err);
        this.isGenerating = false;
        this.messageService.add({ 
          severity: 'error', 
          summary: 'Generation Failed', 
          detail: err.error?.message || 'Check connection to server' 
        });
      }
    });
  }

  formatCoord(val: number): string {
    return val.toFixed(6);
  }

  getTimeSince(date: Date): string {
    const seconds = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
    if (seconds < 60) return `${seconds}s ago`;
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
    return `${Math.floor(seconds / 3600)}h ago`;
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/']);
  }
}
