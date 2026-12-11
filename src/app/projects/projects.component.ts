import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  linkedSignal,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subject, debounceTime, filter } from 'rxjs';
import { DataService } from '../shared/services/data.service';
import { Project } from '../data/interfaces';
import { StatusBadgeComponent } from '../shared/components/status-badge/status-badge.component';
import { PROPOSE_LINK } from '../shared/links';
import { projectHref } from '../shared/utils/projects';
import {
  STATUS_FILTERS,
  StatusFilter,
  countByStatus,
  filterProjects,
  parseStatus,
} from '../shared/utils/project-filter';

export const SEARCH_DEBOUNCE_MS = 200;

const FILTER_LABELS: Record<StatusFilter, string> = {
  all: 'All',
  active: 'Active',
  incubating: 'Incubating',
  attic: 'Attic',
};

@Component({
  selector: 'app-projects',
  imports: [DatePipe, RouterLink, StatusBadgeComponent],
  templateUrl: './projects.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProjectsComponent {
  readonly propose = PROPOSE_LINK;
  readonly href = projectHref;
  readonly filters = STATUS_FILTERS;
  readonly labels = FILTER_LABELS;

  private readonly projects;
  private readonly params;
  private readonly searchChanges = new Subject<string>();

  // The URL is the source of truth: ?status=incubating&q=json
  readonly status;
  // Follows the URL's `q`, but the input can run ahead of it while the
  // debounced URL update is pending.
  readonly searchText;
  readonly results;
  readonly counts;
  // Counts without the search, so an empty result can tell an empty status
  // apart from a search that found nothing in it.
  readonly totals;

  constructor(
    data: DataService,
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    destroyRef: DestroyRef,
  ) {
    this.projects = toSignal(data.projects$, { initialValue: [] as Project[] });
    this.params = toSignal(route.queryParamMap, {
      initialValue: route.snapshot.queryParamMap,
    });
    this.status = computed(() => parseStatus(this.params().get('status')));
    // Keeps what the visitor typed while the URL holds the same search, so a
    // space they just typed isn't trimmed away when the debounced URL arrives.
    this.searchText = linkedSignal<string, string>({
      source: () => this.params().get('q') ?? '',
      computation: (q, previous) =>
        previous !== undefined && previous.value.trim() === q
          ? previous.value
          : q,
    });
    this.results = computed(() =>
      filterProjects(this.projects(), this.status(), this.searchText()),
    );
    this.counts = computed(() =>
      countByStatus(this.projects(), this.searchText()),
    );
    this.totals = computed(() => countByStatus(this.projects(), ''));

    this.searchChanges
      .pipe(
        debounceTime(SEARCH_DEBOUNCE_MS),
        // Compare with the URL, not the last value written: the URL may have
        // changed since (the header's Projects link clears the search).
        filter((q) => q !== (this.params().get('q') ?? '')),
        takeUntilDestroyed(destroyRef),
      )
      .subscribe((q) => this.writeUrl({ q }));
  }

  onSearch(value: string): void {
    this.searchText.set(value);
    this.searchChanges.next(value.trim());
  }

  pickStatus(status: StatusFilter): void {
    this.writeUrl({ status, q: this.searchText().trim() });
  }

  // Replaces the current history entry, so filtering never traps Back on this
  // page, and leaves the scroll position alone (the router would otherwise
  // jump to the top on every filter click and search update). Defaults
  // (status=all, empty q) are left out of the URL.
  private writeUrl(change: { status?: StatusFilter; q?: string }): void {
    const queryParams: Record<string, string | null> = {};
    if (change.status !== undefined) {
      queryParams['status'] = change.status === 'all' ? null : change.status;
    }
    if (change.q !== undefined) {
      queryParams['q'] = change.q || null;
    }
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams,
      queryParamsHandling: 'merge',
      replaceUrl: true,
      scroll: 'manual',
    });
  }
}
