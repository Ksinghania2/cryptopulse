import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="not-found">
      <div class="nf-code">404</div>
      <h1>Page not found</h1>
      <p>The page you are looking for does not exist or has moved.</p>
      <a class="btn btn-primary" routerLink="/">Back to overview</a>
    </div>
  `,
  styles: [`
    .not-found {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      min-height: 60vh;
      gap: 12px;
      text-align: center;
      padding: 24px;
      color: var(--text);
    }
    .nf-code {
      font-size: 5rem;
      font-weight: 800;
      color: var(--accent);
      font-variant-numeric: tabular-nums;
      line-height: 1;
    }
    .not-found h1 { margin: 0; font-size: 1.6rem; }
    .not-found p { margin: 0 0 8px; color: var(--text-muted); }
  `]
})
export class NotFoundComponent {}