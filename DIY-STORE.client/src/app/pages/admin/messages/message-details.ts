import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Flash } from '../../../core/flash';
import { isNotFound } from '../../../core/form-helpers';
import { extractErrors } from '../../../core/http-errors';
import { SupportApi } from '../../../core/support-api';
import { MessageDetail } from '../../../core/support.models';

@Component({
  selector: 'app-message-details',
  imports: [RouterLink, DatePipe],
  templateUrl: './message-details.html',
})
export class MessageDetails {
  private readonly api = inject(SupportApi);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly flash = inject(Flash);

  private readonly id = Number(this.route.snapshot.paramMap.get('id'));

  protected readonly message = signal<MessageDetail | null>(null);
  protected readonly notFound = signal(false);
  protected readonly error = signal<string | null>(null);

  constructor() {
    this.api.message(this.id).subscribe({
      next: m => this.message.set(m),
      error: (err: unknown) => {
        if (isNotFound(err)) this.notFound.set(true);
        else this.error.set(extractErrors(err)[0]);
      },
    });
  }

  protected remove(): void {
    if (!confirm('Delete this message?')) return;

    this.api.delete(this.id).subscribe({
      next: () => {
        this.flash.set('Message deleted!');
        void this.router.navigate(['/admin/messages']);
      },
      error: (err: unknown) => this.error.set(extractErrors(err)[0]),
    });
  }

  protected replyLink(m: MessageDetail): string {
    return `mailto:${m.email}?subject=${encodeURIComponent('Re: ' + m.subject)}`;
  }
}
