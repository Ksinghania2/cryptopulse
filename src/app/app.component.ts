import { Component, DestroyRef, inject } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Web3Service } from './web3.service';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive, FormsModule],
  templateUrl: './app-shell.component.html',
  styleUrl: './app.component.scss'
})
export class AppComponent {
  web3Service = inject(Web3Service);
  router = inject(Router);
  private destroyRef = inject(DestroyRef);
  user = { isConnected: false, isVerified: false, address: '', balance: '0', error: '' };
  searchQuery = '';

  constructor() {
    this.web3Service.user$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(u => { if (u) this.user = u; });
  }

  connectWallet() { this.web3Service.connectWallet(); }

  onSearch() {
    if (this.searchQuery.trim()) {
      this.router.navigate(['/search'], { queryParams: { q: this.searchQuery.trim() } });
    }
  }
}
