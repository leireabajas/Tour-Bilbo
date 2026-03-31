import { Routes } from '@angular/router';
import {HomeComponent} from './features/home/home';
import {ItineraryComponent} from './features/itinerary/itinerary';
import {PlacesComponent} from './features/places/places';
import {PassportComponent} from './features/passport/passport';
// Fíjate en el punto y la barra al principio: ./

export const routes: Routes = [
  { path: '', redirectTo: 'home', pathMatch: 'full' },
  { path: 'home', component: HomeComponent },
  { path: 'itinerary', component: ItineraryComponent },
  { path: 'places', component: PlacesComponent },
  { path: 'passport', component: PassportComponent },
  { path: '**', redirectTo: 'home' }
];
