# Angular Interview Guide: Async Programming, RxJS, Dependency Injection and Lazy Loading

This guide builds on `ANGULAR_INTERVIEW_GUIDE.md`. Examples use TypeScript and modern standalone Angular. Each code block is an independent example unless noted otherwise.

## 1. Promises

A **Promise** represents the eventual result of one asynchronous operation. It starts pending, then settles once: either **fulfilled** with a value or **rejected** with an error. A settled promise cannot change state again. Its callbacks run asynchronously, even if it has already settled.

```ts
function getUser(id: number): Promise<{ id: number; name: string }> {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (id <= 0) {
        reject(new Error('Invalid user ID'));
        return;
      }
      resolve({ id, name: 'Asha' });
    }, 500);
  });
}

getUser(1)
  .then(user => console.log(user.name))
  .catch(error => console.error(error))
  .finally(() => console.log('Finished'));
```

The promise executor runs immediately. `.then()` returns a new promise, allowing transformations and asynchronous operations to be chained. Throwing in a handler rejects the returned promise; returning a value fulfills it.

### async/await and error handling

`async` functions always return a promise. `await` pauses that function until the promise settles; it does not block the JavaScript thread.

```ts
async function showUser(): Promise<void> {
  try {
    const user = await getUser(1);
    console.log(user.name);
  } catch (error) {
    console.error('Could not load user', error);
  }
}
```

For independent operations, start them together: `const [user, orders] = await Promise.all([getUser(1), getOrders(1)]);`. `Promise.all` rejects when any input rejects; `Promise.allSettled` waits for all outcomes. Here `getOrders` represents another promise-returning function. Promises do not have built-in cancellation; an underlying operation may support cancellation separately, for example `fetch` with `AbortController`.

## 2. Observables

An **Observable** describes a source of notifications over time. It can emit zero, one, or many values, then optionally complete or error. After completion or error it emits nothing else. Unlike a promise, an observable may never complete.

```ts
import { Observable } from 'rxjs';

const ticks$ = new Observable<number>(subscriber => {
  let count = 0;
  const timer = setInterval(() => subscriber.next(++count), 1000);
  return () => clearInterval(timer); // Teardown on unsubscribe or termination
});

const subscription = ticks$.subscribe({
  next: value => console.log(value),
  error: error => console.error(error),
  complete: () => console.log('Done'),
});

// When no longer needed:
subscription.unsubscribe();
```

The `$` suffix is a common naming convention for observables, not a language requirement. `subscribe` starts execution for a typical **cold** observable. Each subscription to the example creates its own timer. A **hot** source can produce values independently of a subscriber, and subscribers may share the same producer. An observable can emit synchronously or asynchronously.

| Feature | Promise | Observable |
|---|---|---|
| Results | One fulfillment value or rejection | Zero to many values, then optional completion or error |
| Execution | Underlying work commonly starts immediately | Cold sources start per subscription; hot sources can already be running |
| Cancellation | No built-in promise cancellation | Unsubscribe invokes source teardown; actual cancellation depends on the source |
| Composition | `then`, `catch`, `Promise.all` | RxJS operators and combination functions |

### Observables in Angular

`HttpClient` returns cold observables. Each subscription normally makes a separate HTTP request; unsubscribing from an in-progress request aborts it. HTTP observables normally complete after the response, while sources such as form changes can continue indefinitely.

```ts
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';

interface Product { id: number; name: string }

@Injectable({ providedIn: 'root' })
export class ProductService {
  private http = inject(HttpClient);
  getProducts() {
    return this.http.get<Product[]>('/api/products');
  }
}
```

Configure HTTP once in a standalone app with `provideHttpClient()` in application providers. The generic describes the expected TypeScript type; it does not validate the server response at runtime.

Use the `AsyncPipe` in templates to subscribe and clean up automatically:

```ts
import { AsyncPipe } from '@angular/common';
import { Component, inject } from '@angular/core';

@Component({
  selector: 'app-products',
  standalone: true,
  imports: [AsyncPipe],
  template: `
    @if (products$ | async; as products) {
      @for (product of products; track product.id) {
        <p>{{ product.name }}</p>
      }
    }
  `,
})
export class ProductsComponent {
  products$ = inject(ProductService).getProducts();
}
```

Built-in `@if` and `@for` require Angular 17 or later. For imperative subscriptions, `takeUntilDestroyed()` from `@angular/core/rxjs-interop` can tie cleanup to the component's destruction; call it in an injection context such as a field initializer or constructor, or pass a `DestroyRef` explicitly. Unsubscribing matters especially for long-lived sources. Avoid subscribing repeatedly in a template: separate subscriptions to a cold HTTP observable can trigger separate requests.

## 3. RxJS and common operators

