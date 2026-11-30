import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface Device {
  id: string; name: string; room: string; type: string;
  online: boolean; on: boolean; watts: number;
}
export interface UsagePoint { label: string; kwh: number; }
export interface AutomationRule {
  id: string; name: string; description: string; enabled: boolean; schedule: string;
}
export interface Insight {
  id: string; category: string; title: string; description: string;
  saving: string; impact: 'High' | 'Medium' | 'Low';
}

@Injectable({ providedIn: 'root' })
export class DevicesApiService {
  private readonly url = `${environment.apiBaseUrl}/devices`;
  private readonly demo: Device[] = [
    { id: 'd1', name: 'Living room lights', room: 'Living room', type: 'Lighting', online: true, on: true, watts: 18 },
    { id: 'd2', name: 'Thermostat', room: 'Hallway', type: 'Climate', online: true, on: true, watts: 420 },
    { id: 'd3', name: 'Kitchen appliance', room: 'Kitchen', type: 'Appliance', online: true, on: false, watts: 0 },
    { id: 'd4', name: 'Bedroom plug', room: 'Bedroom', type: 'Smart plug', online: false, on: false, watts: 0 }
  ];
  constructor(private http: HttpClient) {}
  list(): Observable<Device[]> { return of(this.demo); /* return this.http.get<Device[]>(this.url); */ }
  setPower(id: string, on: boolean): Observable<void> {
    const device = this.demo.find(item => item.id === id);
    if (device) { device.on = on; device.watts = on ? (device.id === 'd2' ? 420 : 18) : 0; }
    return of(void 0); /* return this.http.patch<void>(`${this.url}/${id}/power`, { on }); */
  }
}

@Injectable({ providedIn: 'root' })
export class UsageApiService {
  constructor(private http: HttpClient) {}
  summary(): Observable<UsagePoint[]> {
    return of([
      { label: 'Mon', kwh: 18 }, { label: 'Tue', kwh: 23 }, { label: 'Wed', kwh: 20 },
      { label: 'Thu', kwh: 28 }, { label: 'Fri', kwh: 24 }, { label: 'Sat', kwh: 16 }, { label: 'Sun', kwh: 19 }
    ]);
    // return this.http.get<UsagePoint[]>(`${environment.apiBaseUrl}/telemetry/usage?period=week`);
  }
}

@Injectable({ providedIn: 'root' })
export class AutomationApiService {
  private readonly demo: AutomationRule[] = [
    { id: 'r1', name: 'Good night', description: 'Turn off selected lights and standby devices.', enabled: true, schedule: 'Every day · 23:00' },
    { id: 'r2', name: 'Away mode', description: 'Reduce heating and switch off unused plugs.', enabled: true, schedule: 'When everyone leaves' },
    { id: 'r3', name: 'Morning routine', description: 'Bring the hallway lights on gently.', enabled: false, schedule: 'Weekdays · 06:45' }
  ];
  constructor(private http: HttpClient) {}
  list(): Observable<AutomationRule[]> { return of(this.demo); }
  setEnabled(id: string, enabled: boolean): Observable<void> {
    const rule = this.demo.find(item => item.id === id);
    if (rule) rule.enabled = enabled;
    return of(void 0);
    // return this.http.patch<void>(`${environment.apiBaseUrl}/automations/${id}`, { enabled });
  }
}

@Injectable({ providedIn: 'root' })
export class InsightsApiService {
  constructor(private http: HttpClient) {}
  list(): Observable<Insight[]> {
    return of([
      { id: 'i1', category: 'Heating', title: 'Trim your heating schedule', description: 'Your home is often warm while nobody is around. Lowering the setpoint by 1°C during away hours could reduce heating demand.', saving: 'Up to 8% heating energy', impact: 'High' },
      { id: 'i2', category: 'Standby power', title: 'Find hidden standby usage', description: 'A few connected devices draw power overnight. Group them into an evening shutdown automation.', saving: 'Around 12 kWh / month', impact: 'Medium' },
      { id: 'i3', category: 'Lighting', title: 'Use occupancy-based lighting', description: 'Hallway lights are active during quiet periods. An occupancy trigger can prevent unnecessary runtime.', saving: 'Around 4 kWh / month', impact: 'Low' }
    ]);
    // return this.http.get<Insight[]>(`${environment.apiBaseUrl}/insights`);
  }
}
