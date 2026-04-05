import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { TagModule } from 'primeng/tag';
import { AvatarModule } from 'primeng/avatar';
import { BadgeModule } from 'primeng/badge';
import { RippleModule } from 'primeng/ripple';
import { TooltipModule } from 'primeng/tooltip';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-history',
  standalone: true,
  imports: [CommonModule, RouterLink, ButtonModule, CardModule, TagModule, AvatarModule, BadgeModule, RippleModule, TooltipModule],
  templateUrl: './history.component.html',
  styleUrl: './history.component.scss'
})
export class HistoryComponent {
  sessions = [
    {
      id: '1', label: 'School Trip', date: 'Mar 12, 2024',
      duration: '2h 30m', points: 1800, status: 'completed'
    },
    {
      id: '2', label: 'Delivery Tracking', date: 'Mar 11, 2024',
      duration: '45m', points: 540, status: 'completed'
    },
    {
      id: '3', label: 'Family Meetup', date: 'Mar 10, 2024',
      duration: '4h 15m', points: 3060, status: 'completed'
    },
    {
      id: '4', label: 'Weekend Hike', date: 'Mar 8, 2024',
      duration: '6h', points: 4320, status: 'completed'
    }
  ];

  constructor(
    public authService: AuthService,
    private router: Router
  ) {}

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/']);
  }
}
