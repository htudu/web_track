import { Injectable, computed, signal } from '@angular/core';

export interface Device {
  id: string;
  name: string;
  location: string;
  kind: 'temperature' | 'humidity' | 'switch';
  online: boolean;
  value: number;
  unit: string;
  history: number[];
}
export interface DeviceAlert { id: number; deviceId: string; message: string; acknowledged: boolean; }

@Injectable({ providedIn: 'root' })
export class DeviceService {
  readonly devices = signal<Device[]>([
    { id: 'temp-1', name: 'Temperature sensor', location: 'Lobby', kind: 'temperature', online: true, value: 24, unit: '°C', history: [21, 22, 22, 23, 24, 24] },
    { id: 'humidity-1', name: 'Humidity sensor', location: 'Meeting room', kind: 'humidity', online: true, value: 68, unit: '%', history: [48, 52, 55, 60, 65, 68] },
    { id: 'switch-1', name: 'Smart switch', location: 'Office', kind: 'switch', online: true, value: 1, unit: '', history: [0, 0, 1, 1, 1, 1] },
    { id: 'temp-2', name: 'Temperature sensor', location: 'Server room', kind: 'temperature', online: false, value: 28, unit: '°C', history: [25, 26, 27, 28] },
  ]);
  readonly onlineCount = computed(() => this.devices().filter(device => device.online).length);
  find(id: string): Device | undefined { return this.devices().find(device => device.id === id); }
  toggle(id: string): void {
    this.devices.update(devices => devices.map(device => device.id === id && device.online && device.kind === 'switch'
      ? { ...device, value: device.value ? 0 : 1 } : device));
  }
}

@Injectable({ providedIn: 'root' })
export class AlertService {
  readonly alerts = signal<DeviceAlert[]>([
    { id: 1, deviceId: 'humidity-1', message: 'Humidity is above the 60% threshold.', acknowledged: false },
    { id: 2, deviceId: 'temp-2', message: 'Server room sensor is offline.', acknowledged: false },
  ]);
  readonly activeCount = computed(() => this.alerts().filter(alert => !alert.acknowledged).length);
  acknowledge(id: number): void {
    this.alerts.update(alerts => alerts.map(alert => alert.id === id ? { ...alert, acknowledged: true } : alert));
  }
}
