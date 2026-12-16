import { AfterViewInit, Component, ElementRef, OnDestroy, computed, effect, signal, viewChild } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { EMPTY, catchError, forkJoin, map, switchMap, timer } from 'rxjs';
import { BarController, BarElement, CategoryScale, Chart, ChartOptions, LinearScale, Tooltip } from 'chart.js';
import { Device, DevicesApiService, EnergyResponse, UsageApiService } from '../core/api/api.services';
import { environment } from '../../environments/environment';

// register only what this chart uses, so the bundle stays small
Chart.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip);

type Period = 'day' | 'week';
interface Range { start: number; step: number; count: number; }
interface Bar { label: string; from: number; to: number; kwh: number; current: boolean; }
interface Share { id: string; name: string; kwh: number; pct: number; }

const HOUR = 3_600_000;
const REFRESH = 30_000;
const GREEN = '#20a879';
const GREEN_IN_PROGRESS = 'rgba(32, 168, 121, 0.4)';

// local midnight, because telemetry counts the intervals from start
function rangeFor(period: Period): Range {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  if (period === 'week') start.setDate(start.getDate() - 6);
  return period === 'day'
    ? { start: start.getTime(), step: HOUR, count: 24 }
    : { start: start.getTime(), step: 24 * HOUR, count: 7 };
}

const hour = (t: number) => new Date(t).toLocaleTimeString('sl-SI', { hour: '2-digit', minute: '2-digit' });
const day = (t: number) => new Date(t).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'numeric' });

@Component({
  selector: 'app-usage', standalone: true, imports: [DecimalPipe],
  styles: [`
    .chart-box { position: relative; height: 280px; margin-top: 18px; }
    .period-buttons { display: flex; gap: 6px; }
  `],
  template: `
  <div class="page-heading">
    <div><span class="eyebrow">UNDERSTAND YOUR FOOTPRINT</span><h1>Power usage</h1><p>Energy measured by telemetry-service, refreshed every 30 seconds.</p></div>
    <div class="period-buttons">
      <button [class.primary-button]="period() === 'day'" [class.select-button]="period() !== 'day'" (click)="period.set('day')">Today</button>
      <button [class.primary-button]="period() === 'week'" [class.select-button]="period() !== 'week'" (click)="period.set('week')">This week</button>
    </div>
  </div>
  @if (error()) { <p class="muted">{{ error() }}</p> }
  <div class="metric-grid three">
    <div class="metric-card"><span class="metric-label">{{ period() === 'day' ? 'ENERGY TODAY' : 'ENERGY THIS WEEK' }}</span><b>{{ total() | number: '1.2-2' }} <small>kWh</small></b><small>All devices together</small></div>
    <div class="metric-card"><span class="metric-label">{{ period() === 'day' ? 'AVERAGE PER HOUR' : 'AVERAGE PER DAY' }}</span><b>{{ average() | number: '1.2-2' }} <small>kWh</small></b><small>So far, including the current {{ period() === 'day' ? 'hour' : 'day' }}</small></div>
    <div class="metric-card"><span class="metric-label">ESTIMATED COST</span><b>€{{ total() * tariff | number: '1.2-2' }}</b><small>At {{ tariff }} € per kWh</small></div>
  </div>
  <section class="panel chart-panel">
    <div class="panel-heading"><div><h2>Energy consumption</h2><p>{{ period() === 'day' ? 'Hourly' : 'Daily' }} use of the whole home · kWh · the lighter bar is still in progress</p></div></div>
    <div class="chart-box"><canvas #canvas></canvas></div>
  </section>
  <div class="section-heading"><div><h2>Usage breakdown</h2><p>Where your energy goes, per device.</p></div></div>
  <div class="panel breakdown">
    @for (item of shares(); track item.id) {
      <div class="break-row"><span class="break-icon">⌁</span><div class="break-main"><div><b>{{ item.name }}</b><span>{{ item.kwh | number: '1.0-3' }} kWh</span></div><div class="progress"><i [style.width.%]="item.pct"></i></div></div><strong>{{ item.pct }}%</strong></div>
    } @empty { <p class="muted">No consumption measured in this period yet.</p> }
  </div>`
})
export class UsageComponent implements AfterViewInit, OnDestroy {
  readonly period = signal<Period>('day');
  readonly bars = signal<Bar[]>([]);
  readonly shares = signal<Share[]>([]);
  readonly error = signal('');
  readonly total = computed(() => this.bars().reduce((sum, bar) => sum + bar.kwh, 0));
  // future intervals are left out, otherwise the average drops during the day
  readonly average = computed(() => {
    const elapsed = this.bars().filter(bar => bar.from <= Date.now()).length;
    return elapsed ? this.total() / elapsed : 0;
  });
  readonly tariff = environment.tariffEurPerKwh;

  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private chart?: Chart<'bar', number[], string>;

