import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { map, Observable, shareReplay } from 'rxjs';
import { Project, Steward } from '../../data/interfaces';

@Injectable({ providedIn: 'root' })
export class DataService {
  // Flat-array data types (small — fetched once, cached forever)
  readonly projects$: Observable<Project[]> = this.fetchOnce<Project[]>(
    '/assets/data/projects.json',
  );
  readonly stewards$: Observable<Steward[]> = this.fetchOnce<Steward[]>(
    '/assets/data/stewards.json',
  );

  constructor(private readonly http: HttpClient) {}

  /** Resolves a project by id, or null when there is none. */
  projectById(id: string): Observable<Project | null> {
    return this.projects$.pipe(
      map((projects) => projects.find((p) => p.id === id) ?? null),
    );
  }

  private fetchOnce<T>(url: string): Observable<T> {
    return this.http
      .get<T>(url)
      .pipe(shareReplay({ bufferSize: 1, refCount: false }));
  }
}
