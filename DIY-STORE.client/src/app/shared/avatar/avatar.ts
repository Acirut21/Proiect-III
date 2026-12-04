import { Component, computed, input } from '@angular/core';

/** Poza de profil rotunda; fara poza arata prima litera a numelui. */
@Component({
  selector: 'app-avatar',
  template: `
    @if (path()) {
      <img [src]="'/images/' + path()" [alt]="name()" class="rounded-circle object-fit-cover"
           [style.width.px]="size()" [style.height.px]="size()">
    } @else {
      <span class="rounded-circle bg-warning text-dark fw-bold d-inline-flex align-items-center justify-content-center"
            [style.width.px]="size()" [style.height.px]="size()" [style.font-size.px]="size() * 0.45"
            data-testid="avatar-initial">{{ initial() }}</span>
    }
  `,
})
export class Avatar {
  readonly path = input<string | null | undefined>(null);
  readonly name = input('');
  readonly size = input(32);

  protected readonly initial = computed(() => (this.name().trim().charAt(0) || '?').toUpperCase());
}
