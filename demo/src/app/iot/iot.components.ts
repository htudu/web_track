import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AlertService, Device, DeviceAlert, DeviceService } from './iot.service';

@Component({ selector: 'app-summary-card', templateUrl: './summary-card.html' })
export class SummaryCardComponent { @Input({ required: true }) label = ''; @Input({ required: true }) value = 0; }

@Component({ selector: 'app-device-card', imports: [RouterLink], templateUrl: './device-card.html' })
export class DeviceCardComponent { @Input({ required: true }) device!: Device; }

@Component({ selector: 'app-device-list', imports: [DeviceCardComponent], templateUrl: './device-list.html' })
export class DeviceListComponent {
  @Input({ required: true }) devices: Device[] = [];
  filter = 'all';
  setFilter(event: Event): void { this.filter = (event.target as HTMLSelectElement).value; }
  get filteredDevices(): Device[] { return this.devices.filter(d => this.filter === 'all' || (this.filter === 'online' ? d.online : !d.online)); }
}

@Component({ selector: 'app-alert-list', imports: [RouterLink], templateUrl: './alert-list.html' })
export class AlertListComponent { @Input({ required: true }) alerts: DeviceAlert[] = []; @Output() acknowledge = new EventEmitter<number>(); }

@Component({ selector: 'app-sensor-reading', templateUrl: './sensor-reading.html' })
export class SensorReadingComponent { @Input({ required: true }) device!: Device; }

@Component({ selector: 'app-reading-chart', templateUrl: './reading-chart.html' })
export class ReadingChartComponent { @Input({ required: true }) device!: Device; }

@Component({ selector: 'app-device-controls', templateUrl: './device-controls.html' })
export class DeviceControlsComponent { @Input({ required: true }) device!: Device; @Output() toggle = new EventEmitter<void>(); }

