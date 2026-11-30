import { Component, OnInit } from '@angular/core';
import { InsightsApiService, Insight } from '../core/api/api.services';

@Component({ selector: 'app-insights', standalone: true, template: `
 <div class="page-heading"><div><span class="eyebrow">INTELLIGENCE FOR A LIGHTER FOOTPRINT</span><h1>AI insights</h1><p>Personalised ideas to help your home become more energy efficient.</p></div><span class="ai-badge">✧ AI POWERED</span></div>
 <div class="insight-hero"><div class="sparkle">✧</div><div><span class="eyebrow">YOUR ENERGY COACH</span><h2>A little change can make<br> a meaningful difference.</h2><p>Based on your recent home telemetry, here are a few opportunities worth exploring.</p></div><div class="hero-orbit"></div></div>
 <div class="section-heading"><div><h2>Recommendations</h2><p>Suggestions generated from your home's energy patterns.</p></div><span class="count-label">{{ insights.length }} SUGGESTIONS</span></div>
 <div class="insight-grid">@for (insight of insights; track insight.id) { <article class="insight-card"><div class="insight-meta"><span class="category">{{ insight.category }}</span><span class="impact" [class.high]="insight.impact === 'High'">{{ insight.impact }} impact</span></div><div class="insight-symbol">✧</div><h3>{{ insight.title }}</h3><p>{{ insight.description }}</p><div class="saving"><small>POTENTIAL SAVING</small><b>{{ insight.saving }}</b></div><button class="text-button">Explore recommendation <span>→</span></button></article> }</div>
 <p class="disclaimer">Estimates are illustrative in demo mode. Actual savings depend on household behaviour, device efficiency and energy tariffs.</p>`
})
export class InsightsComponent implements OnInit {
 insights: Insight[] = [];
 constructor(private api: InsightsApiService) {}
 ngOnInit(): void { this.api.list().subscribe(items => this.insights = items); }
}
