import { Component, OnInit, signal, computed } from '@angular/core';
import { DevicesApiService, Device } from '../../core/api/api.services';
import { DeviceChartComponent } from './device-chart.component';
import { finalize } from 'rxjs';


@Component({
  selector: 'app-devices', standalone: true, imports: [DeviceChartComponent], templateUrl: './devices.component.html', styleUrl: './devices.component.css'
})
export class DevicesComponent implements OnInit {
  devices = signal<Device[]>([]);
  updatingDevices = signal<Set<number>>(new Set());
  selected = signal<Device | null>(null);

  constructor(
    private api: DevicesApiService,
  ) { }
  ngOnInit(): void {
    this.api.list().subscribe(items => {
      this.devices.set(items);
      // show a graph straight away: the first running device, or the first one
      if (!this.selected()) this.selected.set(items.find(d => d.is_on) ?? items[0] ?? null);

      // this.cdr.markForCheck()
    });
  }
  onlineCount = computed(() => this.devices().filter(d => d.online).length);
  runningCount = computed(() => this.devices().filter(d => d.is_on).length);
  currentPower = computed(() => this.devices().reduce((sum, d) => sum + d.power_draw, 0));

  isUpdating(id: number): boolean {
    return this.updatingDevices().has(id);
  }

  // icon(type: string): string { return type === 'Lighting' ? '☼' : type === 'Climate' ? '⌁' : type === 'Appliance' ? '▤' : '⌑'; }
  icon(type: string): string {
    return type === 'Lighting' ? 'L' : type === 'Climate' ? 'C' : type === 'Appliance' ? 'A' : 'O';
  }
  // toggle(device: Device): void {
  //   // this.api.setPower(device.id, !device.is_on).subscribe(() => device.is_on = !device.is_on);
  //   this.api.toggleDevice(device.id).subscribe(
  //     device => console.log(device)
  //   );
  // }
  turnOn(device: Device): void {
    if (this.isUpdating(device.id) || !device.online) {
      return;
    }

    // Mark this device as loading
    this.updatingDevices.update(ids => new Set(ids).add(device.id));

    this.api.turnOnDevice(device.id)
      .pipe(
        finalize(() => {
          // Remove loading state when request finishes
          this.updatingDevices.update(ids => {
            const updated = new Set(ids);
            updated.delete(device.id);
            return updated;
          });
        })
      )
      .subscribe({
        next: (updatedDevice) => {
          // Replace the old device with the updated API response
          this.devices.update(devices =>
            devices.map(d =>
              d.id === updatedDevice.id ? updatedDevice : d
            )
          );
        },
        error: (err) => {
          console.error('Failed to turn on device:', err);
          // mark as unavailable
        }
      });
  }
  
  turnOff(device: Device): void {
    if (this.isUpdating(device.id) || !device.online) {
      return;
    }

    // Mark this device as loading
    this.updatingDevices.update(ids => new Set(ids).add(device.id));

    this.api.turnOffDevice(device.id)
      .pipe(
        finalize(() => {
          // Remove loading state when request finishes
          this.updatingDevices.update(ids => {
            const updated = new Set(ids);
            updated.delete(device.id);
            return updated;
          });
        })
      )
      .subscribe({
        next: (updatedDevice) => {
          // Replace the old device with the updated API response
          this.devices.update(devices =>
            devices.map(d =>
              d.id === updatedDevice.id ? updatedDevice : d
            )
          );
        },
        error: (err) => {
          console.error('Failed to turn off device:', err);
          // mark as unavailable
        }
      });
  }
  
  toggle(device: Device): void{
    if(device.is_on){
        console.log("turning device off")
        this.turnOff(device)
      }
    else {
      console.log("turning device on")
      this.turnOn(device)
    }
  }
}
