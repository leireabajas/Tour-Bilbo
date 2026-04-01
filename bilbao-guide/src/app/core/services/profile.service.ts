import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class ProfileService {
  private readonly avatarKey = 'selectedAvatar';

  private avatarSubject = new BehaviorSubject<string | null>(this.getStoredAvatar());
  avatar$ = this.avatarSubject.asObservable();

  saveAvatar(avatarId: string): void {
    localStorage.setItem(this.avatarKey, avatarId);
    this.avatarSubject.next(avatarId);
  }

  getAvatar(): string | null {
    return this.avatarSubject.value;
  }

  private getStoredAvatar(): string | null {
    return localStorage.getItem(this.avatarKey);
  }
}
