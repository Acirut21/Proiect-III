import { Component } from '@angular/core';

@Component({
  selector: 'app-about',
  templateUrl: './about.html',
})
export class About {
  protected readonly history = [
    { title: '2005 - Foundation', text: 'DIY Store was founded with the vision of making quality tools accessible to every home and workshop.' },
    { title: '2010 - Expansion', text: 'Expanded our product range and opened additional retail stores across the country, reaching more customers than ever before.' },
    { title: '2018 - E-commerce Launch', text: 'Launched our online store to provide convenient shopping from anywhere, with fast delivery and secure payments.' },
    { title: '2023 - Innovation & Growth', text: 'Introduced new exclusive brands, smart tools, and enhanced customer service to continue being the market leader.' },
  ];
}
