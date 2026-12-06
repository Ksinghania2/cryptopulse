import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-state-message',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="state-message" [class.loading]="type === 'loading'" [class.error]="type === 'error'" [class.empty]="type === 'empty'">
      <ng-content></ng-content>
    </div>
  `,
  styles: [`
    .state-message {
      padding: 20px;
      border-radius: 9px;
      text-align: center;
      color: var(--text-muted);
      font-size: .88rem;
    }
    .state-message.loading { background-color: var(--surface); }
    .state-message.error { background-color: rgba(237, 141, 130, .15); color: var(--down); }
  `]
})
export class StateMessageComponent {
  @Input() type: 'loading' | 'error' | 'empty' = 'loading';
}
