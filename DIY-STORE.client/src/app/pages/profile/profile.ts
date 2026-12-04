import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Observable } from 'rxjs';
import { UserInfo } from '../../core/auth.models';
import { AuthService } from '../../core/auth.service';
import { RouterLink } from '@angular/router';
import { notBlank } from '../../core/form-helpers';
import { extractErrors } from '../../core/http-errors';
import { ProfileApi } from '../../core/profile-api';
import { Avatar } from '../../shared/avatar/avatar';
import { PictureCropper } from '../../shared/picture-cropper/picture-cropper';

type Section = 'picture' | 'username' | 'email' | 'address' | 'password';

/** Contul meu: bara laterala cu navigare si sectiuni de editare care se deschid pe rand. */
@Component({
  selector: 'app-profile',
  imports: [ReactiveFormsModule, RouterLink, Avatar, PictureCropper],
  templateUrl: './profile.html',
})
export class Profile {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly api = inject(ProfileApi);
  protected readonly auth = inject(AuthService);

  protected readonly open = signal<Section | null>(null);
  protected readonly success = signal<string | null>(null);
  protected readonly errors = signal<string[]>([]);
  protected readonly busy = signal(false);
  /** Fisierul ales pentru poza, in curs de decupare. */
  protected readonly picking = signal<File | null>(null);

  protected readonly usernameForm = this.fb.group({
    username: [this.auth.user()?.username ?? '', [notBlank, Validators.maxLength(100)]],
  });
  protected readonly emailForm = this.fb.group({
    email: [this.auth.user()?.email ?? '', [Validators.required, Validators.email, Validators.maxLength(256)]],
  });
  protected readonly addressForm = this.fb.group({
    address: [this.auth.user()?.address ?? '', [notBlank, Validators.maxLength(500)]],
  });
  protected readonly passwordForm = this.fb.group({
    currentPassword: [''],
    newPassword: [''],
    confirmPassword: [''],
  });

  protected toggle(section: Section): void {
    this.open.set(this.open() === section ? null : section);
    this.errors.set([]);
    this.picking.set(null);
  }

  protected saveUsername(): void {
    if (this.usernameForm.invalid) return this.usernameForm.markAllAsTouched();
    this.run(this.api.username(this.usernameForm.getRawValue().username.trim()), 'Username updated.');
  }

  protected saveEmail(): void {
    if (this.emailForm.invalid) return this.emailForm.markAllAsTouched();
    this.run(this.api.email(this.emailForm.getRawValue().email.trim()), 'Email updated.');
  }

  protected saveAddress(): void {
    if (this.addressForm.invalid) return this.addressForm.markAllAsTouched();
    this.run(this.api.address(this.addressForm.getRawValue().address.trim()), 'Address updated.');
  }

  protected savePassword(): void {
    const value = this.passwordForm.getRawValue();
    if (!value.currentPassword) return this.fail('Current password is required to set a new password.');
    if (!value.newPassword) return this.fail('New password is required.');
    if (value.newPassword !== value.confirmPassword) return this.fail('New passwords do not match.');

    this.run(this.api.password(value), 'Password updated.', () => this.passwordForm.reset());
  }

  protected onPick(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.item(0) ?? null;
    input.value = '';
    if (!file) return;

    if (!/\.(jpe?g|png|gif|webp)$/i.test(file.name)) {
      this.fail('Invalid image file. Allowed: jpg, jpeg, png, gif, webp.');
      return;
    }
    this.errors.set([]);
    this.picking.set(file);
  }

  protected savePicture(file: File): void {
    this.run(this.api.picture(file), 'Profile picture updated.', () => this.picking.set(null));
  }

  protected removePicture(): void {
    this.run(this.api.removePicture(), 'Profile picture removed.');
  }

  protected logout(): void {
    this.auth.logout();
  }

  private fail(message: string): void {
    this.success.set(null);
    this.errors.set([message]);
  }

  private run(request: Observable<UserInfo>, message: string, after?: () => void): void {
    this.busy.set(true);
    this.errors.set([]);
    this.success.set(null);

    request.subscribe({
      next: user => {
        this.success.set(message);
        this.open.set(null);
        this.usernameForm.reset({ username: user.username });
        this.emailForm.reset({ email: user.email });
        this.addressForm.reset({ address: user.address });
        after?.();
        this.busy.set(false);
      },
      error: (err: unknown) => {
        this.errors.set(extractErrors(err));
        this.busy.set(false);
      },
    });
  }
}
