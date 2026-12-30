import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { EMPTY, Subject, catchError, finalize, merge, switchMap, timer } from 'rxjs';
import { DevicesApiService, Device } from '../../core/api/api.services';
import { DeviceChartComponent } from './device-chart.component';

const REFRESH = 5_000;

@Component({
  selector: 'app-devices', standalone: true, imports: [DecimalPipe, DeviceChartComponent], templateUrl: './devices.component.html', styleUrl: './devices.component.css'
})
export class DevicesComponent implements OnInit {
  devices = signal<Device[]>([]);
  updatingDevices = signal<Set<number>>(new Set());
  selected = signal<Device | null>(null);
  loaded = signal(false);
  loadError = signal('');
  commandError = signal('');

  private readonly destroyRef = inject(DestroyRef);
  private readonly refresh$ = new Subject<void>();

  constructor(
    private api: DevicesApiService,
  ) { }

  ngOnInit(): void {
    // switchMap drops a list that is still loading when a command finishes,
    // so an old response cannot overwrite the new state
    merge(timer(0, REFRESH), this.refresh$).pipe(
      switchMap(() => this.api.list().pipe(
        // keep the timer running when the service is down for a moment
        catchError(() => {
          this.loadError.set('Devices service is not reachable. The data below may be out of date.');
          return EMPTY;
        })
      )),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(items => this.show(items));
  }

  onlineCount = computed(() => this.devices().filter(d => d.online).length);
  runningCount = computed(() => this.devices().filter(d => d.is_on).length);
  currentPower = computed(() => this.devices().reduce((sum, d) => sum + d.power_draw, 0));

  isUpdating(id: number): boolean {
    return this.updatingDevices().has(id);
  }

  toggle(device: Device): void {
    if (this.isUpdating(device.id) || !device.online) {
      return;
    }

    const turnOn = !device.is_on;
    this.commandError.set('');
    this.setUpdating(device.id, true);

    (turnOn ? this.api.turnOnDevice(device.id) : this.api.turnOffDevice(device.id))
      .pipe(
        finalize(() => {
          this.setUpdating(device.id, false);
          // after a failure this also shows whether the device went offline
          this.refresh$.next();
        })
      )
      .subscribe({
        next: updated => this.devices.update(devices => devices.map(d => d.id === updated.id ? updated : d)),
        error: () => this.commandError.set(`Could not turn ${turnOn ? 'on' : 'off'} ${device.name}. Please try again.`)
      });
  }

  private show(items: Device[]): void {
    // a device with a running command keeps its state until the command finishes
    const current = new Map(this.devices().map(d => [d.id, d]));
    this.devices.set(items.map(d => this.isUpdating(d.id) ? current.get(d.id) ?? d : d));
    this.loaded.set(true);
    this.loadError.set('');
    // show a graph straight away: the first running device, or the first one
    if (!this.selected()) this.selected.set(items.find(d => d.is_on) ?? items[0] ?? null);
  }

  private setUpdating(id: number, updating: boolean): void {
    this.updatingDevices.update(ids => {
      const updated = new Set(ids);
      if (updating) updated.add(id); else updated.delete(id);
      return updated;
    });
  }
}
