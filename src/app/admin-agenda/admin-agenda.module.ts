import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { IonicModule } from '@ionic/angular';

import { AdminAgendaPageRoutingModule } from './admin-agenda-routing.module';

import { AdminAgendaPage } from './admin-agenda.page';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    IonicModule,
    AdminAgendaPageRoutingModule
  ],
  declarations: [AdminAgendaPage]
})
export class AdminAgendaPageModule {}
