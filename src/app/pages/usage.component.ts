import { Component, OnInit } from '@angular/core';
import { UsageApiService, UsagePoint } from '../core/api/api.services';

@Component({ selector: 'app-usage', standalone: true, template: `
 <div class="page-heading"><div><span class="eyebrow">UNDERSTAND YOUR FOOTPRINT</span><h1>Power usage</h1><p>Explore your home's energy consumption and spot patterns over time.</p></div><button class="select-button">This week⌄</button></div>
 <div class="metric-grid three"><div class="metric-card"><span class="metric-label">ENERGY THIS WEEK</span><b>148.2 <small>kWh</small></b><small class="positive">↓ 6.4% vs last week</small></div><div class="metric-card"><span class="metric-label">AVERAGE PER DAY</span><b>21.2 <small>kWh</small></b><small>Daily energy consumption</small></div><div class="metric-card"><span class="metric-label">ESTIMATED COST</span><b>€31.12</b><small>Based on your current tariff</small></div></div>
 <section class="panel chart-panel"><div class="panel-heading"><div><h2>Energy consumption</h2><p>Daily electricity usage · kilowatt-hours</p></div><span class="chart-legend"><i></i> This week</span></div><div class="chart"><div class="y-axis"><span>30</span><span>20</span><span>10</span><span>0</span></div><div class="chart-area"><div class="grid-lines"><i></i><i></i><i></i><i></i></div><div class="bars">@for (point of points; track point.label) { <div class="bar-wrap"><div class="bar" [style.height.%]="point.kwh / 30 * 100"><span>{{ point.kwh }}</span></div><small>{{ point.label }}</small></div> }</div></div></div></section>
 <div class="section-heading"><div><h2>Usage breakdown</h2><p>Where your energy goes.</p></div></div><div class="panel breakdown">
 @for (item of breakdown; track item.name) { <div class="break-row"><span class="break-icon">{{ item.icon }}</span><div class="break-main"><div><b>{{ item.name }}</b><span>{{ item.value }} kWh</span></div><div class="progress"><i [style.width.%]="item.pct"></i></div></div><strong>{{ item.pct }}%</strong></div> }
 </div>` })
export class UsageComponent implements OnInit {
 points: UsagePoint[] = [];
 breakdown = [{name:'Heating & cooling',value:62.2,pct:42,icon:'⌁'},{name:'Kitchen appliances',value:38.5,pct:26,icon:'▤'},{name:'Lighting',value:26.7,pct:18,icon:'☼'},{name:'Other devices',value:20.8,pct:14,icon:'⌑'}];
 constructor(private api: UsageApiService) {}
 ngOnInit(): void { this.api.summary().subscribe(data => this.points = data); }
}
