import { Component, OnInit } from '@angular/core';
import { AutomationApiService, AutomationRule } from '../core/api/api.services';

@Component({ selector: 'app-automation', standalone: true, template: `
 <div class="page-heading"><div><span class="eyebrow">LET YOUR HOME DO THE WORK</span><h1>Automation</h1><p>Create routines that reduce waste and make everyday living effortless.</p></div><button class="primary-button" (click)="showCreate = !showCreate">＋ New automation</button></div>
 @if (showCreate) { <div class="panel create-hint"><b>Automation builder</b><p>Connect your rules service to create schedules, triggers and device actions. This form is a UI placeholder for now.</p><button class="outline-button" (click)="showCreate = false">Close</button></div> }
 <div class="automation-summary"><div><span class="metric-label">ACTIVE AUTOMATIONS</span><b>{{ activeCount }} <small>/ {{ rules.length }}</small></b></div><div class="summary-icon">◷</div><p>Your routines are helping your home use energy more thoughtfully.</p></div>
 <div class="section-heading"><div><h2>Your routines</h2><p>Switch automations on or off at any time.</p></div><span class="count-label">{{ rules.length }} RULES</span></div>
 <div class="rule-list">@for (rule of rules; track rule.id) { <article class="rule-card"><div class="rule-icon">◷</div><div class="rule-content"><div class="rule-title"><h3>{{ rule.name }}</h3><span class="status" [class.paused]="!rule.enabled">{{ rule.enabled ? 'Active' : 'Paused' }}</span></div><p>{{ rule.description }}</p><small>◷ &nbsp;{{ rule.schedule }}</small></div><button class="toggle rule-toggle" [class.checked]="rule.enabled" (click)="toggle(rule)" [attr.aria-label]="'Toggle ' + rule.name"><span></span></button><button class="more-button" aria-label="More options">···</button></article> }</div>
 <div class="info-banner"><span>✦</span><div><b>Small routines, meaningful savings</b><p>Automations can help reduce unnecessary energy use without changing your daily habits.</p></div></div>`
})
export class AutomationComponent implements OnInit {
 rules: AutomationRule[] = []; showCreate = false;
 constructor(private api: AutomationApiService) {}
 ngOnInit(): void { this.api.list().subscribe(items => this.rules = items); }
 get activeCount(): number { return this.rules.filter(r => r.enabled).length; }
 toggle(rule: AutomationRule): void { this.api.setEnabled(rule.id, !rule.enabled).subscribe(() => rule.enabled = !rule.enabled); }
}
