import Keycloak from 'keycloak-js';
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { HttpInterceptorFn } from '@angular/common/http';
import { defer, switchMap, throwError } from 'rxjs';

export const auth = new Keycloak({
  url: 'http://127.0.0.1:8080',
  realm: 'enset-realm',
  clientId: 'ecom-ui'
});

export const INVENTORY = 'http://127.0.0.1:8087/api/';
export const ORDERS = 'http://127.0.0.1:8088/api/';

export const hasRole = (role: string): boolean =>
  !!auth.authenticated && auth.hasRealmRole(role);

export const guard: CanActivateFn = async (route, state) => {
  const router = inject(Router);
  if (!auth.authenticated) {
    await auth.login({ redirectUri: window.location.origin + state.url });
    return false;
  }

  const roles = route.data['roles'] as string[];
  return roles.every(hasRole) || router.createUrlTree(['/access-denied']);
};

export const bearerInterceptor: HttpInterceptorFn = (request, next) => {
  const url = new URL(request.url, window.location.origin);
  const isApiRequest = [INVENTORY, ORDERS].some(base => {
    const api = new URL(base);
    return url.origin === api.origin && url.pathname.startsWith(api.pathname);
  });
  if (!isApiRequest) return next(request);
  if (!auth.authenticated) {
    return throwError(() => new Error('Authentification requise.'));
  }

  return defer(() => auth.updateToken(30)).pipe(
    switchMap(() => {
      const token = auth.token;
      if (!token) return throwError(() => new Error('Session expirée. Reconnectez-vous.'));
      return next(request.clone({ setHeaders: { Authorization: `Bearer ${token}` } }));
    })
  );
};
