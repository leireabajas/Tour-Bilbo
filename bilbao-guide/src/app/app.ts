import { Component, OnInit, OnDestroy } from '@angular/core';
import { NgIf } from '@angular/common';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { Subscription } from 'rxjs';

import { AVATARS } from './core/data/avatars.data';
import { ProfileService } from './core/services/profile.service';
import { AdminService } from './core/services/admin.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    NgIf,
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MatToolbarModule,
    MatButtonModule,
    MatIconModule
  ],
  templateUrl: './app.html',
  styleUrls: ['./app.scss']
})
export class AppComponent implements OnInit, OnDestroy {
  title = 'Bilbao Guide';
  avatarUrl: string = 'assets/avatars/default.png';

  // Controla si la pestaña de pendientes debe verse o no
  isAdminMode = false;

  // Guardamos las suscripciones para limpiarlas al destruir el componente
  private avatarSubscription?: Subscription;
  private adminSubscription?: Subscription;

  constructor(
    private profileService: ProfileService,
    private adminService: AdminService
  ) {}

  ngOnInit(): void {
    // Escucha cambios del avatar seleccionado
    this.avatarSubscription = this.profileService.avatar$.subscribe((avatarId) => {
      const avatar = AVATARS.find(a => a.id === avatarId);
      this.avatarUrl = avatar ? avatar.imageUrl : 'assets/avatars/default.png';
    });

    // Escucha cambios del modo admin en tiempo real
    this.adminSubscription = this.adminService.adminMode$.subscribe((isAdmin) => {
      this.isAdminMode = isAdmin;
    });
  }

  ngOnDestroy(): void {
    this.avatarSubscription?.unsubscribe();
    this.adminSubscription?.unsubscribe();
  }
}
