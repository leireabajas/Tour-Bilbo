import { Component, AfterViewInit, NgZone, ChangeDetectorRef, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatDividerModule } from '@angular/material/divider';
import * as L from 'leaflet';
import { AVATARS } from '../../core/data/avatars.data';
import { ProfileService } from '../../core/services/profile.service';
import { AdminService } from '../../core/services/admin.service';
@Component({
  selector: 'app-places',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatIconModule,
    MatButtonModule,
    MatCardModule,
    MatSlideToggleModule,
    MatDividerModule
  ],
  templateUrl: './places.html',
  styleUrl: './places.scss'
})
export class PlacesComponent implements AfterViewInit, OnDestroy {
  // Instancia del mapa
  private map: any;

  // Lista de marcadores de lugares
  private markers: L.Marker[] = [];

  // Marcador de la usuaria
  private userMarker: L.Marker | null = null;

  // ID del seguimiento GPS
  private watchId: number | null = null;

  // Lugar actualmente seleccionado para mostrar su ficha
  selectedPlace: any = null;

  // Estado del modo administrador
  isAdminMode = false;

  // Muestra el modal para introducir contraseña
  showPasswordInput = false;

  // Guarda la contraseña escrita
  enteredPassword = '';

  // Muestra el mensaje de acceso concedido
  showSuccessMessage = false;

  // Muestra la confirmación bonita de admin
  showAdminConfirm = false;

  // Lugar pendiente de bloquear/desbloquear
  pendingPlace: any = null;

  // Acción pendiente: desbloquear o bloquear
  pendingAction: 'unlock' | 'lock' | null = null;

  // --- LUGARES DEL MAPA ---
  places = [
    {
      name: 'Museo Guggenheim',
      description: 'El símbolo de la transformación de Bilbao.',
      image: 'assets/images/guggenheim.jpg',
      location: { lat: 43.2686, lng: -2.9340 },
      locked: true,
      story: 'Hace no mucho, esta zona era un puerto industrial gris y lleno de contenedores oxidados. La decisión de traer el museo aquí fue muy criticada, decían que "nadie vendría a Bilbao". Hoy, el edificio de Frank Gehry, con sus placas de titanio que imitan las escamas de un pez, es el símbolo del "Efecto Bilbao". Dicen que no hay ninguna línea recta en todo el edificio.'
    },
    {
      name: 'San Mamés',
      description: 'La Catedral del fútbol.',
      image: 'assets/images/sanmames.jpg',
      location: { lat: 43.2641, lng: -2.9503 },
      locked: true,
      story: 'No es solo un estadio, es un templo. Se llama así porque se construyó al lado de un asilo dedicado a San Mamés, un santo al que arrojaron a los leones (y los leones no se lo comieron, por eso a los jugadores del Athletic se les llama "los leones"). La afición del Athletic es única en el mundo: su filosofía de jugar solo con gente de la tierra hace que la conexión con la grada sea mágica.'
    },
    {
      name: 'Casco Viejo',
      description: 'Las Siete Calles (Zazpi Kaleak).',
      image: 'assets/images/cascoviejo.jpg',
      location: { lat: 43.2590, lng: -2.9240 },
      locked: true,
      story: 'Aquí nació Bilbao hace más de 700 años. Originalmente eran solo tres calles, luego siete. Si te fijas en las fachadas, verás marcas de hasta dónde llegó el agua en las terribles inundaciones de 1983. Es el lugar perfecto para ir de "txikiteo" (ir de bar en bar tomando vinos pequeños) y probar las famosas rabas los domingos.'
    },
    {
      name: 'Puente Zubizuri',
      description: 'El polémico puente de Calatrava.',
      image: 'assets/images/zubizuri.jpg',
      location: { lat: 43.2658, lng: -2.9267 },
      locked: true,
      story: 'Zubizuri significa "Puente Blanco" en euskera. Diseñado por Santiago Calatrava, simula un barco de vela inflado por el viento. Es precioso, pero tuvo una gran polémica: el suelo era de cristal y... ¡la gente se resbalaba muchísimo cuando llovía (que en Bilbao es casi siempre)! Al final tuvieron que ponerle la alfombra antideslizante que ves ahora.'
    }
  ];

