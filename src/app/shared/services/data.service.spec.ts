import { TestBed } from '@angular/core/testing';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { provideHttpClient, withXhr } from '@angular/common/http';

import { DataService } from './data.service';
import { Project, Steward } from '../../data/interfaces';
import { PROJECT_FIXTURES, STEWARD_FIXTURES } from '../../data/test-fixtures';

describe('DataService', () => {
  let service: DataService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withXhr()), provideHttpClientTesting()],
    });
    service = TestBed.inject(DataService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should fetch projects from /assets/data/projects.json', () => {
    let result: Project[] | undefined;
    service.projects$.subscribe((p) => (result = p));

    const req = httpMock.expectOne('/assets/data/projects.json');
    expect(req.request.method).toBe('GET');
    req.flush(PROJECT_FIXTURES);

    expect(result).toEqual(PROJECT_FIXTURES);
  });

  it('should fetch stewards from /assets/data/stewards.json', () => {
    let result: Steward[] | undefined;
    service.stewards$.subscribe((s) => (result = s));

    const req = httpMock.expectOne('/assets/data/stewards.json');
    expect(req.request.method).toBe('GET');
    req.flush(STEWARD_FIXTURES);

    expect(result).toEqual(STEWARD_FIXTURES);
  });

  it('should serve two subscribers from one HTTP request', () => {
    const seen: Project[][] = [];
    service.projects$.subscribe((p) => seen.push(p));
    service.projects$.subscribe((p) => seen.push(p));

    const reqs = httpMock.match('/assets/data/projects.json');
    expect(reqs.length).toBe(1);
    reqs[0].flush(PROJECT_FIXTURES);

    expect(seen.length).toBe(2);
  });

  it('should replay the cached projects to a late subscriber without a new request', () => {
    service.projects$.subscribe();
    httpMock.expectOne('/assets/data/projects.json').flush(PROJECT_FIXTURES);

    let late: Project[] | undefined;
    service.projects$.subscribe((p) => (late = p));

    httpMock.expectNone('/assets/data/projects.json');
    expect(late).toEqual(PROJECT_FIXTURES);
  });

  it('should resolve projectById to the matching project, or null', () => {
    let found: Project | null | undefined;
    let missing: Project | null | undefined;
    service.projectById('alpha-lib').subscribe((p) => (found = p));
    service.projectById('nope').subscribe((p) => (missing = p));

    httpMock.expectOne('/assets/data/projects.json').flush(PROJECT_FIXTURES);

    expect(found?.name).toBe('Alpha Lib');
    expect(missing).toBeNull();
  });
});
