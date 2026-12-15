import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/auth/auth.service';

@Component({
  selector: 'app-shell', standalone: true, imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
  <div class="app-shell">
    <aside class="sidebar">
      <a class="brand" routerLink="/devices"><span class="brand-mark">w</span><span> Home Energy <small>SMART HOME ENERGY</small></span></a>
      <div class="nav-label">WORKSPACE</div>
      <nav>
        <a routerLink="/devices" routerLinkActive="active"><span class="nav-icon">▦</span> Devices</a>
        <a routerLink="/usage" routerLinkActive="active"><span class="nav-icon">⌁</span> Power usage</a>
        <a routerLink="/automation" routerLinkActive="active"><span class="nav-icon">◷</span> Automation</a>
        <a routerLink="/insights" routerLinkActive="active"><span class="nav-icon">✧</span> AI insights <span class="new-pill">NEW</span></a>
      </nav>
      <div class="sidebar-bottom"><div class="house-card"><span class="online-dot"></span><div><b>Home connected</b><small>All systems operational</small></div></div>
        <div class="profile"><div class="avatar">{{ auth.currentUser()?.displayName?.slice(0,1)?.toUpperCase() || 'U' }}</div><div class="profile-text"><b>{{ auth.currentUser()?.displayName || 'Home owner' }}</b><small>Home administrator</small></div><button class="icon-button" aria-label="Log out" (click)="auth.logout()">↗</button></div>
      </div>
    </aside>
    <main class="main-area"><header class="topbar"><div><span class="crumb">MY HOME</span><span class="crumb-sep">/</span><b>Energy dashboard</b></div><div class="topbar-right"><span class="live-status"><i></i> Live overview</span><span class="date-label">⌁ &nbsp; Your home</span></div></header>
      <section class="page-content"><router-outlet /></section>
      <footer class="footer">HOME ENERGY <span>·</span> SMARTER ENERGY, EVERY DAY</footer>
    </main>
  </div>`
})
export class ShellComponent { constructor(public auth: AuthService) {} }
