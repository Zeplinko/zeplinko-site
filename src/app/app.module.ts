import { NgModule, inject, provideAppInitializer } from '@angular/core';
import {
  BrowserModule,
  DomSanitizer,
  provideClientHydration,
  withNoIncrementalHydration,
} from '@angular/platform-browser';
import { provideHttpClient, withFetch } from '@angular/common/http';
import { MatIconRegistry } from '@angular/material/icon';

import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { NavBarComponent } from './nav-bar/nav-bar.component';
import { FooterComponent } from './shared/components/footer/footer.component';
import { registerIcons } from './shared/icons';
import { TRAILING_SLASH_URLS } from './shared/trailing-slash-urls';

@NgModule({
  declarations: [AppComponent],
  imports: [BrowserModule, AppRoutingModule, NavBarComponent, FooterComponent],
  providers: [
    TRAILING_SLASH_URLS,
    provideClientHydration(withNoIncrementalHydration()),
    provideHttpClient(withFetch()),
    provideAppInitializer(() =>
      registerIcons(inject(MatIconRegistry), inject(DomSanitizer)),
    ),
  ],
  bootstrap: [AppComponent],
})
export class AppModule {}
