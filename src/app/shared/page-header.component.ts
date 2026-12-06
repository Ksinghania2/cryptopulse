import { Component, OnInit } from '@angular/core';

@Component({
  selector: 'app-page-header',
  standalone: true,
  imports: [],
  template: `\n  <div class="page-header">\n    <div>\n      <p class="kicker">{{ kicker }}</p>\n      <h1>{{ title }}</h1>\n    </div>\n    <ng-content></ng-content>\n  </div>\n  `,
  styles: [`\n    .page-header {\n      margin-bottom: 24px;\n    }\n    .page-header h1 {\n      margin: 0;\n      font-size: 1.5rem;\n      font-weight: 600;\n    }\n    .page-header .kicker {\n      color: var(--muted);\n      font-size: .65rem;\n      font-weight: 700;\n      letter-spacing: .1em;\n      text-transform: uppercase;\n    }\n  `],
})
export class PageHeaderComponent implements OnInit {
  kicker = '';
  title = '';

  ngOnInit() {}
}