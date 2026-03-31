import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-itinerary',
  standalone: true,
  imports: [
    CommonModule,
    MatExpansionModule, // El módulo del acordeón
    MatIconModule
  ],
  templateUrl: './itinerary.html',
  styleUrl: './itinerary.scss'
})
export class ItineraryComponent {
  // Aquí definimos el plan del viaje
  tripDays = [
    {
      day: 'Día 1',
      title: 'Llegada y Pintxos 🍢',
      description: 'Aterrizaje, check-in en el hotel y primera ruta de pintxos por el Casco Viejo (Siete Calles).',
      icon: 'flight_land'
    },
    {
      day: 'Día 2',
      title: 'Arte y Ría 🎨',
      description: 'Visita al Museo Guggenheim por la mañana. Paseo por la ría hasta el puente Zubizuri.',
      icon: 'museum'
    },
    {
      day: 'Día 3',
      title: 'Vistas y Estadio ⚽',
      description: 'Subida en funicular a Artxanda para ver las vistas. Visita a San Mamés por la tarde.',
      icon: 'landscape'
    }
  ];
}
