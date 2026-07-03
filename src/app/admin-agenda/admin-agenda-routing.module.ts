import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';

import { AdminAgendaPage } from './admin-agenda.page';

const routes: Routes = [
  {
    path: '',
    component: AdminAgendaPage
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class AdminAgendaPageRoutingModule {}
