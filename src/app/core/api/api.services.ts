import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface UsagePoint { label: string; kwh: number; }
export interface TelemetryPoint { t: string; value: number; }
export interface DeviceEnergy { deviceId: string; points: TelemetryPoint[]; }
export interface EnergyResponse { unit: string; devices: DeviceEnergy[]; }
export interface SeriesPoint { t: string; value: number | boolean; }
export interface SeriesResponse { unit: string | null; points: SeriesPoint[]; }
export interface AutomationRule {
  id: string; name: string; description: string; enabled: boolean; schedule: string;
}
export interface Insight {
  id: string; category: string; title: string; description: string;
  saving: string; impact: 'High' | 'Medium' | 'Low';
}

export interface Device {
  id: number;
  name: string;
  room: number;
  power_rating: number;
  power_draw: number;
  is_on: boolean;
  online: boolean;
}

@Injectable({ providedIn: 'root' })
export class DevicesApiService {
  private readonly url = `${environment.apiBaseUrl}/devices`;
  private readonly demo: Device[] = [
    { id: 1, name: 'Living room lights', room: 1, is_on: true, power_rating: 18, power_draw:0.0, online: true },
    { id: 2, name: 'Thermostat', room: 1, is_on: true, power_rating: 420, power_draw:0.0, online: true },
    { id: 3, name: 'Kitchen appliance', room: 1, is_on: false, power_rating: 0, power_draw:0.0, online: true },
    { id: 4, name: 'Bedroom plug', room: 1, is_on: false, power_rating: 0, power_draw:0.0, online: true }
  ];
  constructor(private http: HttpClient) {}
  list(): Observable<Device[]> {
      return this.http.get<Device[]>(
          `${environment.apiBaseUrl}/devices`
      );
  }
  
  // toggleDevice(id: number): Observable<Device> {
  //   return this.http.put<Device>(`${this.url}/${id}/toggle`, { });
  // }
  turnOnDevice(id: number): Observable<Device> {
    return this.http.put<Device>(`${this.url}/${id}/on`, { });
  }
  turnOffDevice(id: number): Observable<Device> {
    return this.http.put<Device>(`${this.url}/${id}/off`, { });
  }
  // setPower(id: string, on: boolean): Observable<void> {
  //   const device = this.demo.find(item => item.id === id);
  //   if (device) {
  //     device.is_on = on;
  //     // device.power_rating = on ? (device.id === 'd2' ? 420 : 18) : 0;
  //   }
  //   // return of(void 0); /* return this.http.patch<void>(`${this.url}/${id}/power`, { on }); */
  //   return of(void 0)
  // }
}

@Injectable({ providedIn: 'root' })
export class UsageApiService {
  private readonly url = `${environment.apiBaseUrl}/telemetry`;
  constructor(private http: HttpClient) {}
  // kWh per device and interval; the page adds devices up for the whole home
  energy(start: Date, end: Date, interval: '1h' | '1d'): Observable<EnergyResponse> {
    return this.http.get<EnergyResponse>(`${this.url}/energy`, {
      params: { start: start.toISOString(), end: end.toISOString(), interval }
    });
  }
}

@Injectable({ providedIn: 'root' })
export class TelemetryApiService {
  private readonly url = `${environment.apiBaseUrl}/telemetry/devices`;
  constructor(private http: HttpClient) {}
  // average of a numeric measurement per interval, e.g. power in W
  metric(deviceId: number, metric: string, start: Date, end: Date, interval: '5m' | '1h' | '1d'): Observable<SeriesResponse> {
    return this.http.get<SeriesResponse>(`${this.url}/${deviceId}/metrics/${metric}`, {
      params: { start: start.toISOString(), end: end.toISOString(), interval }
    });
  }
  // every change of a state; each value holds until the next point
  state(deviceId: number, attribute: string, start: Date, end: Date): Observable<SeriesResponse> {
    return this.http.get<SeriesResponse>(`${this.url}/${deviceId}/state/${attribute}`, {
      params: { start: start.toISOString(), end: end.toISOString() }
    });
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
