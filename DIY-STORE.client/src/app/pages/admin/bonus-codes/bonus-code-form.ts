import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AdminApi } from '../../../core/admin-api';
import { BonusCodeRequest } from '../../../core/admin.models';
import { Flash } from '../../../core/flash';
import { isNotFound, messageFor, wholeNumber } from '../../../core/form-helpers';
import { extractErrors } from '../../../core/http-errors';

type Field = 'code' | 'percent' | 'minOrderValue' | 'maxUses';

const MESSAGES: Record<Field, Record<string, string>> = {
  code: {
    required: 'Code is required.',
    minlength: 'Code must be between 3 and 40 characters.',
    maxlength: 'Code must be between 3 and 40 characters.',
    pattern: 'Code can only contain letters, numbers, hyphens and underscores.',
  },
  percent: {
    required: 'Discount is required.',
    min: 'Discount must be between 1 and 100 percent.',
    max: 'Discount must be between 1 and 100 percent.',
    integer: 'Discount must be a whole number.',
  },
  minOrderValue: { required: 'Minimum order value is required (use 0 for none).', min: 'Minimum order value cannot be negative.' },
  maxUses: { min: 'Usage limit must be at least 1.', integer: 'Usage limit must be a whole number.' },
};

/** Formular pentru adaugarea si editarea unui cod bonus. */
@Component({
  selector: 'app-bonus-code-form',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './bonus-code-form.html',
})
export class BonusCodeForm {
  private readonly api = inject(AdminApi);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly flash = inject(Flash);

  private readonly codeId = Number(this.route.snapshot.paramMap.get('id')) || null;

  protected readonly isEdit = this.codeId !== null;
  protected readonly loading = signal(this.codeId !== null);
  protected readonly notFound = signal(false);
  protected readonly usedCount = signal(0);
  protected readonly errors = signal<string[]>([]);
  protected readonly busy = signal(false);

  protected readonly form = this.fb.group({
    code: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(40), Validators.pattern(/^[A-Za-z0-9_-]+$/)]],
    percent: [10, [Validators.required, Validators.min(1), Validators.max(100), wholeNumber]],
    minOrderValue: [0, [Validators.required, Validators.min(0)]],
    expiresAt: [''],
    maxUses: [null as number | null, [Validators.min(1), wholeNumber]],
    isActive: [true],
  });

  constructor() {
    if (this.codeId === null) return;

    this.api.bonusCode(this.codeId).subscribe({
      next: code => {
        this.form.patchValue({
          code: code.code,
          percent: code.percent,
          minOrderValue: code.minOrderValue,
          expiresAt: code.expiresAt ? code.expiresAt.slice(0, 10) : '',
          maxUses: code.maxUses,
          isActive: code.isActive,
        });
        this.usedCount.set(code.usedCount);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        if (isNotFound(err)) this.notFound.set(true);
        else this.errors.set(extractErrors(err));
        this.loading.set(false);
      },
    });
  }

  protected error(field: Field): string | null {
    return messageFor(this.form.controls[field], MESSAGES[field]);
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const v = this.form.getRawValue();
    const request: BonusCodeRequest = {
      code: v.code.trim(),
      percent: Number(v.percent),
      minOrderValue: Number(v.minOrderValue),
      expiresAt: v.expiresAt ? v.expiresAt : null,
      maxUses: v.maxUses === null || String(v.maxUses) === '' ? null : Number(v.maxUses),
      isActive: v.isActive,
    };

    this.busy.set(true);
    this.errors.set([]);

    const call = this.codeId === null ? this.api.createBonusCode(request) : this.api.updateBonusCode(this.codeId, request);
    call.subscribe({
      next: () => {
        this.flash.set(this.isEdit ? 'Bonus code updated!' : 'Bonus code created!');
        void this.router.navigate(['/admin/bonus-codes']);
      },
      error: (err: unknown) => {
        this.errors.set(extractErrors(err));
        this.busy.set(false);
      },
    });
  }
}
