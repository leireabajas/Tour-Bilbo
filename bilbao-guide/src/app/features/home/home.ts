import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

import { AVATARS } from '../../core/data/avatars.data';
import { ProfileService } from '../../core/services/profile.service';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [
    CommonModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    RouterLink
  ],
  templateUrl: './home.html',
  styleUrl: './home.scss'
})
export class HomeComponent {
  userName = 'Viajera';
  progress = 0;
  totalChallenges = 10;

  avatarUrl: string = 'assets/avatars/Harry.png';

  constructor(private profileService: ProfileService) {
    const avatarId = this.profileService.getAvatar();
    const avatar = AVATARS.find(a => a.id === avatarId);

    if (avatar) {
      this.avatarUrl = avatar.imageUrl;
    }
  }
}
