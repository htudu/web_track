# Describing an IoT Project in an Angular Interview

This is a **sample project** you can adapt to your own experience. Do not claim to have built a feature you have not worked on. The design below is one possible approach; actual components and services depend on the product and backend.

## 1. Project overview

**Project:** Smart Building Monitoring Dashboard

The application lets building managers monitor IoT devices such as temperature sensors, humidity sensors, motion detectors, and smart switches. Users can see device status and recent readings, receive alerts when readings cross configured limits, and send commands to supported devices.

### Example interview answer

> I worked on an IoT monitoring dashboard built with Angular. Its purpose was to help building managers see sensor readings and device status in one place. The dashboard displayed the latest values, historical trends, and alerts. Users could also send commands to supported devices, such as turning a smart switch on or off. On the frontend, I organized the UI into reusable components and put API access, authentication, live updates, and shared state into services. The Angular app communicated with a backend, which handled device communication and access control.

Adjust the wording to match what you actually did. Be ready to explain a specific feature, challenge, and contribution.

## 2. How the system works

```text
Sensors and smart devices
        |
        | Device protocol, for example MQTT
        v
IoT gateway / broker and backend
        |
        | HTTPS for requests; WebSocket for live updates
        v
Angular dashboard in the browser
```

1. A sensor sends readings to an IoT gateway or backend.
2. The backend validates and stores readings and decides whether an alert should be raised.
3. Angular requests device details and history through HTTP APIs.
4. The backend pushes live updates to the browser over a WebSocket connection.
5. When a user sends a command, Angular calls the backend. The backend checks authorization, sends the command to the device, and reports its status.

This is an example architecture. Some systems use a managed IoT platform, server-sent events, polling, or a browser-compatible MQTT connection. The frontend should not assume a command succeeded just because the backend accepted it: a device may be offline or fail to execute it.

## 3. Angular components

Components manage the view and user interaction. They can call services for data and behavior. A possible component tree is:

```text
AppComponent
├── LoginComponent
└── DashboardLayoutComponent
    ├── HeaderComponent
    ├── SidebarComponent
    ├── DashboardComponent
    │   ├── SummaryCardComponent
    │   ├── DeviceListComponent
    │   │   └── DeviceCardComponent
    │   └── RecentAlertsComponent
    ├── DeviceDetailComponent
    │   ├── SensorReadingComponent
    │   ├── ReadingChartComponent
    │   └── DeviceControlsComponent
    └── AlertsComponent
```

| Component | Responsibility |
|---|---|
| `AppComponent` | Root view and router outlet. |
| `LoginComponent` | Collect credentials and show login errors. |
| `DashboardLayoutComponent` | Common layout for authenticated pages. |
| `HeaderComponent` and `SidebarComponent` | Display navigation and user information. |
| `DashboardComponent` | Assemble summary information, devices, and recent alerts. |
| `SummaryCardComponent` | Display a reusable metric, such as online device count. |
| `DeviceListComponent` | Display and filter a collection of devices. |
| `DeviceCardComponent` | Show one device's name, latest reading, and connection status. |
| `DeviceDetailComponent` | Coordinate the details for a selected device. |
| `SensorReadingComponent` and `ReadingChartComponent` | Present current readings and historical trends. |
| `DeviceControlsComponent` | Show allowed actions and command progress or failure. |
| `AlertsComponent` and `RecentAlertsComponent` | Display active alerts and allow supported actions such as acknowledgement. |

Not every item needs its own component. Extract one when it has a clear responsibility, is reused, or makes a complex view easier to maintain.

### Example: a reusable device card

```ts
import { Component, EventEmitter, Input, Output } from '@angular/core';

export interface Device {
  id: string;
  name: string;
  online: boolean;
  temperature: number | null;
}

@Component({
  selector: 'app-device-card',
  standalone: true,
  template: `
    <article>
      <h3>{{ device.name }}</h3>
      <p>Status: {{ device.online ? 'Online' : 'Offline' }}</p>
      <p>Temperature: {{ device.temperature ?? 'Unavailable' }}</p>
      <button type="button" (click)="selected.emit(device.id)">View details</button>
    </article>
  `,
})
export class DeviceCardComponent {
  @Input({ required: true }) device!: Device;
  @Output() selected = new EventEmitter<string>();
}
```

The parent passes a device through the input and handles the selected ID through the output. The card focuses on presentation; it does not need to know how the data was fetched.

## 4. Services and injectables

A **service** is a class used to organize reusable behavior or state. An **injectable** is something Angular's dependency injection (DI) system can provide to a consumer. Many services are injectable, but DI can also provide configuration values, tokens, and framework objects such as `HttpClient`.

| Service | Example responsibility | Dependencies it might inject |
|---|---|---|
| `AuthService` | Log in/out and expose authentication state. | `HttpClient`, API configuration |
| `DeviceService` | Fetch devices and their details. | `HttpClient`, API configuration |
| `TelemetryService` | Fetch historical sensor readings. | `HttpClient`, API configuration |
| `LiveUpdatesService` | Manage a live connection and expose device updates as an observable. | WebSocket adapter or connection configuration |
| `AlertService` | Retrieve and acknowledge alerts. | `HttpClient`, API configuration |
| `DeviceCommandService` | Submit a command and retrieve its status. | `HttpClient`, API configuration |
| `NotificationService` | Show user-facing success and error messages. | An optional UI notification library |
| `DeviceStateService` | Maintain shared frontend device state if multiple views need it. | `DeviceService`, `LiveUpdatesService` |

