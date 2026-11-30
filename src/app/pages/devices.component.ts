import { Component, OnInit } from '@angular/core';
import { DevicesApiService, Device } from '../core/api/api.services';

@Component({
 selector: 'app-devices', standalone: true, template: `
 <div class="page-heading"><div><span class="eyebrow">YOUR CONNECTED HOME</span><h1>Devices</h1><p>Manage your connected devices and keep an eye on their energy use.</p></div><button class="outline-button">＋ Add device</button></div>
 <div class="metric-grid three"><div class="metric-card"><span class="metric-label">CONNECTED DEVICES</span><b>{{ devices.length }}</b><small><i class="tiny-dot"></i> {{ onlineCount }} online</small></div><div class="metric-card"><span class="metric-label">CURRENT POWER</span><b>{{ currentPower }} <small>W</small></b><small>Across active devices</small></div><div class="metric-card"><span class="metric-label">DEVICES RUNNING</span><b>{{ runningCount }}</b><small>Currently switched on</small></div></div>
 <div class="section-heading"><div><h2>All devices</h2><p>Control devices in every room.</p></div><span class="count-label">{{ devices.length }} DEVICES</span></div>
 <div class="device-grid">@for (device of devices; track device.id) {
  <article class="device-card"><div class="device-top"><div class="device-symbol">{{ icon(device.type) }}</div><span class="status" [class.offline]="!device.online">{{ device.online ? 'Online' : 'Offline' }}</span></div><div class="device-info"><span>{{ device.room }} · {{ device.type }}</span><h3>{{ device.name }}</h3></div><div class="device-bottom"><div><b>{{ device.watts }} W</b><small>Current draw</small></div><button class="toggle" [class.checked]="device.on" [disabled]="!device.online" (click)="toggle(device)" [attr.aria-label]="'Toggle ' + device.name"><span></span></button></div></article>
 } @empty { <p class="empty-state">No devices found.</p> }</div>`
})
export class DevicesComponent implements OnInit {
 devices: Device[] = [];
 constructor(private api: DevicesApiService) {}
 ngOnInit(): void { this.api.list().subscribe(items => this.devices = items); }
 get onlineCount(): number { return this.devices.filter(d => d.online).length; }
 get runningCount(): number { return this.devices.filter(d => d.on).length; }
 get currentPower(): number { return this.devices.reduce((sum, d) => sum + d.watts, 0); }
 icon(type: string): string { return type === 'Lighting' ? '☼' : type === 'Climate' ? '⌁' : type === 'Appliance' ? '▤' : '⌑'; }
 toggle(device: Device): void { this.api.setPower(device.id, !device.on).subscribe(() => device.on = !device.on); }
}
