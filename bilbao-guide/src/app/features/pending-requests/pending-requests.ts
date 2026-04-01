import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ProfileService } from '../../core/services/profile.service';

type RequestType = 'mandatory' | 'optional' | 'euskera';
type RequestStatus = 'pending' | 'accepted';

interface PendingRequest {
  id: string;
  challengeId: string;
  title: string;
  type: RequestType;
  status: RequestStatus;
  createdAt: string;
}

@Component({
  selector: 'app-pending-requests',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './pending-requests.html',
  styleUrls: ['./pending-requests.scss']
})
export class PendingRequestsComponent implements OnInit {
  // Avatar para mantener coherencia con el resto de pantallas
  selectedAvatar: string | null = null;

  // Lista completa de solicitudes
  requests: PendingRequest[] = [];

  constructor(private profileService: ProfileService) {}

  ngOnInit(): void {
    this.selectedAvatar = this.profileService.getAvatar();
    this.loadRequests();
  }

  /**
   * Devuelve solo las solicitudes que siguen pendientes de revisión.
   */
  get pendingRequests(): PendingRequest[] {
    return this.requests.filter(request => request.status === 'pending');
  }

  /**
   * Devuelve las solicitudes ya aceptadas.
   * Esto nos permite dejar constancia y deshacer si hace falta.
   */
  get acceptedRequests(): PendingRequest[] {
    return this.requests.filter(request => request.status === 'accepted');
  }

  /**
   * Carga las solicitudes desde localStorage.
   */
  private loadRequests(): void {
    const data = localStorage.getItem('pendingChallengeRequests');

    if (!data) {
      this.requests = [];
      return;
    }

    try {
      this.requests = JSON.parse(data);
    } catch (error) {
      console.error('Error leyendo pendingChallengeRequests:', error);
      this.requests = [];
    }
  }

  /**
   * Guarda la lista actualizada de solicitudes.
   */
  private saveRequests(): void {
    localStorage.setItem('pendingChallengeRequests', JSON.stringify(this.requests));
  }

  /**
   * Marca una solicitud como aceptada y actualiza el reto asociado a completed.
   */
  acceptRequest(requestId: string): void {
    const request = this.requests.find(req => req.id === requestId);

    if (!request) return;

    // 1. Marcar solicitud como aceptada
    this.requests = this.requests.map(req =>
      req.id === requestId
        ? { ...req, status: 'accepted' }
        : req
    );

    // 2. Marcar el reto asociado como completed
    this.updateChallengeStatus(request.challengeId, 'completed');

    // 3. Guardar cambios
    this.saveRequests();
  }

  /**
   * Deshace una aceptación:
   * - devuelve la solicitud a pending
   * - devuelve el reto a available
   */
  undoAcceptRequest(requestId: string): void {
    const request = this.requests.find(req => req.id === requestId);

    if (!request) return;

    // 1. Devolver la solicitud a pendiente
    this.requests = this.requests.map(req =>
      req.id === requestId
        ? { ...req, status: 'pending' }
        : req
    );

    // 2. Devolver el reto a available
    this.updateChallengeStatus(request.challengeId, 'available');

    // 3. Guardar cambios
    this.saveRequests();
  }

  /**
   * Actualiza el estado de un reto dentro de passportChallenges.
   */
  private updateChallengeStatus(
    challengeId: string,
    newStatus: 'available' | 'completed'
  ): void {
    const challengesData = localStorage.getItem('passportChallenges');

    if (!challengesData) return;

    try {
      const challenges = JSON.parse(challengesData);

      const updatedChallenges = challenges.map((challenge: any) => {
        if (challenge.id === challengeId) {
          return {
            ...challenge,
            status: newStatus
          };
        }

        return challenge;
      });

      localStorage.setItem('passportChallenges', JSON.stringify(updatedChallenges));
    } catch (error) {
      console.error('Error actualizando passportChallenges:', error);
    }
  }

  /**
   * Texto bonito para mostrar el tipo de reto.
   */
  getTypeLabel(type: RequestType): string {
    if (type === 'mandatory') return 'Obligatorio';
    if (type === 'optional') return 'Opcional';
    return 'Euskera';
  }
}
