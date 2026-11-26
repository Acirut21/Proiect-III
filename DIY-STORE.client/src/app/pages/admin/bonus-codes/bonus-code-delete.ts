import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AdminApi } from '../../../core/admin-api';
import { BonusCodeDto } from '../../../core/admin.models';
import { Flash } from '../../../core/flash';
import { isNotFound } from '../../../core/form-helpers';
import { extractErrors } from '../../../core/http-errors';

@Component({
  selector: 'app-bonus-code-delete',
  imports: [RouterLink],
  templateUrl: './bonus-code-delete.html',
})
export class BonusCodeDelete {
  private readonly api = inject(AdminApi);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly flash = inject(Flash);

  private readonly id = Number(this.route.snapshot.paramMap.get('id'));

  protected readonly code = signal<BonusCodeDto | null>(null);
  protected readonly notFound = signal(false);
  protected readonly errors = signal<string[]>([]);
  protected readonly busy = signal(false);

  constructor() {
    this.api.bonusCode(this.id).subscribe({
      next: code => this.code.set(code),
      error: (err: unknown) => {
        if (isNotFound(err)) this.notFound.set(true);
        else this.errors.set(extractErrors(err));
      },
    });
  }

  protected confirm(): void {
    this.busy.set(true);
    this.errors.set([]);

    this.api.deleteBonusCode(this.id).subscribe({
      next: () => {
        this.flash.set('Bonus code deleted!');
        void this.router.navigate(['/admin/bonus-codes']);
      },
      error: (err: unknown) => {
        this.errors.set(extractErrors(err));
        this.busy.set(false);
      },
    });
  }
}
