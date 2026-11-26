import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdminApi } from '../../../core/admin-api';
import { BonusCodeDto } from '../../../core/admin.models';
import { Flash } from '../../../core/flash';
import { extractErrors } from '../../../core/http-errors';

@Component({
  selector: 'app-bonus-code-list',
  imports: [RouterLink, DecimalPipe, DatePipe],
  templateUrl: './bonus-code-list.html',
})
export class BonusCodeList {
  private readonly api = inject(AdminApi);
  private readonly flash = inject(Flash);

  protected readonly codes = signal<BonusCodeDto[] | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly success = signal<string | null>(this.flash.consume());

  constructor() {
    this.api.bonusCodes().subscribe({
      next: codes => this.codes.set(codes),
      error: (err: unknown) => this.error.set(extractErrors(err)[0]),
    });
  }

  /** Starea afisata: inactiv, expirat, epuizat sau activ (aceleasi reguli ca pe server). */
  protected status(code: BonusCodeDto): { text: string; css: string } {
    if (!code.isActive) return { text: 'Inactive', css: 'text-bg-secondary' };
    if (code.expiresAt && new Date(code.expiresAt.slice(0, 10)).getTime() < new Date(new Date().toISOString().slice(0, 10)).getTime())
      return { text: 'Expired', css: 'text-bg-danger' };
    if (code.maxUses !== null && code.usedCount >= code.maxUses) return { text: 'Used up', css: 'text-bg-danger' };
    return { text: 'Active', css: 'text-bg-success' };
  }
}
