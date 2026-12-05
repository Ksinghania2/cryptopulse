import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { MarketService } from './market.service';

describe('MarketService', () => {
  let service: MarketService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(MarketService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('getPredictions should GET /api/markets', () => {
    service.getPredictions().subscribe();
    const req = httpMock.expectOne('http://localhost:8081/api/markets');
    expect(req.request.method).toBe('GET');
    req.flush([]);
  });

  it('getLivePrices should consume the backend prices event stream', () => {
    let receivePrices: EventListenerOrEventListenerObject | undefined;
    const close = jasmine.createSpy('close');
    const eventSource = {
      addEventListener: (_type: string, listener: EventListenerOrEventListenerObject) => { receivePrices = listener; },
      close,
      onerror: null
    } as unknown as EventSource;
    spyOn(window, 'EventSource').and.returnValue(eventSource);
    const received: unknown[] = [];

    const subscription = service.getLivePrices().subscribe(prices => received.push(prices));
    const streamEvent = new MessageEvent('prices', {
      data: JSON.stringify([{ symbol: 'BTC', price: '65000.00', change: '1.25', up: true }])
    });
    if (typeof receivePrices === 'function') receivePrices(streamEvent);
    else receivePrices?.handleEvent(streamEvent);

    expect(window.EventSource).toHaveBeenCalledWith('http://localhost:8081/api/prices/stream');
    expect(received).toEqual([[{ symbol: 'BTC', price: '65000.00', change: '1.25', up: true }]]);
    subscription.unsubscribe();
    expect(close).toHaveBeenCalled();
  });
});