  constructor(
    private zone: NgZone,
    private cdr: ChangeDetectorRef,
    private profileService: ProfileService,
    private adminService: AdminService
  ) {}

  ngAfterViewInit(): void {
    // Recuperamos si el modo admin ya estaba activado
    this.isAdminMode = this.adminService.isAdmin();

    this.initMap();
    this.trackUser();
    this.loadProgress();
  }

  ngOnDestroy(): void {
    if (this.watchId !== null) {
      navigator.geolocation.clearWatch(this.watchId);
    }
  }

  // --- MEMORIA DEL JUEGO ---
  // Guarda en localStorage los lugares que ya están desbloqueados
  saveProgress() {
    const unlockedNames = this.places
      .filter(place => !place.locked)
      .map(place => place.name);

    localStorage.setItem('unlockedPlaces', JSON.stringify(unlockedNames));
  }

  // Carga los lugares desbloqueados guardados anteriormente
  loadProgress() {
    const savedData = localStorage.getItem('unlockedPlaces');

    if (savedData) {
      const unlockedNames = JSON.parse(savedData);

      this.places.forEach(place => {
        if (unlockedNames.includes(place.name)) {
          place.locked = false;
        }
      });

      this.updateMarkers();
    }
  }

  // --- MODO ADMIN ---
  // Se ejecuta al tocar el interruptor de admin
  // Se ejecuta al tocar el interruptor de admin
  toggleAdminMode(event: any) {
    if (event.checked) {
      // Muestra el modal de contraseña
      this.showPasswordInput = true;

      // Dejamos el switch apagado hasta validar bien
      event.source.checked = false;
    } else {
      // Si se apaga, desactivamos admin también a nivel global
      this.isAdminMode = false;
      this.adminService.disableAdmin();
      this.updateMarkers();
    }
  }


// Comprueba la contraseña del modo admin
  checkPassword() {
    if (this.enteredPassword === 'bilbao') {
      this.isAdminMode = true;
      this.adminService.enableAdmin();
      this.showSuccessMessage = true;
    } else {
      this.isAdminMode = false;
      alert('⛔ Contraseña incorrecta.');
    }

    // Limpiamos el campo y cerramos el modal
    this.enteredPassword = '';
    this.showPasswordInput = false;

    this.updateMarkers();
  }

  // Cierra el mensaje de éxito
  closeSuccessMessage() {
    this.showSuccessMessage = false;
  }

  // Cancela la introducción de contraseña
  cancelPassword() {
    this.enteredPassword = '';
    this.showPasswordInput = false;
    this.isAdminMode = false;
    this.adminService.disableAdmin();
    this.updateMarkers();
  }

// Abre la ventana de confirmación para una acción admin
  openAdminConfirm(place: any, action: 'unlock' | 'lock') {
    this.pendingPlace = place;
    this.pendingAction = action;
    this.showAdminConfirm = true;

    // Forzamos refresco de la vista
    this.cdr.detectChanges();
  }

  // Cancela la acción admin
  cancelAdminConfirm() {
    this.pendingPlace = null;
    this.pendingAction = null;
    this.showAdminConfirm = false;
  }

  // Confirma la acción admin sobre un lugar
  confirmAdminAction() {
    if (!this.pendingPlace || !this.pendingAction) return;

    if (this.pendingAction === 'unlock') {
      this.pendingPlace.locked = false;
    }

    if (this.pendingAction === 'lock') {
      this.pendingPlace.locked = true;
      this.selectedPlace = null;
      this.cdr.detectChanges();
    }

    this.saveProgress();
    this.updateMarkers();

    this.pendingPlace = null;
    this.pendingAction = null;
    this.showAdminConfirm = false;
  }

  // Cierra la tarjeta del lugar
  closeCard() {
    this.selectedPlace = null;
    this.cdr.detectChanges();
  }

