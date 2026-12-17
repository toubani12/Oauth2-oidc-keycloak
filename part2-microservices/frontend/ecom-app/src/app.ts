import { Component, inject, OnInit } from '@angular/core';
 import { CommonModule } from '@angular/common';
 import { RouterLink, RouterOutlet, Routes, ActivatedRoute } from '@angular/router';
 import { HttpClient, HttpErrorResponse } from '@angular/common/http';
 import { auth, hasRole, guard, INVENTORY, ORDERS } from './auth';
 interface Product {id:string;name:string;price:number;quantity:number}
 interface Order {id:string;date:string;state:string}
 interface Line {productId:string;name:string;quantity:number;unitPrice:number;total:number}
 interface Detail extends Order {items:Line[];total:number}
 const errorText = (error: unknown): string => {
   if (error instanceof HttpErrorResponse && error.status) {
     return `Requête impossible (HTTP ${error.status}).`;
   }
   return 'Requête impossible. Vérifiez la connexion ou reconnectez-vous.';
 };
 @Component({standalone:true,selector:'app-home',template:`<section class="panel"><h1>Application e-commerce sécurisée</h1><p>Authentification OIDC, contrôle par rôle et transmission du JWT entre microservices.</p><p>Connectez-vous pour accéder aux modules autorisés.</p></section>`})
 export class HomeComponent {}
 @Component({standalone:true,imports:[CommonModule],template:`<h1>Produits</h1><p class="error" *ngIf="error">{{error}}</p><p *ngIf="loading">Chargement…</p><div class="table-scroll" *ngIf="!loading && !error"><div class="table-scroll"><table><thead><tr><th>ID</th><th>Nom</th><th>Prix (MAD)</th><th>Stock</th></tr></thead><tbody><tr *ngFor="let p of products"><td>{{p.id}}</td><td>{{p.name}}</td><td>{{p.price | number:'1.2-2'}}</td><td>{{p.quantity}}</td></tr></tbody></table></div>`})
 export class ProductsComponent implements OnInit {
   private http=inject(HttpClient); products:Product[]=[]; error=''; loading=true;
   ngOnInit(){this.http.get<Product[]>(INVENTORY+'products').subscribe({next:v=>{this.products=v;this.loading=false;},error:e=>{this.error=errorText(e);this.loading=false;}});}
 }
 @Component({standalone:true,imports:[CommonModule,RouterLink],template:`<h1>Commandes</h1><p class="error" *ngIf="error">{{error}}</p><p *ngIf="loading">Chargement…</p><div class="table-scroll" *ngIf="!loading && !error"><div class="table-scroll"><table><thead><tr><th>ID</th><th>Date</th><th>État</th><th>Détails</th></tr></thead><tbody><tr *ngFor="let o of orders"><td>{{o.id}}</td><td>{{o.date}}</td><td>{{o.state}}</td><td><a [routerLink]="['/orders',o.id]">Consulter</a></td></tr></tbody></table></div>`})
 export class OrdersComponent implements OnInit {
   private http=inject(HttpClient); orders:Order[]=[]; error=''; loading=true;
   ngOnInit(){this.http.get<Order[]>(ORDERS+'orders').subscribe({next:v=>{this.orders=v;this.loading=false;},error:e=>{this.error=errorText(e);this.loading=false;}});}
 }
 @Component({standalone:true,imports:[CommonModule,RouterLink],template:`<a routerLink="/orders">Retour aux commandes</a><p class="error" *ngIf="error">{{error}}</p><p *ngIf="loading">Chargement…</p><section *ngIf="detail as d"><h1>Commande {{d.id}}</h1><p>{{d.date}} · {{d.state}}</p><div class="table-scroll"><table><thead><tr><th>Produit</th><th>Quantité</th><th>Prix unitaire</th><th>Total (MAD)</th></tr></thead><tbody><tr *ngFor="let i of d.items"><td>{{i.name}}</td><td>{{i.quantity}}</td><td>{{i.unitPrice | number:'1.2-2'}}</td><td>{{i.total | number:'1.2-2'}}</td></tr></tbody></table></div><h2>Total : {{d.total | number:'1.2-2'}} MAD</h2><p class="hint">Les noms des produits proviennent du service Inventory via OpenFeign.</p></section>`})
 export class DetailComponent implements OnInit {
   private http=inject(HttpClient); private route=inject(ActivatedRoute); detail?:Detail; error='';loading=true;
   ngOnInit(){this.http.get<Detail>(ORDERS+'orders/'+encodeURIComponent(this.route.snapshot.paramMap.get('id')!)).subscribe({next:v=>{this.detail=v;this.loading=false;},error:e=>{this.error=errorText(e);this.loading=false;}});}
 }
 @Component({standalone:true,imports:[CommonModule],template:`<h1>Clients</h1><section class="panel"><p>Route de démonstration réservée au rôle USER.</p><p>Aucun microservice client n'est requis pour cette activité.</p></section>`})
 export class CustomersComponent {}
 @Component({
   standalone: true,
   imports: [RouterLink],
   template: `<section class="panel"><h1>Accès refusé</h1>
     <p>Votre compte ne dispose pas du rôle requis pour cette page.</p>
     <a routerLink="/">Retour à l’accueil</a></section>`
 })
 export class AccessDeniedComponent {}
 export const routes:Routes=[{path:'',component:HomeComponent},{path:'products',component:ProductsComponent,canActivate:[guard],data:{roles:['ADMIN']}},{path:'customers',component:CustomersComponent,canActivate:[guard],data:{roles:['USER']}},{path:'orders',component:OrdersComponent,canActivate:[guard],data:{roles:['USER']}},{path:'orders/:id',component:DetailComponent,canActivate:[guard],data:{roles:['USER']}},{path:'access-denied',component:AccessDeniedComponent},{path:'**',redirectTo:''}];
 @Component({selector:'app-root',standalone:true,imports:[CommonModule,RouterLink,RouterOutlet],template:`<header><a routerLink="/" class="brand">ENSET · Secure Commerce</a><nav><a routerLink="/products" *ngIf="role('ADMIN')">Produits</a><a routerLink="/customers" *ngIf="role('USER')">Clients</a><a routerLink="/orders" *ngIf="role('USER')">Commandes</a></nav><div class="session"><span *ngIf="loggedIn">{{username}}</span><button *ngIf="!loggedIn" (click)="login()">Connexion</button><button *ngIf="loggedIn" (click)="logout()">Déconnexion</button></div></header><main><router-outlet/></main><footer>Badr Eddine Toubani · SDIA · Systèmes distribués · Activité 5</footer>`})
 export class AppComponent {
   role=hasRole; get loggedIn(){return !!auth.authenticated;} get username(){return auth.tokenParsed?.['preferred_username']||'';}
   login(){return auth.login({redirectUri:window.location.origin+'/'});}
   logout(){return auth.logout({redirectUri:window.location.origin+'/'});}
 }
