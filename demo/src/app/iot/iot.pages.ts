import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AlertService, Device, DeviceService } from './iot.service';
import { AlertListComponent, SensorReadingComponent, ReadingChartComponent, DeviceControlsComponent } from './iot.components';

@Component({ selector: 'app-alerts', imports: [AlertListComponent, RouterLink], templateUrl: './alerts.html' })
export class AlertsComponent { readonly alerts = inject(AlertService); }

@Component({ selector: 'app-device-detail', imports: [RouterLink, SensorReadingComponent, ReadingChartComponent, DeviceControlsComponent], templateUrl: './device-detail.html' })
export class DeviceDetailComponent {
  readonly devices = inject(DeviceService);
  private route = inject(ActivatedRoute);
  get device(): Device | undefined { return this.devices.find(this.route.snapshot.paramMap.get('id') ?? ''); }
}

