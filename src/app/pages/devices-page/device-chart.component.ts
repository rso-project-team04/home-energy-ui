import { AfterViewInit, Component, ElementRef, OnDestroy, effect, input, signal, viewChild } from '@angular/core';
import { catchError, forkJoin, of, switchMap, timer } from 'rxjs';
import {
  BarController, BarElement, Chart, ChartOptions, Filler, Legend, LineController, LineElement,
  LinearScale, PointElement, TimeScale, Tooltip
} from 'chart.js';
import 'chartjs-adapter-date-fns';
import { SeriesPoint, TelemetryApiService } from '../../core/api/api.services';

// register only what this chart uses, so the bundle stays small
Chart.register(BarController, BarElement, LineController, LineElement, PointElement, LinearScale, TimeScale, Tooltip, Legend, Filler);

type Range = '2h' | '24h';
type Point = { x: number; y: number };

const MINUTE = 60_000;
const RANGES: Record<Range, { step: number; interval: '5m' | '1h'; unit: 'minute' | 'hour'; tick: number }> = {
  '2h': { step: 5 * MINUTE, interval: '5m', unit: 'minute', tick: 15 },
  '24h': { step: 60 * MINUTE, interval: '1h', unit: 'hour', tick: 2 },
};
const BUCKETS = 24;
const REFRESH = 10_000;

interface Window { start: number; end: number; step: number; }

// whole intervals, so the bars don't shift on every refresh
function windowFor(range: Range): Window {
  const { step } = RANGES[range];
  const start = Math.floor((Date.now() - (BUCKETS - 1) * step) / step) * step;
  return { start, end: start + BUCKETS * step, step };
}

const time = (t: number) => new Date(t).toLocaleTimeString('sl-SI', { hour: '2-digit', minute: '2-digit' });

@Component({
  selector: 'app-device-chart', standalone: true,
  styles: [`
    .chart-box { position: relative; height: 280px; margin-top: 18px; }
    .chart-empty { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; margin: 0; color: #9aa4b1; font-size: 12px; pointer-events: none; }
    .range-buttons { display: flex; gap: 6px; }
  `],
  template: `
  <section class="panel chart-panel">
    <div class="panel-heading">
      <div>
        <h2>{{ name() }}</h2>
        <p>Power as {{ range() === '2h' ? '5-minute' : 'hourly' }} averages and when it was switched on · refreshed every 10 s</p>
      </div>
      <div class="range-buttons">
        <button [class.primary-button]="range() === '2h'" [class.select-button]="range() !== '2h'" (click)="range.set('2h')">2 hours</button>
        <button [class.primary-button]="range() === '24h'" [class.select-button]="range() !== '24h'" (click)="range.set('24h')">24 hours</button>
      </div>
    </div>
    @if (error()) { <p class="muted">{{ error() }}</p> }
    <div class="chart-box">
      <canvas #canvas></canvas>
      @if (empty()) { <p class="chart-empty">No measurements for this device in this period yet.</p> }
    </div>
  </section>`
})
export class DeviceChartComponent implements AfterViewInit, OnDestroy {
  readonly deviceId = input.required<number>();
  readonly name = input.required<string>();
  readonly range = signal<Range>('2h');
  readonly error = signal('');
  readonly empty = signal(false);

  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private chart?: Chart<'bar' | 'line', Point[]>;
  private power: SeriesPoint[] = [];
  private states: SeriesPoint[] = [];
  private window: Window = windowFor('2h');

  constructor(private api: TelemetryApiService) {
    // a new device or range restarts the polling; the cleanup stops the old one
    effect(onCleanup => {
      const id = this.deviceId();
      const range = this.range();
      const { interval } = RANGES[range];
      const sub = timer(0, REFRESH).pipe(switchMap(() => {
        const window = windowFor(range);
        return forkJoin([
          this.api.metric(id, 'power', new Date(window.start), new Date(window.end), interval),
          this.api.state(id, 'on', new Date(window.start), new Date(window.end))
        ]).pipe(catchError(() => { this.error.set('Telemetry is not reachable.'); return of(null); }), switchMap(r => of({ r, window })));
      })).subscribe(({ r, window }) => {
        if (!r) return;
        this.power = r[0].points;
        this.states = r[1].points;
        this.window = window;
        this.error.set('');
        this.empty.set(this.power.length === 0 && this.states.length === 0);
        this.render();
      });
      onCleanup(() => sub.unsubscribe());
    });
  }

  ngAfterViewInit(): void {
    this.chart = new Chart<'bar' | 'line', Point[]>(this.canvas().nativeElement, {
      type: 'bar',
      data: {
        datasets: [
          {
            type: 'bar', label: 'Power (W)', data: [], yAxisID: 'y', order: 2,
            backgroundColor: '#20a879', borderRadius: 3, barPercentage: 0.9, categoryPercentage: 1, maxBarThickness: 40,
          },
          {
            // a state holds until the next change, so the line steps after each point
            type: 'line', label: 'Switched on', data: [], yAxisID: 'on', order: 1, stepped: 'after',
            borderColor: '#f2b84b', backgroundColor: 'rgba(242, 184, 75, 0.18)', fill: 'origin', borderWidth: 2, pointRadius: 0,
          },
        ],
      },
      options: this.options(),
    });
    this.render();
  }

  ngOnDestroy(): void {
    this.chart?.destroy();
  }

  private render(): void {
    if (!this.chart) return;
    const { end, step } = this.window;
    // a bar stands for its whole interval, so it is placed in the middle of it
    this.chart.data.datasets[0].data = this.power.map(p => ({ x: Date.parse(p.t) + step / 2, y: Number(p.value) }));
    const on = this.states.map(p => ({ x: Date.parse(p.t), y: p.value === true ? 1 : 0 }));
    const last = on.at(-1);
    // the last state still holds now, so the line is drawn up to now
    if (last) on.push({ x: Math.min(Date.now(), end), y: last.y });
    this.chart.data.datasets[1].data = on;
    this.chart.options = this.options();
    this.chart.update('none');
  }

  private options(): ChartOptions<'bar' | 'line'> {
    const { start, end, step } = this.window;
    const { unit, tick } = RANGES[this.range()];
    return {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      interaction: { mode: 'nearest', axis: 'x', intersect: false },
      scales: {
        x: {
          type: 'time', min: start, max: end,
          time: { unit, displayFormats: { minute: 'HH:mm', hour: 'HH:mm' } },
          ticks: { stepSize: tick },
          grid: { display: false },
        },
        y: { type: 'linear', beginAtZero: true, suggestedMax: 100, title: { display: true, text: 'W' } },
        on: {
          type: 'linear', position: 'right', min: 0, max: 1,
          ticks: { stepSize: 1, callback: value => (value === 1 ? 'On' : value === 0 ? 'Off' : '') },
          grid: { drawOnChartArea: false },
        },
      },
      plugins: {
        legend: { position: 'bottom' },
        tooltip: {
          callbacks: {
            title: items => {
              const item = items[0];
              if (!item) return '';
              const x = item.parsed.x ?? 0;
              return item.dataset.yAxisID === 'y' ? `${time(x - step / 2)}–${time(x + step / 2)}` : time(x);
            },
            label: item => item.dataset.yAxisID === 'y'
              ? `${Math.round(item.parsed.y ?? 0)} W on average`
              : (item.parsed.y ? 'Switched on' : 'Switched off'),
          },
        },
      },
    };
  }
}
