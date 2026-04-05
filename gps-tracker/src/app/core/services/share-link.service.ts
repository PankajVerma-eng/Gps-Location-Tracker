import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, map } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';

export interface ShareLink {
  id: string;
  token: string;
  label: string;
  isActive: boolean;
  oneTimeUse: boolean;
  maxUses: number | null;
  useCount: number;
  expiresAt: Date;
  revokedAt: Date | null;
  recipientCount: number;
  createdAt: Date;
}

export interface Recipient {
  id: string;
  name: string;
  lat: number;
  lng: number;
  accuracy: number;
  lastUpdate: Date;
  sessionStart: Date;
  isActive: boolean;
  history?: [number, number][];
}

@Injectable({ providedIn: 'root' })
export class ShareLinkService {
  private linksSubject = new BehaviorSubject<ShareLink[]>([]);
  private recipientsSubject = new BehaviorSubject<Recipient[]>([]);
  private apiUrl = `${environment.apiUrl}/links`;
  
  links$ = this.linksSubject.asObservable();
  recipients$ = this.recipientsSubject.asObservable();

  constructor(private http: HttpClient) {
    this.fetchLinks();
  }

  refreshSessions(): void {
    this.fetchActiveSessions();
  }

  getLinks(): Observable<ShareLink[]> {
    return this.http.get<{ success: boolean, data: ShareLink[] }>(this.apiUrl)
      .pipe(map(res => res.data));
  }

  fetchLinks(): void {
    // Only fetch links if we are authenticated (have a token)
    // This assumes the JWT interceptor is in place
    this.getLinks().subscribe({
      next: (links) => this.linksSubject.next(links),
      error: (err) => console.error('Failed to fetch links:', err)
    });
  }

  fetchActiveSessions(): void {
    this.http.get<{ success: boolean, data: any[] }>(`${environment.apiUrl}/location/sessions`)
      .pipe(map(res => res.data.map(item => ({
        id: item.sessionId,
        name: `User ${item.sessionId.substr(0, 4)}`,
        lat: item.lat,
        lng: item.lng,
        accuracy: item.accuracy,
        lastUpdate: new Date(item.timestamp),
        sessionStart: new Date(item.timestamp), // Approximated
        isActive: true
      }))))
      .subscribe({
        next: (recipients) => this.recipientsSubject.next(recipients),
        error: (err) => console.error('Failed to fetch active sessions:', err)
      });
  }

  getRecipients(): Observable<Recipient[]> {
    return this.recipients$;
  }

  generateLink(label: string, expiryHours: number, oneTimeUse: boolean, maxUses: number | null): Observable<ShareLink> {
    return this.http.post<{ success: boolean, data: ShareLink }>(`${this.apiUrl}/generate`, {
      label, expiryHours, oneTimeUse, maxUses
    }).pipe(map(res => {
      this.fetchLinks();
      return res.data;
    }));
  }

  revokeLink(token: string): Observable<boolean> {
    return this.http.delete<{ success: boolean }>(`${this.apiUrl}/${token}`)
      .pipe(map(res => {
        this.fetchLinks();
        return res.success;
      }));
  }

  validateToken(token: string): Observable<{ valid: boolean; label: string }> {
    return this.http.get<{ success: boolean, valid: boolean, label: string }>(`${this.apiUrl}/${token}/validate`)
      .pipe(map(res => ({ valid: res.valid, label: res.label })));
  }

  getLinkStatus(link: ShareLink): 'live' | 'expired' | 'revoked' {
    if (link.revokedAt) return 'revoked';
    const expiry = new Date(link.expiresAt);
    if (!link.isActive || expiry < new Date()) return 'expired';
    return 'live';
  }
}
