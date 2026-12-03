import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Flash } from '../../../core/flash';
import { extractErrors } from '../../../core/http-errors';
import { SupportApi } from '../../../core/support-api';
import { MessageSummary } from '../../../core/support.models';

@Component({
  selector: 'app-message-list',
  imports: [RouterLink, DatePipe],
  templateUrl: './message-list.html',
})
export class MessageList {
  private readonly api = inject(SupportApi);
  private readonly flash = inject(Flash);

  protected readonly messages = signal<MessageSummary[] | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly success = signal<string | null>(this.flash.consume());

  constructor() {
    this.api.messages().subscribe({
      next: list => this.messages.set(list),
      error: (err: unknown) => this.error.set(extractErrors(err)[0]),
    });
  }

  protected remove(message: MessageSummary): void {
    if (!confirm(`Delete the message "${message.subject}"?`)) return;

    this.api.delete(message.id).subscribe({
      next: () => {
        this.messages.update(list => (list ?? []).filter(m => m.id !== message.id));
        this.success.set('Message deleted!');
      },
      error: (err: unknown) => this.error.set(extractErrors(err)[0]),
    });
  }
}
