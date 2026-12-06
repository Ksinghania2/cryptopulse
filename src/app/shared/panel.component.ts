import { Component, OnInit, Input } from '@angular/core';

@Component({
  selector: 'app-panel',
  standalone: true,
  imports: [],
  template: `\n  <div class="panel">\n    <ng-content select="[panel-heading]"></ng-content>\n    <ng-content></ng-content>\n  </div>\n  `,
  styles: [`\n    .panel {\n      min-width: 0;\n      padding: 20px;\n      border: 1px solid var(--border);\n      border-radius: 12px;\n      background: linear-gradient(145deg, #191e1c, #151918);\n    }\n    .panel-heading {\n      display: flex;\n      align-items: center;\n      justify-content: space-between;\n      margin-bottom: 12px;\n    }\n    .panel-heading .kicker {\n      margin-bottom: 5px;\n      color: var(--muted);\n      font-size: .58rem;\n    }\n    .panel-heading h2 {\n      margin: 0;\n      color: var(--text);\n      font-size: 1rem;\n      font-weight: 650;\n    }\n    .panel-heading > a {\n      flex: 0 0 auto;\n      color: var(--muted);\n      font-size: .67rem;\n      text-decoration: none;\n    }\n    .panel-heading > a:hover {\n      color: var(--accent);\n    }\n  `],
})
export class PanelComponent implements OnInit {
  ngOnInit() {}
}