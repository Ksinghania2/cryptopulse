import { Component, OnInit, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-state-message',
  standalone: true,
  imports: [CommonModule],
  template: `\n  <div class="state-message" [class.loading]="type === 'loading'" [class.error]="type === 'error'">\n    <ng-content *ngIf="type === 'loading'"></ng-content>\n    <ng-content *ngIf="type === 'error'"></ng-content>\n    <ng-content *ngIf="type === 'empty'"></ng-content>\n  </div>\n  `,
  styles: [`\n    .state-message {\n      padding: 20px;\n      border-radius: 9px;\n      text-align: center;\n      color: var(--muted);\n      font-size: .88rem;\n    }\n    .state-message.loading {\n      background-color: var(--surface);\n    }\n    .state-message.error {\n      background-color: rgba(237, 141, 130, .15);\n      color: var(--down);\n    }\n  `],
})
export class StateMessageComponent implements OnInit {
  @Input() type: 'loading' | 'error' | 'empty' = 'loading';

  ngOnInit() {}
}