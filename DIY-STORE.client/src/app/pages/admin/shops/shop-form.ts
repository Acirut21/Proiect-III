import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Flash } from '../../../core/flash';
import { isNotFound, messageFor, notBlank } from '../../../core/form-helpers';
import { extractErrors } from '../../../core/http-errors';
import { ShopsApi } from '../../../core/shops-api';
import { Shop } from '../../../core/shops.models';
import { ImageInput } from '../../../shared/image-input/image-input';

type Field = 'city' | 'address' | 'hours' | 'phone' | 'email';

const MESSAGES: Record<Field, Record<string, string>> = {
  city: {
    required: 'City is required.',
    minlength: 'City must be between 2 and 100 characters.',
    maxlength: 'City must be between 2 and 100 characters.',
  },
  address: {
    required: 'Address is required.',
    minlength: 'Address must be between 5 and 200 characters.',
    maxlength: 'Address must be between 5 and 200 characters.',
  },
  hours: {
    required: 'Working hours are required.',
    maxlength: 'Hours cannot exceed 100 characters.',
  },
  phone: {
    required: 'Phone number is required.',
    pattern: 'Please enter a valid phone number.',
  },
  email: {
    required: 'Email is required.',
    email: 'Please enter a valid email address.',
    maxlength: 'Email cannot exceed 150 characters.',
  },
};

/** Adaugare / editare magazin (aceeasi pagina, dupa prezenta lui :id in ruta). */
@Component({
  selector: 'app-shop-form',
  imports: [ReactiveFormsModule, RouterLink, ImageInput],
  templateUrl: './shop-form.html',
})
export class ShopForm {
  private readonly api = inject(ShopsApi);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly flash = inject(Flash);

  private readonly shopId = Number(this.route.snapshot.paramMap.get('id')) || null;

  protected readonly isEdit = this.shopId !== null;
  protected readonly current = signal<Shop | null>(null);
  protected readonly loading = signal(this.shopId !== null);
  protected readonly notFound = signal(false);
  protected readonly errors = signal<string[]>([]);
  protected readonly busy = signal(false);

  private imageFile: File | null = null;

  protected readonly form = this.fb.group({
    city: ['', [notBlank, Validators.minLength(2), Validators.maxLength(100)]],
    address: ['', [notBlank, Validators.minLength(5), Validators.maxLength(200)]],
    hours: ['', [notBlank, Validators.maxLength(100)]],
    phone: ['', [Validators.required, Validators.pattern(/^[\d\s+\-()]{7,20}$/)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(150)]],
  });

  constructor() {
    if (this.shopId === null) return;

    this.api.adminGet(this.shopId).subscribe({
      next: shop => {
        this.current.set(shop);
        this.form.patchValue(shop);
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

  protected onImageChange(file: File | null): void {
    this.imageFile = file;
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const value = this.form.getRawValue();
    const data = new FormData();
    data.append('City', value.city.trim());
    data.append('Address', value.address.trim());
    data.append('Hours', value.hours.trim());
    data.append('Phone', value.phone.trim());
    data.append('Email', value.email.trim());
    if (this.imageFile) data.append('Image', this.imageFile);

    this.busy.set(true);
    this.errors.set([]);

    const request = this.shopId === null ? this.api.create(data) : this.api.update(this.shopId, data);

    request.subscribe({
      next: saved => {
        this.flash.set(`Shop in ${saved.city} ${this.isEdit ? 'updated' : 'added'} successfully!`);
        void this.router.navigate(['/shops']);
      },
      error: (err: unknown) => {
        this.errors.set(extractErrors(err));
        this.busy.set(false);
      },
    });
  }
}