These are design choices, not a mandatory list. For a small application, device commands and device retrieval might live in one service. Avoid adding a state service until shared state is useful.

### Example: device API service

```ts
import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Device } from './device-card.component';
import { API_BASE_URL } from './api-config';

@Injectable({ providedIn: 'root' })
export class DeviceService {
  private http = inject(HttpClient);
  private baseUrl = inject(API_BASE_URL);

  getDevices(): Observable<Device[]> {
    return this.http.get<Device[]>(`${this.baseUrl}/devices`);
  }

  getDevice(id: string): Observable<Device> {
    return this.http.get<Device>(`${this.baseUrl}/devices/${encodeURIComponent(id)}`);
  }
}
```

`@Injectable({ providedIn: 'root' })` registers the service with the root injector. Angular normally creates and shares one instance when it is first needed, unless a closer provider overrides it. `HttpClient` performs HTTP operations; the generic type describes the expected response but does not validate it at runtime.

### Injecting the service into a component

```ts
import { AsyncPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { DeviceService } from './device.service';

@Component({
  selector: 'app-device-list',
  standalone: true,
  imports: [AsyncPipe],
  template: `
    @if (devices$ | async; as devices) {
      @for (device of devices; track device.id) {
        <p>{{ device.name }} — {{ device.online ? 'Online' : 'Offline' }}</p>
      }
    }
  `,
})
export class DeviceListComponent {
  private deviceService = inject(DeviceService);
  devices$ = this.deviceService.getDevices();
}
```

The `AsyncPipe` subscribes and manages cleanup. Angular 17 or later is required for the shown `@if` and `@for` syntax. A real screen should also show loading, empty, and error states.

### Providing configuration and HttpClient

```ts
// api-config.ts
import { InjectionToken } from '@angular/core';
export const API_BASE_URL = new InjectionToken<string>('API_BASE_URL');

// app.config.ts
import { ApplicationConfig } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { API_BASE_URL } from './api-config';

export const appConfig: ApplicationConfig = {
  providers: [
    provideHttpClient(),
    { provide: API_BASE_URL, useValue: '/api' },
  ],
};
```

The token lets Angular inject a configuration value without hardcoding it in every service. `provideHttpClient()` registers the providers needed by `HttpClient`. This example uses a relative URL; deployment or environment configuration can supply another value.

## 5. Example data flows

### Displaying and updating a device

1. `DeviceListComponent` requests the initial list through `DeviceService`.
2. `DeviceService` uses injected `HttpClient` to call the backend.
3. The component displays the response and passes each device to a card.
4. `LiveUpdatesService` receives subsequent updates from the backend.
5. A component or shared state service applies each update to the matching device and the view refreshes.

Live connections need lifecycle management: handle disconnects, reconnects, duplicate or out-of-order updates, and stale readings. The exact strategy depends on the backend protocol.

### Sending a command

1. A user selects an action in `DeviceControlsComponent`.
2. `DeviceCommandService` submits the command to the backend.
3. The UI shows a pending status while the backend processes it.
4. A later response, status request, or live event reports whether the device actually executed the command.
5. The component displays success, failure, or timeout; it does not treat acceptance as execution.

The backend must authorize commands and validate inputs. UI permissions and route guards improve navigation but do not replace backend security.

## 6. Dependency injection scope

- **Root:** `providedIn: 'root'` is appropriate for services shared across the application, such as authentication or a common device API service.
- **Component:** adding a service to a component's `providers` creates a separate instance for each component instance. This can isolate state for a particular device detail view.
- **Route:** route providers make a dependency available to that route and its descendants. Their lifetime can extend beyond a visit, so do not assume that leaving the route immediately destroys its service.

For example, a component-scoped state service may be appropriate when two open device panels must maintain independent filters. A root-scoped state service is more suitable if multiple screens need the same shared device list.

## 7. Routing and lazy loading

The app can load the main dashboard eagerly and load less frequently used screens on demand:

```ts
import { Routes } from '@angular/router';
import { DashboardComponent } from './dashboard.component';

export const routes: Routes = [
  { path: '', component: DashboardComponent },
  {
    path: 'devices/:id',
    loadComponent: () => import('./device-detail.component').then(m => m.DeviceDetailComponent),
  },
  {
    path: 'alerts',
    loadComponent: () => import('./alerts.component').then(m => m.AlertsComponent),
  },
];
```

Register the routes with `provideRouter(routes)` and include a router outlet. Lazy loading can reduce initial JavaScript but may add a wait on first navigation. Authentication and authorization still need to be enforced by the backend.

## 8. Common interview questions

**What did you build?** A dashboard to view device readings, status, alerts, and supported commands. Describe your own contribution specifically.

**Why use services?** They keep API access, shared state, and connection logic reusable and separate from presentation. Angular DI also makes dependencies easier to replace in tests.

**Which objects are injectable?** Examples include `DeviceService`, `HttpClient`, and the value associated with `API_BASE_URL`. Components consume them through Angular DI.

**Why use observables?** They compose HTTP responses and ongoing live updates with operators such as `map`, `filter`, and `switchMap`; subscriptions also support cleanup.

**How do you handle a device going offline?** Display the last-seen time and stale or offline status, disable or explain unavailable actions as appropriate, and handle command failures reported by the backend.

**How would you test it?** Test components using fake services; test API services using Angular's HTTP testing utilities; test live update and command-status handling with controlled observable inputs.

**What was a challenge?** Use a real example from your work. For this sample, a possible challenge is handling reconnects and ensuring an older sensor reading does not overwrite a newer one.
