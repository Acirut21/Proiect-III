import { DecimalPipe } from '@angular/common';
import { Component, DestroyRef, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { AbstractControl, NonNullableFormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { catchError, combineLatest, of, switchMap } from 'rxjs';
import { AuthService } from '../../core/auth.service';
import { CartApi } from '../../core/cart-api';
import { CartSummary, DeliveryMethodName } from '../../core/cart.models';
import { CartService } from '../../core/cart.service';
import { Flash } from '../../core/flash';
import { messageFor, notBlank } from '../../core/form-helpers';
import { extractErrors } from '../../core/http-errors';
import { OrdersApi } from '../../core/orders-api';
import { CheckoutRequest, PaymentMethodName } from '../../core/orders.models';

type Field = 'fullName' | 'address' | 'phone' | 'cardNumber' | 'cardExpiry' | 'cardCvv';

const MESSAGES: Record<Field, Record<string, string>> = {
  fullName: { required: 'Full name is required.', minlength: 'Full name must be at least 2 characters.' },
  address: { required: 'Address is required for courier delivery.' },
  phone: { required: 'Phone is required.', pattern: 'Please enter a valid phone number.' },
  cardNumber: { required: 'Card number is required.', card: 'Card number is not valid.' },
  cardExpiry: { required: 'Expiry date is required.', expiry: 'Use a future date as MM/YY.' },
  cardCvv: { required: 'Security code is required.', pattern: 'Security code must have 3 or 4 digits.' },
};

const DELIVERY_LABELS: Record<DeliveryMethodName, string> = { Courier: 'Courier', StorePickup: 'Store pickup' };

const v0 = (value: string): string => value.trim();

/** Cifrele unui numar de card (spatiile si liniutele sunt ignorate). */
const digitsOf = (value: unknown): string => String(value ?? '').replace(/\D/g, '');

/** Verificarea Luhn, aceeasi ca pe server. */
const cardNumber = (control: AbstractControl): ValidationErrors | null => {
  const digits = digitsOf(control.value);
  if (digits.length === 0) return null;
  if (digits.length < 13 || digits.length > 19) return { card: true };
  let sum = 0;
  let double = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = Number(digits[i]);
    if (double) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    double = !double;
  }
  return sum % 10 === 0 ? null : { card: true };
};

/** MM/YY sau MM/YYYY, valabil pana la sfarsitul lunii inscrise. */
const cardExpiry = (control: AbstractControl): ValidationErrors | null => {
  const value = String(control.value ?? '').trim();
  if (value.length === 0) return null;
  const match = /^(\d{1,2})\/(\d{2}|\d{4})$/.exec(value);
  if (!match) return { expiry: true };
  const month = Number(match[1]);
  const year = match[2].length === 2 ? 2000 + Number(match[2]) : Number(match[2]);
  if (month < 1 || month > 12) return { expiry: true };
  const now = new Date();
  const thisMonth = now.getFullYear() * 12 + now.getMonth();
  return year * 12 + (month - 1) >= thisMonth ? null : { expiry: true };
};

/** Finalizarea comenzii: date de livrare, plata simulata, cod bonus si sumarul calculat de server. */
@Component({
  selector: 'app-checkout',
  imports: [ReactiveFormsModule, RouterLink, DecimalPipe],
  templateUrl: './checkout.html',
})
export class Checkout {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly api = inject(CartApi);
  private readonly ordersApi = inject(OrdersApi);
  private readonly router = inject(Router);
  private readonly flash = inject(Flash);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly cart = inject(CartService);
  private readonly auth = inject(AuthService);

  protected readonly summary = signal<CartSummary | null>(null);
  protected readonly loaded = signal(false);
  protected readonly errors = signal<string[]>([]);
  protected readonly busy = signal(false);
  /** Semnal (nu citire directa din formular) ca sablonul sa se actualizeze la schimbarea platii. */
  protected readonly payingByCard = signal(true);
  protected readonly chosenMethod = signal<DeliveryMethodName | null>(null);
  /** Codul trimis spre verificare (dupa apasarea butonului Apply). */
  protected readonly appliedInput = signal<string | null>(null);

  protected readonly form = this.fb.group({
    fullName: ['', [notBlank, Validators.minLength(2)]],
    address: [this.auth.user()?.address ?? ''],
    phone: ['', [Validators.required, Validators.pattern(/^\+?[0-9 .\-()]{7,20}$/)]],
    paymentMethod: ['Card' as PaymentMethodName],
    cardNumber: ['', [Validators.required, cardNumber]],
    cardExpiry: ['', [Validators.required, cardExpiry]],
    cardCvv: ['', [Validators.required, Validators.pattern(/^\d{3,4}$/)]],
    bonusCode: [''],
  });

  constructor() {
    combineLatest([toObservable(this.cart.items), toObservable(this.chosenMethod), toObservable(this.appliedInput)])
      .pipe(
        switchMap(([items, method, bonus]) => {
          if (items.length === 0) return of(null);
          return this.api.summary(items, method, bonus).pipe(
            catchError((err: unknown) => {
              this.errors.set(extractErrors(err));
              return of(null);
            }),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(result => {
        this.summary.set(result);
        this.loaded.set(true);
        if (result) this.cart.removeMany(result.removedProductIds);
      });

    // Adresa e obligatorie doar la livrarea cu curierul
    effect(() => {
      const address = this.form.controls.address;
      if (this.summary()?.deliveryMethod === 'Courier') address.setValidators([notBlank]);
      else address.clearValidators();
      address.updateValueAndValidity({ emitEvent: false });
    });

    // Campurile cardului se cer doar la plata cu cardul
    this.form.controls.paymentMethod.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(method => {
        this.payingByCard.set(method === 'Card');
        this.syncCardValidators();
      });
  }

  protected label(method: DeliveryMethodName): string {
    return DELIVERY_LABELS[method];
  }

  protected error(field: Field): string | null {
    return messageFor(this.form.controls[field], MESSAGES[field]);
  }

  protected applyBonus(): void {
    const code = this.form.controls.bonusCode.value.trim();
    this.appliedInput.set(code.length > 0 ? code : null);
  }

  protected removeBonus(): void {
    this.form.controls.bonusCode.setValue('');
    this.appliedInput.set(null);
  }

  protected submit(): void {
    const summary = this.summary();
    if (!summary || this.busy()) return;

    const card = this.payingByCard();
    this.syncCardValidators();
    const fieldsToCheck: Field[] = ['fullName', 'address', 'phone', ...(card ? (['cardNumber', 'cardExpiry', 'cardCvv'] as Field[]) : [])];
    const invalid = fieldsToCheck.filter(f => this.form.controls[f].invalid);
    if (invalid.length > 0) {
      fieldsToCheck.forEach(f => this.form.controls[f].markAsTouched());
      return;
    }
    if (!summary.canCheckout || summary.deliveryMethod === null) return;

    const typedCode = v0(this.form.controls.bonusCode.value);
    if (typedCode.length > 0 && summary.bonusCode !== typedCode.toUpperCase()) {
      this.errors.set(['Please apply a valid bonus code or clear the field.']);
      return;
    }

    const v = this.form.getRawValue();
    const request: CheckoutRequest = {
      items: this.cart.items().map(i => ({ productId: i.productId, quantity: i.quantity })),
      deliveryMethod: summary.deliveryMethod,
      bonusCode: summary.bonusCode,
      fullName: v.fullName.trim(),
      address: summary.deliveryMethod === 'Courier' ? v.address.trim() || null : null,
      phone: v.phone.trim(),
      paymentMethod: v.paymentMethod,
      cardNumber: card ? v.cardNumber : null,
      cardExpiry: card ? v.cardExpiry : null,
      cardCvv: card ? v.cardCvv : null,
    };

    this.busy.set(true);
    this.errors.set([]);
    this.ordersApi.place(request).subscribe({
      next: order => {
        this.flash.set('Your order has been placed successfully!');
        void this.router.navigate(['/orders', order.id]).then(() => this.cart.clear());
      },
      error: (err: unknown) => {
        this.errors.set(extractErrors(err));
        this.busy.set(false);
        // Stocul sau codul s-au putut schimba: reimprospatam sumarul
        this.cart.items.update(items => [...items]);
      },
    });
  }

  private syncCardValidators(): void {
    const card = this.payingByCard();
    for (const name of ['cardNumber', 'cardExpiry', 'cardCvv'] as const) {
      const control = this.form.controls[name];
      if (card) control.enable({ emitEvent: false });
      else control.disable({ emitEvent: false });
    }
  }
}
