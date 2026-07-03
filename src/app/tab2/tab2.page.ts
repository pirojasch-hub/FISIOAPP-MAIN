import { Component, OnInit } from '@angular/core';
import { FirestoreService } from '../services/firestore';
import { LoadingController, AlertController, ActionSheetController } from '@ionic/angular';
import { getAuth } from 'firebase/auth';

@Component({
  selector: 'app-tab2',
  templateUrl: 'tab2.page.html',
  styleUrls: ['tab2.page.scss'],
  standalone: false
})
export class Tab2Page implements OnInit {

  misCitas: any[] = [];
  horasTrabajo = ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00'];

  constructor(
    private firestoreService: FirestoreService,
    private loadingCtrl: LoadingController,
    private alertCtrl: AlertController,
    private actionSheetCtrl: ActionSheetController
  ) {}

  ngOnInit() {
    this.cargarMisCitas();
  }

  ionViewWillEnter() {
    this.cargarMisCitas();
  }

  async cargarMisCitas(event?: any) {
    let loading: any;

    if (!event) {
      loading = await this.loadingCtrl.create({ message: 'Cargando tu historial...' });
      await loading.present();
    }

    try {
      const auth = getAuth();
      const emailPaciente = auth.currentUser?.email;

      if (emailPaciente) {
        this.misCitas = await this.firestoreService.obtenerCitasPorPaciente(emailPaciente);
        this.misCitas.sort((a, b) => new Date(`${a.fecha}T${a.hora}`).getTime() - new Date(`${b.fecha}T${b.hora}`).getTime());
      }
    } catch (error) {
      console.error(error);
    } finally {
      if (loading) await loading.dismiss();
      if (event) event.target.complete();
    }
  }

  async reprogramarCita(cita: any) {
    const hoy = new Date().toISOString().split('T')[0];

    const alert = await this.alertCtrl.create({
      header: 'Reprogramar Cita',
      message: 'Elige la nueva fecha para tu terapia.',
      inputs: [
        { name: 'fecha', type: 'date', min: hoy }
      ],
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Siguiente',
          handler: async (data) => {
            if (!data.fecha) return false;
            this.seleccionarNuevaHora(cita, data.fecha);
            return true;
          }
        }
      ]
    });
    await alert.present();
  }

  async seleccionarNuevaHora(cita: any, nuevaFecha: string) {
    const loading = await this.loadingCtrl.create({ message: 'Buscando horarios...' });
    await loading.present();

    try {
      const horasOcupadas = await this.firestoreService.obtenerHorasOcupadasPorFecha(nuevaFecha);
      await loading.dismiss();

      const horasDisponibles = this.horasTrabajo.filter(hora => !horasOcupadas.includes(hora));

      if (horasDisponibles.length === 0) {
        const alertaLleno = await this.alertCtrl.create({
          header: 'Agenda Llena',
          message: 'No hay horarios libres para esta fecha. Elige otra.',
          buttons: ['OK']
        });
        await alertaLleno.present();
        return;
      }

      const botonesHoras = horasDisponibles.map(hora => {
        return {
          text: hora,
          handler: () => {
            this.guardarReprogramacion(cita, nuevaFecha, hora);
          }
        };
      });

      botonesHoras.push({ text: 'Cancelar', role: 'cancel', handler: () => {} } as any);

      const actionSheet = await this.actionSheetCtrl.create({
        header: `Horarios para el ${nuevaFecha}`,
        subHeader: 'Selecciona tu nueva hora:',
        buttons: botonesHoras
      });

      await actionSheet.present();

    } catch (error) {
      await loading.dismiss();
      console.error(error);
    }
  }

  async guardarReprogramacion(cita: any, nuevaFecha: string, nuevaHora: string) {
    const loading = await this.loadingCtrl.create({ message: 'Actualizando reserva...' });
    await loading.present();

    try {
      const nuevosDatos = {
        fecha: nuevaFecha,
        hora: nuevaHora,
        estado: 'pendiente' 
      };

      await this.firestoreService.actualizarCita(cita.id, nuevosDatos);
      await loading.dismiss();
      
      this.cargarMisCitas(); 

      const exito = await this.alertCtrl.create({
        header: '¡Solicitud enviada!',
        message: 'Tu cita fue reprogramada y está a la espera de confirmación por el administrador.',
        buttons: ['OK']
      });
      await exito.present();

    } catch (error) {
      await loading.dismiss();
      console.error(error);
    }
  }
}