import { ChangeDetectorRef, Component, OnDestroy, OnInit } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { EMPTY, Subscription, catchError, forkJoin, switchMap, timer } from 'rxjs';
import { Device, DevicesApiService, EnergyResponse, UsageApiService } from '../core/api/api.services';
import { environment } from '../../environments/environment';

type Period = 'day' | 'week';
interface Bar { label: string; kwh: number; }
interface Share { id: string; name: string; kwh: number; pct: number; }

const HOUR = 3_600_000;

@Component({ selector: 'app-usage', standalone: true, imports: [DecimalPipe], template: `
 <div class="page-heading"><div><span class="eyebrow">UNDERSTAND YOUR FOOTPRINT</span><h1>Power usage</h1><p>Energy measured by telemetry-service, refreshed every 30 seconds.</p></div>
 <div><button [class.primary-button]="period === 'day'" [class.select-button]="period !== 'day'" (click)="setPeriod('day')">Today</button> <button [class.primary-button]="period === 'week'" [class.select-button]="period !== 'week'" (click)="setPeriod('week')">This week</button></div></div>
 @if (error) { <p class="muted">{{ error }}</p> }
 <div class="metric-grid three"><div class="metric-card"><span class="metric-label">{{ period === 'day' ? 'ENERGY TODAY' : 'ENERGY THIS WEEK' }}</span><b>{{ total | number: '1.2-2' }} <small>kWh</small></b><small>All devices together</small></div><div class="metric-card"><span class="metric-label">{{ period === 'day' ? 'AVERAGE PER HOUR' : 'AVERAGE PER DAY' }}</span><b>{{ average | number: '1.2-2' }} <small>kWh</small></b><small>Over the whole {{ period === 'day' ? 'day' : 'week' }}</small></div><div class="metric-card"><span class="metric-label">ESTIMATED COST</span><b>€{{ total * tariff | number: '1.2-2' }}</b><small>At {{ tariff }} € per kWh</small></div></div>
 <section class="panel chart-panel"><div class="panel-heading"><div><h2>Energy consumption</h2><p>{{ period === 'day' ? 'Hourly' : 'Daily' }} electricity usage · kilowatt-hours</p></div><span class="chart-legend"><i></i> {{ period === 'day' ? 'Today' : 'This week' }}</span></div><div class="chart"><div class="y-axis"><span>{{ max | number: '1.0-2' }}</span><span>{{ max * 2 / 3 | number: '1.0-2' }}</span><span>{{ max / 3 | number: '1.0-2' }}</span><span>0</span></div><div class="chart-area"><div class="grid-lines"><i></i><i></i><i></i><i></i></div><div class="bars">@for (bar of bars; track bar.label) { <div class="bar-wrap" [style.width.%]="80 / bars.length" [title]="(bar.kwh | number: '1.0-3') + ' kWh'"><div class="bar" [style.height.%]="bar.kwh / max * 100">@if (period === 'week' && bar.kwh > 0) { <span>{{ bar.kwh | number: '1.0-2' }}</span> }</div><small>{{ bar.label }}</small></div> }</div></div></div></section>
 <div class="section-heading"><div><h2>Usage breakdown</h2><p>Where your energy goes, per device.</p></div></div><div class="panel breakdown">
 @for (item of shares; track item.id) { <div class="break-row"><span class="break-icon">⌁</span><div class="break-main"><div><b>{{ item.name }}</b><span>{{ item.kwh | number: '1.0-3' }} kWh</span></div><div class="progress"><i [style.width.%]="item.pct"></i></div></div><strong>{{ item.pct }}%</strong></div> }
 @empty { <p class="muted">No consumption measured in this period yet.</p> }
 </div>` })
export class UsageComponent implements OnInit, OnDestroy {
 period: Period = 'day';
 bars: Bar[] = [];
 shares: Share[] = [];
 total = 0;
 max = 1;
 error = '';
 readonly tariff = environment.tariffEurPerKwh;
 private refresh?: Subscription;

 // the app runs without zone.js, so changes made after an HTTP reply must be announced
 constructor(private usage: UsageApiService, private devices: DevicesApiService, private cdr: ChangeDetectorRef) {}

 ngOnInit(): void { this.setPeriod('day'); }
 ngOnDestroy(): void { this.refresh?.unsubscribe(); }

 get average(): number { return this.bars.length ? this.total / this.bars.length : 0; }

 setPeriod(period: Period): void {
  this.period = period;
  this.refresh?.unsubscribe();
  // reload regularly, so the page follows devices switched on in the meantime
  this.refresh = timer(0, 30_000).pipe(switchMap(() => {
   const { start, end } = this.range();
   return forkJoin([this.usage.energy(start, end, period === 'day' ? '1h' : '1d'), this.devices.list()]).pipe(
    // keep the timer running when telemetry is down for a moment
    catchError(() => { this.error = 'Telemetry is not reachable.'; this.cdr.markForCheck(); return EMPTY; })
   );
  })).subscribe(([energy, devices]) => this.show(energy, devices));
 }

 private range(): { start: Date; end: Date; count: number; step: number } {
  // local midnight, because telemetry counts the intervals from start
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const count = this.period === 'day' ? 24 : 7;
  const step = this.period === 'day' ? HOUR : 24 * HOUR;
  if (this.period === 'week') start.setDate(start.getDate() - 6);
  return { start, end: new Date(start.getTime() + count * step), count, step };
 }

 private show(energy: EnergyResponse, devices: Device[]): void {
  const { start, count, step } = this.range();
  const perInterval = new Map<number, number>();
  const perDevice = new Map<string, number>();
  for (const device of energy.devices) {
   for (const point of device.points) {
    const t = Date.parse(point.t);
    perInterval.set(t, (perInterval.get(t) ?? 0) + point.value);
    perDevice.set(device.deviceId, (perDevice.get(device.deviceId) ?? 0) + point.value);
   }
  }
  // intervals without measurements are missing in the response, show them as 0
  this.bars = Array.from({ length: count }, (_, i) => {
   const t = start.getTime() + i * step;
   const date = new Date(t);
   const label = this.period === 'day' ? `${date.getHours()}h` : date.toLocaleDateString('en-GB', { weekday: 'short' });
   return { label, kwh: perInterval.get(t) ?? 0 };
  });
  this.total = this.bars.reduce((sum, bar) => sum + bar.kwh, 0);
  this.max = Math.max(...this.bars.map(bar => bar.kwh), 0.01);
  const names = new Map(devices.map(d => [String(d.id), d.name]));
  this.shares = [...perDevice.entries()]
   .filter(([, kwh]) => kwh > 0)
   .sort((a, b) => b[1] - a[1])
   .map(([id, kwh]) => ({ id, name: names.get(id) ?? `Device ${id}`, kwh, pct: this.total ? Math.round(kwh / this.total * 100) : 0 }));
  this.error = '';
  this.cdr.markForCheck();
 }
}
