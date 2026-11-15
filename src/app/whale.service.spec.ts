import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';

import { WhaleService } from './whale.service';

describe('WhaleService', () => {
  let service: WhaleService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient()]
    });
    service = TestBed.inject(WhaleService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
