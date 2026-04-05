import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { DropdownModule } from 'primeng/dropdown';
import { InputSwitchModule } from 'primeng/inputswitch';
import { InputNumberModule } from 'primeng/inputnumber';
import { SelectButtonModule } from 'primeng/selectbutton';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';
import { BadgeModule } from 'primeng/badge';
import { TooltipModule } from 'primeng/tooltip';
import { RippleModule } from 'primeng/ripple';
import { AvatarModule } from 'primeng/avatar';
import { ShareLinkService, ShareLink } from '../../core/services/share-link.service';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-link-manager',
  standalone: true,
  imports: [
    CommonModule, RouterLink, FormsModule,
    ButtonModule, TableModule, TagModule, DialogModule,
    InputTextModule, DropdownModule, InputSwitchModule,
    InputNumberModule, SelectButtonModule, TooltipModule,
    RippleModule, AvatarModule, BadgeModule, ToastModule
  ],
  templateUrl: './link-manager.component.html',
  styleUrl: './link-manager.component.scss'
})
export class LinkManagerComponent implements OnInit {
  links: ShareLink[] = [];
  filteredLinks: ShareLink[] = [];
  filter = 'all';
  showNewLinkDialog = false;
  isGenerating = false;
  showSuccess = false;
  generatedLink = '';
  windowOrigin = window.location.origin;

  filterOptions = [
    { label: 'All', value: 'all' },
    { label: 'Active', value: 'live' },
    { label: 'Expired', value: 'expired' }
  ];

  newLinkLabel = '';
  newLinkExpiry = { label: '24 Hours', value: 24 };
  newLinkOneTime = false;
  newLinkMaxUses: number | null = null;
  ngModelMaxUses: number | null = null;

  expiryOptions = [
    { label: '1 Hour', value: 1 },
    { label: '6 Hours', value: 6 },
    { label: '24 Hours', value: 24 },
    { label: '3 Days', value: 72 },
    { label: '7 Days', value: 168 }
  ];

  constructor(
    private shareLinkService: ShareLinkService,
    private messageService: MessageService,
    public authService: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.shareLinkService.getLinks().subscribe(links => {
      this.links = links;
      this.applyFilter();
    });
  }

  applyFilter(): void {
    if (this.filter === 'all') {
      this.filteredLinks = [...this.links];
    } else {
      this.filteredLinks = this.links.filter(l => this.getLinkStatus(l) === this.filter);
    }
  }

  onFilterChange(): void {
    this.applyFilter();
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
    this.applyFilter();
  }

  revokeLink(token: string): void {
    this.shareLinkService.revokeLink(token).subscribe(() => {
      this.applyFilter();
      this.messageService.add({ severity: 'info', summary: 'Revoked', detail: 'Link has been revoked successfully' });
    });
  }

  generateLink(): void {
    console.log('Generate Link button clicked (LinkManager)');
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

  formatDate(date: Date): string {
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
    });
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/']);
  }
}
