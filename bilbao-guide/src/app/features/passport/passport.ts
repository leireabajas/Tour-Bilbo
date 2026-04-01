import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ProfileService } from '../../core/services/profile.service';

type ChallengeType = 'mandatory' | 'optional' | 'euskera';
type ChallengeStatus = 'pending' | 'available' | 'completed';
type RewardStatus = 'locked' | 'available' | 'delivered';

interface Challenge {
  id: string;
  title: string;
  description: string;
  type: ChallengeType;
  status: ChallengeStatus;
  rewardLabel?: string;
}

interface Reward {
  title: string;
  description: string;
  status: RewardStatus;
}

interface PendingRequest {
  id: string;
  challengeId: string;
  title: string;
  type: ChallengeType;
  status: 'pending' | 'accepted';
  createdAt: string;
}

interface EuskeraQuestion {
  id: number;
  question: string;
  options: string[];
  correctAnswer: string;
}

@Component({
  selector: 'app-passport',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './passport.html',
  styleUrls: ['./passport.scss']
})
export class PassportComponent implements OnInit {
  selectedAvatar: string | null = null;

  // ===== LUGARES =====
  visitedPlaces = 0;
  totalPlaces = 8;
  visitedPlacesList: string[] = [];
  showVisitedPlaces = false;

  // ===== RETOS =====
  showMandatoryChallenges = true;

  challenges: Challenge[] = [
    {
      id: 'bridge-sunset',
      title: 'Cruzar el puente al atardecer',
      description: 'Dejar que la ría cierre el día desde uno de sus pasos más bonitos.',
      type: 'mandatory',
      status: 'available'
    },
    {
      id: 'casco-viejo-stop',
      title: 'Detenerse en el Casco Viejo',
      description: 'Encontrar un momento tranquilo entre calles que siempre guardan algo.',
      type: 'mandatory',
      status: 'pending'
    },
    {
      id: 'special-pintxo',
      title: 'Compartir un pintxo especial',
      description: 'Hay sabores que también merecen quedar registrados.',
      type: 'mandatory',
      status: 'completed'
    },
    {
      id: 'order-in-euskera',
      title: 'Pedir algo en euskera',
      description: 'Una palabra bien dicha puede abrir más de lo que parece.',
      type: 'optional',
      status: 'available',
      rewardLabel: 'Incluye recompensa'
    },
    {
      id: 'best-viewpoint',
      title: 'Encontrar el rincón con mejores vistas',
      description: 'No siempre hace falta llegar primero, solo detenerse en el sitio correcto.',
      type: 'optional',
      status: 'pending',
      rewardLabel: 'Incluye recompensa'
    },
    {
      id: 'euskera-01',
      title: 'Reto de euskera · 01',
      description: 'Queda una palabra por descubrir.',
      type: 'euskera',
      status: 'available',
      rewardLabel: 'Incluye recompensa'
    }
  ];

  rewards: Reward[] = [
    {
      title: 'Vale para elegir parada dulce',
      description: 'Una elección reservada para un momento concreto.',
      status: 'available'
    },
    {
      title: 'Vale de capricho gastronómico',
      description: 'Queda constancia de un pequeño privilegio.',
      status: 'delivered'
    }
  ];

  // ===== QUIZ DE EUSKERA =====
  showEuskeraQuiz = false;

  euskeraQuestions: EuskeraQuestion[] = [
    {
      id: 1,
      question: '¿Qué significa “Eskerrik asko”?',
      options: ['Buenos días', 'Gracias', 'Buenas noches'],
      correctAnswer: 'Gracias'
    },
    {
      id: 2,
      question: '¿Qué significa “Kaixo”?',
      options: ['Hola', 'Casa', 'Agua'],
      correctAnswer: 'Hola'
    },
    {
      id: 3,
      question: '¿Qué significa “Agur”?',
      options: ['Adiós', 'Comer', 'Amigo'],
      correctAnswer: 'Adiós'
    }
  ];

  currentEuskeraQuestionIndex = 0;
  selectedEuskeraAnswer: string | null = null;
  showEuskeraFeedback = false;
  euskeraQuizCompleted = false;

  constructor(private profileService: ProfileService) {}

  ngOnInit(): void {
    this.selectedAvatar = this.profileService.getAvatar();
    this.loadVisitedPlaces();
    this.loadChallenges();
    this.saveChallenges();
  }

  // ===== GETTERS DE RETOS =====

  get mandatoryChallenges(): Challenge[] {
    return this.challenges.filter(challenge => challenge.type === 'mandatory');
  }

  get optionalChallenges(): Challenge[] {
    return this.challenges.filter(challenge => challenge.type === 'optional');
  }

  get euskeraChallenges(): Challenge[] {
    return this.challenges.filter(challenge => challenge.type === 'euskera');
  }

  // ===== GETTERS DE RESUMEN =====

  get completedChallenges(): number {
    return this.challenges.filter(challenge => challenge.status === 'completed').length;
  }

  get totalChallenges(): number {
    return this.challenges.length;
  }

  get rewardsUnlocked(): number {
    return this.rewards.filter(
      reward => reward.status === 'available' || reward.status === 'delivered'
    ).length;
  }

  get completedRecords(): number {
    return this.visitedPlaces + this.completedChallenges;
  }

  get summaryMessage(): string {
    if (this.visitedPlaces === 0 && this.completedChallenges === 0) {
      return 'El recorrido aún no ha comenzado.';
    }

    if (this.completedRecords < 4) {
      return 'El recorrido empieza a tomar forma.';
    }

    if (this.completedRecords < this.totalPlaces + this.totalChallenges) {
      return 'El viaje avanza y deja huella.';
    }

    return 'Todo el recorrido ha quedado registrado.';
  }