  constructor(private usage: UsageApiService, private devices: DevicesApiService) {
    // a new period restarts the polling; the cleanup stops the old one
    effect(onCleanup => {
      const period = this.period();
      const sub = timer(0, REFRESH).pipe(switchMap(() => {
        const range = rangeFor(period);
        const start = new Date(range.start);
        const end = new Date(range.start + range.count * range.step);
        return forkJoin([this.usage.energy(start, end, period === 'day' ? '1h' : '1d'), this.devices.list()]).pipe(
          map(([energy, devices]) => ({ energy, devices, range })),
          // keep the timer running when telemetry is down for a moment
          catchError(() => { this.error.set('Telemetry is not reachable.'); return EMPTY; })
        );
      })).subscribe(({ energy, devices, range }) => this.show(period, range, energy, devices));
      onCleanup(() => sub.unsubscribe());
    });
  }

  ngAfterViewInit(): void {
    this.chart = new Chart<'bar', number[], string>(this.canvas().nativeElement, {
      type: 'bar',
      data: { labels: [], datasets: [{ label: 'Energy (kWh)', data: [], backgroundColor: [], borderRadius: 4, maxBarThickness: 48 }] },
      options: this.options(),
    });
    this.render();
  }

  ngOnDestroy(): void {
    this.chart?.destroy();
  }

  private show(period: Period, range: Range, energy: EnergyResponse, devices: Device[]): void {
    const perInterval = new Map<number, number>();
    const perDevice = new Map<string, number>();
    for (const device of energy.devices) {
      for (const point of device.points) {
        const t = Date.parse(point.t);
        perInterval.set(t, (perInterval.get(t) ?? 0) + point.value);
        perDevice.set(device.deviceId, (perDevice.get(device.deviceId) ?? 0) + point.value);
      }
    }
    const now = Date.now();
    // intervals without measurements are missing in the response, they count as 0
    this.bars.set(Array.from({ length: range.count }, (_, i) => {
      const from = range.start + i * range.step;
      const to = from + range.step;
      const label = period === 'day' ? String(new Date(from).getHours()).padStart(2, '0') : day(from);
      return { label, from, to, kwh: perInterval.get(from) ?? 0, current: from <= now && now < to };
    }));
    const total = this.total();
    const names = new Map(devices.map(d => [String(d.id), d.name]));
    this.shares.set([...perDevice.entries()]
      .filter(([, kwh]) => kwh > 0)
      .sort((a, b) => b[1] - a[1])
      .map(([id, kwh]) => ({ id, name: names.get(id) ?? `Device ${id}`, kwh, pct: total ? Math.round(kwh / total * 100) : 0 })));
    this.error.set('');
    this.render();
  }

  private render(): void {
    if (!this.chart) return;
    const bars = this.bars();
    this.chart.data.labels = bars.map(bar => bar.label);
    this.chart.data.datasets[0].data = bars.map(bar => bar.kwh);
    this.chart.data.datasets[0].backgroundColor = bars.map(bar => (bar.current ? GREEN_IN_PROGRESS : GREEN));
    this.chart.options = this.options();
    this.chart.update('none');
  }

  private options(): ChartOptions<'bar'> {
    const period = this.period();
    return {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      scales: {
        x: { grid: { display: false } },
        y: { beginAtZero: true, title: { display: true, text: 'kWh' } },
      },
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            title: items => {
              const bar = this.bars()[items[0]?.dataIndex ?? -1];
              if (!bar) return '';
              const when = period === 'day' ? `${hour(bar.from)}–${hour(bar.to)}` : day(bar.from);
              return bar.current ? `${when} (in progress)` : when;
            },
            label: item => {
              const kwh = item.parsed.y ?? 0;
              return [`${kwh.toFixed(3)} kWh`, `€${(kwh * this.tariff).toFixed(2)}`];
            },
          },
        },
      },
    };
  }
}
