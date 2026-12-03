import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AlertListComponent, DeviceListComponent, SummaryCardComponent } from '../iot/iot.components';
import { AlertService, DeviceService } from '../iot/iot.service';

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, AlertListComponent, DeviceListComponent, SummaryCardComponent],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class Dashboard {
  private router = inject(Router);
  readonly devices = inject(DeviceService);
  readonly alerts = inject(AlertService);
  logout() {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('user_data');
    void this.router.navigate(['/login']);
  }
}
