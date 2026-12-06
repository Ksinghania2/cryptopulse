import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-panel',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="panel">
      <div class="panel-heading" *ngIf="kicker || title">
        <div>
          <p *ngIf="kicker" class="kicker">{{ kicker }}</p>
          <h2 *ngIf="title">{{ title }}</h2>
        </div>
        <ng-content select="[panel-heading]"></ng-content>
      </div>
      <ng-content></ng-content>
    </div>
  `,
  styles: [`
    .panel {
      min-width: 0;
      padding: 20px;
      border: 1px solid var(--border);
      border-radius: 12px;
      background: linear-gradient(145deg, #191e1c, #151918);
    }
    .panel-heading {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 12px;
    }
    .panel-heading .kicker {
      margin-bottom: 5px;
      color: var(--muted);
      font-size: .58rem;
    }
    .panel-heading h2 {
      margin: 0;
      color: var(--text);
      font-size: 1rem;
      font-weight: 650;
    }
    .panel-heading > a {
      flex: 0 0 auto;
      color: var(--muted);
      font-size: .67rem;
      text-decoration: none;
    }
    .panel-heading > a:hover {
      color: var(--accent);
    }
  `]
})
export class PanelComponent {
  @Input() kicker = '';
  @Input() title = '';
}
