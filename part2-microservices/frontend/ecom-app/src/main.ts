import { bootstrapApplication } from '@angular/platform-browser';
 import { provideRouter } from '@angular/router';
 import { provideHttpClient, withInterceptors } from '@angular/common/http';
 import { AppComponent, routes } from './app';
 import { auth, bearerInterceptor } from './auth';
 auth.init({ onLoad: 'check-sso', pkceMethod: 'S256', checkLoginIframe: false })
   .then(() => bootstrapApplication(AppComponent, {providers: [provideRouter(routes), provideHttpClient(withInterceptors([bearerInterceptor]))]}))
   .catch(() => { document.body.textContent = 'Connexion à Keycloak impossible. Vérifiez le serveur et le client ecom-ui.'; });