**RxJS** is a library for composing asynchronous and event-based programs using observables. An operator takes a source observable and returns a new observable. `pipe` applies operators in order; the pipeline executes when subscribed to.

```ts
import { of, filter, map } from 'rxjs';

of(1, 2, 3, 4).pipe(
  filter(n => n % 2 === 0),
  map(n => n * 10),
).subscribe(console.log); // 20, 40
```

### Transform, filter, and inspect

| Operator | Purpose | Example |
|---|---|---|
| `map` | Transform each value | `map(user => user.name)` |
| `filter` | Keep values matching a condition | `filter(n => n > 0)` |
| `tap` | Perform a side effect without transforming values | `tap(value => console.log(value))` |
| `debounceTime` | Wait for a quiet period before emitting the latest value | `debounceTime(300)` for search input |
| `distinctUntilChanged` | Skip consecutive equal values | `distinctUntilChanged()` |
| `take` | Emit a limited number of values and complete | `take(1)` |
| `finalize` | Run cleanup on completion, error, or unsubscribe | `finalize(() => console.log('finished'))` |

`distinctUntilChanged()` uses reference equality for objects by default; provide a comparator if comparing object contents. Use `tap` for logging or other side effects, not for changing stream values.

### Flattening operators: choosing how to handle overlapping work

These operators map each outer value to an inner observable, such as an HTTP request, and subscribe to it.

| Operator | When a new outer value arrives | Typical use |
|---|---|---|
| `switchMap` | Unsubscribes from the previous inner observable and switches to the new one | Search, where only the latest result matters |
| `mergeMap` | Runs inner observables concurrently | Independent requests that may finish out of order |
| `concatMap` | Queues inner observables and processes them in order | Ordered writes |
| `exhaustMap` | Ignores new values while the current inner observable is active | Ignore repeated submit clicks while saving |

Unsubscribing can abort an HTTP request, but it cannot guarantee that a server has not already processed it. Do not assume `switchMap` safely cancels a write on the server.

### Search example

```ts
import { HttpClient } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { AsyncPipe } from '@angular/common';
import { catchError, debounceTime, distinctUntilChanged, of, switchMap } from 'rxjs';

interface SearchResult { id: number; name: string }

@Component({
  selector: 'app-search',
  standalone: true,
  imports: [ReactiveFormsModule, AsyncPipe],
  template: `
    <input [formControl]="query" placeholder="Search products">
    @if (results$ | async; as results) {
      @for (result of results; track result.id) { <p>{{ result.name }}</p> }
    }
  `,
})
export class SearchComponent {
  private http = inject(HttpClient);
  query = new FormControl('', { nonNullable: true });
  results$ = this.query.valueChanges.pipe(
    debounceTime(300),
    distinctUntilChanged(),
    switchMap(term => term.trim()
      ? this.http.get<SearchResult[]>('/api/search', { params: { q: term } }).pipe(
          catchError(error => {
            console.error('Search failed', error);
            return of([] as SearchResult[]);
          }),
        )
      : of([] as SearchResult[])),
  );
}
```

`valueChanges` emits after changes; it does not automatically emit the initial control value. Placing `catchError` inside `switchMap` handles one request failure while keeping the input stream alive. The fallback above displays an empty list; a production UI may instead show an error state.

### Combining streams and errors

- `combineLatest([a$, b$])` emits the latest values whenever either changes, after both have emitted at least once.
- `forkJoin([a$, b$])` emits each source's last value once all have emitted and completed; useful for finite HTTP requests. If a source never completes, it cannot produce the combined result.
- `catchError` replaces an errored stream with another observable. An error terminates the source that failed; recovery continues through the replacement.
- `retry(2)` resubscribes up to two times after failures. Use carefully for non-idempotent writes.
- `shareReplay({ bufferSize: 1, refCount: true })` shares a subscription and replays the latest value to later subscribers. Understand caching and source lifetime before using it; a successfully completed source can remain cached.

### Subjects

A `Subject` is both an observable and an observer: callers can use `next` to broadcast values to current subscribers. A `BehaviorSubject` requires an initial value and supplies its current value to new subscribers. Expose `subject.asObservable()` to consumers and keep `next` private when building shared service state. A subject does not automatically replay past values; choose a replaying type only when needed.

## 4. Dependency injection (DI)

A **dependency** is something a class needs, such as a service. **Dependency injection** means Angular's injector supplies that dependency instead of the class creating it with `new`. A **provider** tells the injector how to obtain a value for a **token**. This makes dependencies easier to replace, configure, and test.

```ts
import { Component, Injectable, inject } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class CartService {
  private items: string[] = [];
  add(name: string): void { this.items.push(name); }
  get count(): number { return this.items.length; }
}

@Component({
  selector: 'app-cart-button',
  standalone: true,
  template: `<button (click)="cart.add('Book')">Items: {{ cart.count }}</button>`,
})
export class CartButtonComponent {
  protected cart = inject(CartService);
}
```

