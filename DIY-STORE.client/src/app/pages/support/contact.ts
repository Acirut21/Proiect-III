import { Component } from '@angular/core';
import { ContactForm } from '../../shared/contact-form/contact-form';

/** Contact Us: datele sediului si acelasi formular (mesajul se salveaza si ajunge la administrator). */
@Component({
  selector: 'app-contact',
  imports: [ContactForm],
  templateUrl: './contact.html',
})
export class Contact {}
