import "zone.js";
import "@angular/compiler";
import { Component, inject, ChangeDetectorRef } from "@angular/core";
import { bootstrapApplication } from "@angular/platform-browser";
import { FormsModule } from "@angular/forms";
import { CommonModule } from "@angular/common";
import { start, today, dateLabel, list, save, remove, warn } from "./session";

const stages = ["To do", "In progress", "Done"];
const seed = [
  [
    "Map the checkout journey",
    "Research",
    0,
    "High",
    -1,
    "Review mobile drop-off points with the product team.",
  ],
  ["Draft release notes", "Content", 0, "Medium", 3],
  ["Plan usability sessions", "Research", 0, "Low", 6],
  ["Build the product gallery", "Engineering", 1, "High", 0],
  ["Refine onboarding screens", "Design", 1, "Medium", 2],
  ["Test order confirmation", "Engineering", 1, "Low", 5],
  ["Approve colour palette", "Design", 2, "Medium", -2],
  ["Publish launch brief", "Content", 2, "High", -1],
].map(([title, category, index, priority, days, notes]) => ({
  title,
  category,
  status: stages[index],
  priority,
  eventDate: today(days),
  notes,
}));

class Board {
  view = inject(ChangeDetectorRef);
  stages = stages;
  tasks = [];
  filter = "";
  query = "";
  reminders = false;
  dateLabel = dateLabel;
  today = today;
  async ngOnInit() {
    await this.refresh();
  }
  async refresh() {
    try {
      this.tasks = await list();
      this.view.markForCheck();
    } catch (e) {
      warn(e.message);
    }
  }
  get categories() {
    return [...new Set(this.tasks.map((t) => t.category))].sort();
  }
  get completed() {
    return this.tasks.filter((t) => t.status === "Done").length;
  }
  due(t) {
    return t.status !== "Done" && t.eventDate <= today();
  }
  get alerts() {
    return this.tasks.filter((t) => this.due(t)).length;
  }
  cards(stage) {
    return this.tasks.filter(
      (t) =>
        t.status === stage &&
        (!this.filter || t.category === this.filter) &&
        (!this.reminders || this.due(t)) &&
        t.title.toLowerCase().includes(this.query.toLowerCase()),
    );
  }
  edit(task) {
    this.draft = task
      ? { ...task }
      : {
          title: "",
          priority: "Medium",
          category: this.filter,
          status: stages[0],
          eventDate: today(),
          notes: "",
        };
  }
  async commit(task, deleting = false) {
    if (this.busy) return;
    this.busy = true;
    try {
      if (deleting) {
        if (!confirm("Delete this task?")) return;
        await remove(task.id);
      } else await save(task);
      this.draft = null;
      await this.refresh();
      if (!this.categories.includes(this.filter)) this.filter = "";
    } catch (e) {
      warn(e.message);
    } finally {
      this.busy = false;
      this.view.markForCheck();
    }
  }
  advance(t) {
    this.commit({ ...t, status: stages[(stages.indexOf(t.status) + 1) % 3] });
  }
}
Component({
  selector: "app-root",
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
<div class="row heading"><div><small>WORKSPACE / BOARD</small><h1>My tasks</h1></div>
<button class="primary" (click)="edit()">＋ New task</button></div>
<section class="banner row">
<div><small>BOARD PROGRESS</small><h2>{{completed}} of {{tasks.length}} tasks complete</h2>
<progress [max]="tasks.length||1" [value]="completed"></progress></div>
<button [class.active]="reminders" (click)="reminders=!reminders">{{reminders?'Show all tasks':alerts+' due today or overdue'}} →</button>
</section>
<div class="row filters"><input placeholder="Search tasks…" aria-label="Search tasks" [(ngModel)]="query">
<select aria-label="Category" [(ngModel)]="filter"><option value="">All categories</option><option *ngFor="let c of categories">{{c}}</option></select></div>
<div class="board">
<section *ngFor="let stage of stages;let i=index">
<h3><b class="dot"></b>{{stage}} <em>{{cards(stage).length}}</em></h3>
<article *ngFor="let t of cards(stage)">
<div class="row"><span class="tag">{{t.category}}</span><small [class.red]="t.priority==='High'">{{t.priority}}</small></div>
<button class="title" (click)="edit(t)">{{t.title}}</button>
<p *ngIf="t.notes">{{t.notes}}</p>
<div class="row foot"><span [class.red]="due(t)">{{t.eventDate===today()?'Today':dateLabel(t.eventDate)}}</span>
<button (click)="advance(t)">{{['Start →','✓ Finish','↺ Reopen'][i]}}</button></div>
</article>
<p *ngIf="!cards(stage).length">No matching tasks</p></section></div>
<div class="overlay" *ngIf="draft as d" (keydown.escape)="draft=null">
<form role="dialog" aria-label="Task details" #f="ngForm" (ngSubmit)="f.valid && commit(d)">
<div class="row"><h2>{{d.id?'Edit':'New'}} task</h2><button type="button" (click)="draft=null" aria-label="Close">×</button></div>
<label>Task title<input required maxlength="90" name="title" [(ngModel)]="d.title"></label>
<label>Category<input required list="categories" maxlength="32" name="category" [(ngModel)]="d.category"></label>
<datalist id="categories"><option *ngFor="let c of categories" [value]="c"></option></datalist>
<label>Due date<input required type="date" name="date" [(ngModel)]="d.eventDate"></label>
<div class="row"><label>Status<select name="status" [(ngModel)]="d.status"><option *ngFor="let s of stages">{{s}}</option></select></label>
<label>Priority<select name="priority" [(ngModel)]="d.priority"><option>High</option><option>Medium</option><option>Low</option></select></label></div>
<label>Notes<textarea name="notes" maxlength="1000" [(ngModel)]="d.notes"></textarea></label>
<div class="row"><button *ngIf="d.id" type="button" class="red" (click)="commit(d,true)">Delete</button>
<button class="primary" [disabled]="!f.valid||busy">Save task</button></div>
</form></div>`,
})(Board);
start(seed, () => bootstrapApplication(Board)).catch((e) => warn(e.message));