`providedIn: 'root'` makes the service available through the root injector and normally shares one instance throughout the application unless a nearer provider overrides it. Angular creates it when requested. Constructor injection is also common: `constructor(public cart: CartService) {}`. Use `inject()` in an injection context, such as a field initializer or constructor, not in an arbitrary method called later.

### Scope and hierarchy

Angular looks for a matching token in the relevant injector hierarchy; a nearer provider can override a more distant one.

- **Root provider:** shared application-wide by default; suitable for authentication or global configuration.
- **Component provider:** `providers: [CartService]` in component metadata gives each component instance its own service instance, shared with descendants that do not override it. Its lifecycle is tied to that component's injector.
- **Route provider:** a route's `providers` supplies dependencies to that route and its descendants. Route injector lifetime can extend beyond a single visit, so do not assume navigation away immediately destroys its services.

A component-level provider is useful for isolated state, but it can surprise you if you expected all components to share a cart.

### Provider types and tokens

```ts
import { InjectionToken, inject } from '@angular/core';

interface ApiConfig { baseUrl: string }
export const API_CONFIG = new InjectionToken<ApiConfig>('api.config');

// In application configuration providers:
// { provide: API_CONFIG, useValue: { baseUrl: '/api' } }

// In a service or component field initializer:
// private config = inject(API_CONFIG);
```

Interfaces disappear at runtime, so use an `InjectionToken` for interface-shaped values. Providers can use `useClass` to select an implementation, `useValue` for a fixed value, `useFactory` to construct a value, or `useExisting` to alias an existing token. For testing, configure a fake under the same token, for example `{ provide: CartService, useValue: fakeCart }` in `TestBed`.

## 5. Lazy loading

Lazy loading delays downloading feature code until it is needed. Angular's router can load standalone components or groups of routes through dynamic `import()`. This can reduce the initial JavaScript download, at the cost of a later network request and possible delay when navigating.

### Lazy-load a standalone component

```ts
// app.routes.ts
import { Routes } from '@angular/router';
import { HomeComponent } from './home.component';

export const routes: Routes = [
  { path: '', component: HomeComponent }, // Eager
  {
    path: 'products',
    loadComponent: () => import('./products.component').then(m => m.ProductsComponent),
  },
];
```

Register routes with `provideRouter(routes)` and include `<router-outlet />` in the root component, importing `RouterOutlet`. The example assumes the files export the named components shown. A direct static import of the lazy component elsewhere in eagerly loaded code can defeat the intended split.

### Lazy-load a group of routes

```ts
// app.routes.ts
import { Routes } from '@angular/router';
export const routes: Routes = [
  { path: 'admin', loadChildren: () => import('./admin/admin.routes').then(m => m.ADMIN_ROUTES) },
];

// admin/admin.routes.ts
import { Routes } from '@angular/router';
export const ADMIN_ROUTES: Routes = [
  { path: '', loadComponent: () => import('./admin-home.component').then(m => m.AdminHomeComponent) },
  { path: 'users', loadComponent: () => import('./admin-users.component').then(m => m.AdminUsersComponent) },
];
```

These routes correspond to `/admin` and `/admin/users`. Older NgModule-based applications also use `loadChildren` to load a feature module. Angular can preload lazy routes in the background using a router preloading strategy, trading earlier bandwidth for faster later navigation. Lazy loading is a performance technique, not authorization: protect sensitive data on the server and use route guards for navigation behavior.

## 6. Quick interview practice

1. **Promise vs observable?** A promise settles once; an observable can emit multiple values and supports subscription teardown and RxJS composition.
2. **When does an HTTP request start?** A typical Angular `HttpClient` observable sends it on subscription; separate subscriptions normally send separate requests.
3. **Which operator for autocomplete?** `debounceTime`, `distinctUntilChanged`, and `switchMap` commonly keep only the latest search active.
4. **`switchMap` vs `concatMap`?** Switch to the newest inner stream versus queue each inner stream in order.
5. **Why inject a service?** Angular manages how it is provided, shared, and replaced, making consumers easier to configure and test.
6. **Why did a service get a second instance?** Check for a nearer component or route provider that overrides the root provider.
7. **`loadComponent` vs `loadChildren`?** The first loads a routed component; the second loads child routes or a feature NgModule.

## Further reading

- [Angular dependency providers](https://angular.dev/guide/di/dependency-injection-providers)
- [Angular route loading strategies](https://angular.dev/guide/routing/loading-strategies)
- [RxJS `shareReplay`](https://rxjs.dev/api/operators/shareReplay)
- [RxJS operators](https://rxjs.dev/guide/operators)
