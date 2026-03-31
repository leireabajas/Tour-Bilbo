import { Component, AfterViewInit, NgZone, ChangeDetectorRef, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatDividerModule } from '@angular/material/divider';
import * as L from 'leaflet';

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
  private map: any;
  private markers: L.Marker[] = [];
  private userMarker: L.Marker | null = null;
  private watchId: number | null = null;

  selectedPlace: any = null;
  isAdminMode = false;

  // --- TUS SITIOS CON HISTORIAS ---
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
      image: 'assets/images/Zubizuri.jpg',
      location: { lat: 43.2658, lng: -2.9267 },
      locked: true,
      story: 'Zubizuri significa "Puente Blanco" en euskera. Diseñado por Santiago Calatrava, simula un barco de vela inflado por el viento. Es precioso, pero tuvo una gran polémica: el suelo era de cristal y... ¡la gente se resbalaba muchísimo cuando llovía (que en Bilbao es casi siempre)! Al final tuvieron que ponerle la alfombra antideslizante que ves ahora.'
    }
  ];

  constructor(private zone: NgZone, private cdr: ChangeDetectorRef) {}

  ngAfterViewInit(): void {
    this.initMap();
    this.trackUser();
    this.loadProgress(); // Cargar partidas guardadas
  }

  ngOnDestroy(): void {
    if (this.watchId !== null) navigator.geolocation.clearWatch(this.watchId);
  }

  // --- MEMORIA DEL JUEGO (Persistencia) ---
  saveProgress() {
    const unlockedNames = this.places.filter(p => !p.locked).map(p => p.name);
    localStorage.setItem('unlockedPlaces', JSON.stringify(unlockedNames));
  }

  loadProgress() {
    const savedData = localStorage.getItem('unlockedPlaces');
    if (savedData) {
      const unlockedNames = JSON.parse(savedData);
      this.places.forEach(p => {
        if (unlockedNames.includes(p.name)) p.locked = false;
      });
      this.updateMarkers();
    }
  }

  // --- MODO ADMIN ---
  toggleAdminMode() {
    if (this.isAdminMode) {
      const password = prompt("🔒 Panel de Control. Contraseña:");
      if (password === "bilbao") {
        alert("✅ Modo Admin ACTIVADO.\n- Clic en GRIS: Desbloquear\n- Clic en COLOR: Volver a bloquear");
        this.updateMarkers();
      } else {
        alert("⛔ Contraseña incorrecta.");
        this.isAdminMode = false;
      }
    } else {
      alert("Modo Admin DESACTIVADO.");
      this.updateMarkers();
    }
  }

  closeCard() {
    this.selectedPlace = null;
    this.cdr.detectChanges();
  }

  // --- GPS ---
  checkLocation() {
    if (!navigator.geolocation) { alert('Sin GPS no funciona 😢'); return; }
    navigator.geolocation.getCurrentPosition((position) => {
      const userLat = position.coords.latitude;
      const userLng = position.coords.longitude;
      let unlockedCount = 0;
      this.places.forEach((place) => {
        if (place.locked) {
          const dist = L.latLng(userLat, userLng).distanceTo(L.latLng(place.location.lat, place.location.lng));
          // NOTA: Puesto a 5000km para pruebas. Cambiar a 300 para real.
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

  // --- AVATAR ---
  trackUser() {
    if (!navigator.geolocation) return;
    this.watchId = navigator.geolocation.watchPosition((position) => {
      const lat = position.coords.latitude;
      const lng = position.coords.longitude;
      if (!this.userMarker) {
        const userIcon = L.divIcon({ html: `<div class="user-marker-icon">🏃‍♀️</div>`, className: '', iconSize: [40, 40], iconAnchor: [20, 20] });
        this.userMarker = L.marker([lat, lng], { icon: userIcon, zIndexOffset: 1000 }).addTo(this.map);
      } else {
        this.userMarker.setLatLng([lat, lng]);
      }
    }, undefined, { enableHighAccuracy: true });
  }

  // --- MAPA ---
  private initMap(): void {
    this.map = L.map('map', { zoomControl: false }).setView([43.2630, -2.9350], 14);
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { attribution: '' }).addTo(this.map);
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', { attribution: '' }).addTo(this.map);
    this.updateMarkers();

    // Cerrar tarjeta al tocar el fondo del mapa
    this.map.on('click', () => {
      this.zone.run(() => { this.selectedPlace = null; this.cdr.detectChanges(); });
    });
  }

  private updateMarkers(): void {
    this.markers.forEach(m => this.map.removeLayer(m));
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
      const marker = L.marker([place.location.lat, place.location.lng], { icon: customIcon }).addTo(this.map);

      // EVENTO CLIC
      marker.on('click', (e) => {
        L.DomEvent.stopPropagation(e); // ¡Fundamental para que funcione!

        if (this.isAdminMode) {
          if (place.locked) {
            if(confirm(`🔓 ADMIN: ¿Desbloquear ${place.name}?`)) {
              place.locked = false; this.saveProgress(); this.updateMarkers();
            }
          } else {
            if(confirm(`🔒 ADMIN: ¿Volver a BLOQUEAR ${place.name}?`)) {
              place.locked = true; this.selectedPlace = null; this.saveProgress(); this.updateMarkers(); this.cdr.detectChanges();
            }
          }
        } else {
          if (place.locked) {
            marker.bindPopup('🔒 <b>Bloqueado</b><br>Tienes que ir allí.').openPopup();
          } else {
            this.zone.run(() => { this.selectedPlace = place; this.cdr.detectChanges(); });
          }
        }
      });
      this.markers.push(marker);
    });
  }
}
