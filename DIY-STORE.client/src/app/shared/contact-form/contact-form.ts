import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { messageFor, notBlank } from '../../core/form-helpers';
import { extractErrors } from '../../core/http-errors';
import { SupportApi } from '../../core/support-api';

type Field = 'name' | 'email' | 'subject' | 'message';

const MESSAGES: Record<Field, Record<string, string>> = {
  name: {
    required: 'Full name is required.',
    minlength: 'Name must be between 2 and 100 characters.',
    maxlength: 'Name must be between 2 and 100 characters.',
  },
  email: {
    required: 'Email is required.',
    email: 'Please enter a valid email address.',
    maxlength: 'Email cannot exceed 254 characters.',
  },
  subject: {
    required: 'Subject is required.',
    minlength: 'Subject must be between 2 and 200 characters.',
    maxlength: 'Subject must be between 2 and 200 characters.',
  },
  message: {
    required: 'Message is required.',
    minlength: 'Message must be between 10 and 2000 characters.',
    maxlength: 'Message must be between 10 and 2000 characters.',
  },
};

/** Formularul "Send us a message", folosit pe paginile Customer support si Contact; mesajul se salveaza pe server. */
@Component({
  selector: 'app-contact-form',
  imports: [ReactiveFormsModule],
  templateUrl: './contact-form.html',
})
export class ContactForm {
  private readonly api = inject(SupportApi);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly success = signal<string | null>(null);
  protected readonly errors = signal<string[]>([]);
  protected readonly busy = signal(false);

  protected readonly form = this.fb.group({
    name: ['', [notBlank, Validators.minLength(2), Validators.maxLength(100)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(254)]],
    subject: ['', [notBlank, Validators.minLength(2), Validators.maxLength(200)]],
    message: ['', [notBlank, Validators.minLength(10), Validators.maxLength(2000)]],
  });

  protected error(field: Field): string | null {
    return messageFor(this.form.controls[field], MESSAGES[field]);
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.busy.set(true);
    this.errors.set([]);
    this.success.set(null);

    this.api.send(this.form.getRawValue()).subscribe({
      next: result => {
        this.success.set(`Thank you, ${result.name}! Your message has been sent.`);
        this.form.reset();
        this.busy.set(false);
      },
      error: (err: unknown) => {
        this.errors.set(extractErrors(err));
        this.busy.set(false);
      },
    });
  }
}
