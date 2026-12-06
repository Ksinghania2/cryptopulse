import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, firstValueFrom } from 'rxjs';
import { environment } from '../environments/environment';

declare global {
  interface Window {
    ethereum: any;
  }
}

interface Ethers {
  BrowserProvider: new (provider: unknown) => {
    getSigner: () => { signMessage: (message: string) => Promise<string> };
    getBalance: (address: string) => Promise<bigint>;
  };
  formatEther: (wei: bigint) => string;
}

@Injectable({
  providedIn: 'root'
})
export class Web3Service {
  private readonly javaUrl = environment.javaUrl;
  private authToken = '';
  private userAccount = new BehaviorSubject({ isConnected: false, isVerified: false, address: '', balance: '0', error: '' });
  user$ = this.userAccount.asObservable();

  constructor(private http: HttpClient) {
    if (typeof window !== 'undefined' && typeof window.ethereum !== 'undefined') {
      window.ethereum.on('accountsChanged', (accounts: string[]) => {
        void this.logout(false);
        if (!accounts || accounts.length === 0) {
          this.userAccount.next({ isConnected: false, isVerified: false, address: '', balance: '0', error: '' });
        } else {
          void this.refreshAccount(accounts[0]);
        }
      });

      window.ethereum.on('chainChanged', () => {
        void this.logout(false);
        window.location.reload();
      });

      window.ethereum.on('disconnect', () => {
        void this.logout(false);
        this.userAccount.next({ isConnected: false, isVerified: false, address: '', balance: '0', error: '' });
      });
    }
  }

  async connectWallet() {
    if (this.userAccount.value.isVerified) {
      await this.logout();
      return;
    }
    if (typeof window.ethereum !== 'undefined') {
      try {
        const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
        const address = accounts[0] as string;
        const ethers = await this.loadEthers();
        const provider = new ethers.BrowserProvider(window.ethereum);
        const signer = await provider.getSigner();
        const challenge = await firstValueFrom(this.http.post<{ message: string }>(`${this.javaUrl}/auth/challenge`, { address }));
        const signature = await signer.signMessage(challenge.message);
        const session = await firstValueFrom(this.http.post<{ token: string; address: string }>(`${this.javaUrl}/auth/verify`, { address, signature }));
        if (session.address.toLowerCase() !== address.toLowerCase()) {
          throw new Error('Verified address did not match the connected wallet.');
        }
        this.authToken = session.token;
        await this.refreshAccount(address, true);
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Wallet verification failed.';
        this.userAccount.next({ ...this.userAccount.value, error: message });
      }
    } else {
      this.userAccount.next({ ...this.userAccount.value, error: 'No compatible EVM wallet was detected.' });
    }
  }

  private async refreshAccount(address: string, isVerified = false) {
    try {
      const ethers = await this.loadEthers();
      const provider = new ethers.BrowserProvider(window.ethereum);
      const balanceRaw = await provider.getBalance(address);
      const balance = ethers.formatEther(balanceRaw);

      this.userAccount.next({
        isConnected: true,
        isVerified,
        address,
        balance: Number.parseFloat(balance).toFixed(4),
        error: ''
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Wallet balance could not be loaded.';
      this.userAccount.next({ ...this.userAccount.value, error: message });
    }
  }

  private async logout(revoke = true) {
    const token = this.authToken;
    this.authToken = '';
    if (revoke && token) {
      try {
        await firstValueFrom(this.http.post(`${this.javaUrl}/auth/logout`, {}, {
          headers: { Authorization: `Bearer ${token}` }
        }));
      } catch {
      }
    }
    this.userAccount.next({ ...this.userAccount.value, isVerified: false, error: '' });
  }

  private async loadEthers(): Promise<Ethers> {
    const module = await import('ethers');
    return module.ethers as Ethers;
  }

  getAuthToken(): string {
    return this.authToken;
  }
}
