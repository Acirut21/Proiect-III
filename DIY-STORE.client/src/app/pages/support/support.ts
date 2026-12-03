import { Component, signal } from '@angular/core';
import { ContactForm } from '../../shared/contact-form/contact-form';

/** Customer support: formularul de mesaj si intrebarile frecvente. */
@Component({
  selector: 'app-support',
  imports: [ContactForm],
  templateUrl: './support.html',
})
export class Support {
  /** Intrebarea deschisa (una singura, ca la acordeonul din aplicatia veche). */
  protected readonly open = signal<number | null>(null);

  protected toggle(index: number): void {
    this.open.update(current => (current === index ? null : index));
  }

  protected readonly faq = [
    {
      question: 'How do I place an order?',
      answer:
        'Add the products you want to the cart, open the cart and continue to checkout. You need to be logged in to place an order; you will choose the delivery method and how you pay.',
    },
    {
      question: 'What payment methods are accepted?',
      answer: 'You can pay by card or in cash on delivery (or at the store, for store pickup).',
    },
    {
      question: 'Can I return a product?',
      answer:
        'Yes. Products can be returned within 14 days of delivery, as long as they are unused and in their original packaging. Contact us using the form on this page.',
    },
  ];
}