  get progressPercentage(): number {
    return Math.round(
      (this.completedRecords / (this.totalPlaces + this.totalChallenges)) * 100
    );
  }

  // ===== GETTERS QUIZ EUSKERA =====

  get currentEuskeraQuestion(): EuskeraQuestion {
    return this.euskeraQuestions[this.currentEuskeraQuestionIndex];
  }

  get euskeraProgressPercentage(): number {
    return ((this.currentEuskeraQuestionIndex + 1) / this.euskeraQuestions.length) * 100;
  }

  get isEuskeraAnswerCorrect(): boolean {
    return this.selectedEuskeraAnswer === this.currentEuskeraQuestion.correctAnswer;
  }

  // ===== TEXTOS =====

  getStatusLabel(status: ChallengeStatus): string {
    if (status === 'completed') return 'Registrado';
    if (status === 'available') return 'Disponible';
    return 'Pendiente';
  }

  getRewardStatusLabel(status: RewardStatus): string {
    if (status === 'available') return 'Disponible';
    if (status === 'delivered') return 'Entregado';
    return 'Bloqueado';
  }

  // ===== SOLICITUDES =====

  requestChallengeApproval(challenge: Challenge): void {
    if (challenge.status === 'completed') {
      return;
    }

    const data = localStorage.getItem('pendingChallengeRequests');
    let pendingRequests: PendingRequest[] = [];

    if (data) {
      try {
        pendingRequests = JSON.parse(data);
      } catch (error) {
        console.error('Error leyendo pendingChallengeRequests:', error);
        pendingRequests = [];
      }
    }

    const alreadyRequested = pendingRequests.some(
      request => request.challengeId === challenge.id
    );

    if (alreadyRequested) {
      return;
    }

    const newRequest: PendingRequest = {
      id: `request-${Date.now()}`,
      challengeId: challenge.id,
      title: challenge.title,
      type: challenge.type,
      status: 'pending',
      createdAt: new Date().toISOString()
    };

    pendingRequests.push(newRequest);
    localStorage.setItem('pendingChallengeRequests', JSON.stringify(pendingRequests));
  }

  hasPendingRequest(challengeId: string): boolean {
    const data = localStorage.getItem('pendingChallengeRequests');

    if (!data) {
      return false;
    }

    try {
      const pendingRequests: PendingRequest[] = JSON.parse(data);
      return pendingRequests.some(
        request => request.challengeId === challengeId && request.status === 'pending'
      );
    } catch (error) {
      console.error('Error leyendo pendingChallengeRequests:', error);
      return false;
    }
  }

  // ===== GUARDADO RETOS =====

  private saveChallenges(): void {
    localStorage.setItem('passportChallenges', JSON.stringify(this.challenges));
  }

  private loadChallenges(): void {
    const data = localStorage.getItem('passportChallenges');

    if (!data) {
      return;
    }

    try {
      this.challenges = JSON.parse(data);
    } catch (error) {
      console.error('Error leyendo passportChallenges:', error);
    }
  }

  // ===== LUGARES =====

  private loadVisitedPlaces(): void {
    const data = localStorage.getItem('unlockedPlaces');

    if (!data) {
      this.visitedPlaces = 0;
      this.visitedPlacesList = [];
      return;
    }

    try {
      const unlocked = JSON.parse(data);
      this.visitedPlaces = unlocked.length;
      this.visitedPlacesList = unlocked;
    } catch (error) {
      console.error('Error leyendo unlockedPlaces:', error);
      this.visitedPlaces = 0;
      this.visitedPlacesList = [];
    }
  }

  getPlaceLabel(placeId: string): string {
    const placeLabels: Record<string, string> = {
      'Museo Guggenheim': 'Museo Guggenheim',
      'San Mamés': 'San Mamés',
      'Casco Viejo': 'Casco Viejo',
      'Puente Zubizuri': 'Puente Zubizuri',
      guggenheim: 'Museo Guggenheim',
      zubizuri: 'Zubizuri',
      cascoViejo: 'Casco Viejo',
      cascoviejo: 'Casco Viejo',
      mercadoRibera: 'Mercado de la Ribera',
      mercadoribera: 'Mercado de la Ribera',
      sanMames: 'San Mamés',
      sanmames: 'San Mamés',
      donaCasilda: 'Parque de Doña Casilda',
      donacasilda: 'Parque de Doña Casilda'
    };

    return placeLabels[placeId] || placeId;
  }

  toggleVisitedPlaces(): void {
    this.showVisitedPlaces = !this.showVisitedPlaces;
  }

  toggleMandatoryChallenges(): void {
    this.showMandatoryChallenges = !this.showMandatoryChallenges;
  }

  // ===== QUIZ EUSKERA =====

  openEuskeraQuiz(): void {
    this.showEuskeraQuiz = true;
    this.currentEuskeraQuestionIndex = 0;
    this.selectedEuskeraAnswer = null;
    this.showEuskeraFeedback = false;
    this.euskeraQuizCompleted = false;
  }

  closeEuskeraQuiz(): void {
    this.showEuskeraQuiz = false;
  }

  selectEuskeraAnswer(option: string): void {
    if (this.showEuskeraFeedback) {
      return;
    }

    this.selectedEuskeraAnswer = option;
    this.showEuskeraFeedback = true;
  }

  goToNextEuskeraStep(challenge: Challenge): void {
    if (!this.showEuskeraFeedback) {
      return;
    }

    const isLastQuestion =
      this.currentEuskeraQuestionIndex === this.euskeraQuestions.length - 1;

    if (isLastQuestion) {
      this.euskeraQuizCompleted = true;
      this.requestChallengeApproval(challenge);
      return;
    }

    this.currentEuskeraQuestionIndex++;
    this.selectedEuskeraAnswer = null;
    this.showEuskeraFeedback = false;
  }
}