  // --- GPS / DESBLOQUEO ---
  // Comprueba la ubicación y desbloquea lugares cercanos
  checkLocation() {
    if (!navigator.geolocation) {
      alert('Sin GPS no funciona 😢');
      return;
    }

    navigator.geolocation.getCurrentPosition((position) => {
      const userLat = position.coords.latitude;
      const userLng = position.coords.longitude;
      let unlockedCount = 0;

      this.places.forEach((place) => {
        if (place.locked) {
          const dist = L.latLng(userLat, userLng)
            .distanceTo(L.latLng(place.location.lat, place.location.lng));

          // Para pruebas está enorme. Luego cámbialo a una distancia real.
          if (dist < 5000000) {
            place.locked = false;
            unlockedCount++;
          }
        }
      });

      if (unlockedCount > 0) {
        alert(`¡Has desbloqueado ${unlockedCount} sitios! 🎉`);
        this.saveProgress();
        this.updateMarkers();
      } else {
        alert('Estás lejos. ¡Acércate más!');
      }
    });
  }

  // --- AVATAR / POSICIÓN ---
  // Sigue la posición de la usuaria y la pinta en el mapa
  trackUser() {
    if (!navigator.geolocation) return;

    this.watchId = navigator.geolocation.watchPosition(
      (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;

        if (!this.userMarker) {
          // La primera vez, centramos el mapa en la usuaria
          this.map.setView([lat, lng], 16, { animate: true });

          // Recuperamos el avatar guardado
          const avatarId = this.profileService.getAvatar();
          const avatar = AVATARS.find(a => a.id === avatarId);

          // Avatar por defecto si no encuentra ninguno
          const avatarUrl = avatar ? avatar.imageUrl : 'assets/avatars/harry.png';

          const userIcon = L.divIcon({
            html: `<div class="user-marker-icon"><img src="${avatarUrl}" alt="avatar"></div>`,
            className: '',
            iconSize: [56, 56],
            iconAnchor: [28, 28]
          });

          this.userMarker = L.marker([lat, lng], {
            icon: userIcon,
            zIndexOffset: 1000
          }).addTo(this.map);
        } else {
          // Si ya existe, solo actualizamos la posición
          this.userMarker.setLatLng([lat, lng]);
        }
      },
      undefined,
      { enableHighAccuracy: true }
    );
  }

  // --- MAPA ---
  // Inicializa el mapa y sus capas
  private initMap(): void {
    this.map = L.map('map', { zoomControl: false }).setView([43.2630, -2.9350], 14);

    L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      { attribution: '' }
    ).addTo(this.map);

    L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
      { attribution: '' }
    ).addTo(this.map);

    this.updateMarkers();

    // Cierra la ficha si se toca el fondo del mapa
    this.map.on('click', () => {
      this.zone.run(() => {
        this.selectedPlace = null;
        this.cdr.detectChanges();
      });
    });
  }

  // Dibuja o redibuja todos los marcadores
  private updateMarkers(): void {
    // Eliminamos los marcadores antiguos
    this.markers.forEach(marker => this.map.removeLayer(marker));
    this.markers = [];

    this.places.forEach(place => {
      const cssClass = place.locked ? 'custom-marker marker-locked' : 'custom-marker';

      const customIcon = L.divIcon({
        html: `<div class="${cssClass}" style="background-image: url('${place.image}')"></div>`,
        className: '',
        iconSize: [60, 60],
        iconAnchor: [30, 30],
        popupAnchor: [0, -30]
      });

      const marker = L.marker(
        [place.location.lat, place.location.lng],
        { icon: customIcon }
      ).addTo(this.map);

      marker.on('click', (e) => {
        L.DomEvent.stopPropagation(e);

        if (this.isAdminMode) {
          this.zone.run(() => {
            if (place.locked) {
              this.openAdminConfirm(place, 'unlock');
            } else {
              this.openAdminConfirm(place, 'lock');
            }
          });
        } else {
          if (place.locked) {
            marker.bindPopup('🔒 <b>Bloqueado</b><br>Tienes que ir allí.').openPopup();
          } else {
            this.zone.run(() => {
              this.selectedPlace = place;
              this.cdr.detectChanges();
            });
          }
        }
      });

      this.markers.push(marker);
    });
  }
}
