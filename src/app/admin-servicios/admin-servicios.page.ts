import { Component, OnInit } from '@angular/core';
import { FirestoreService } from '../services/firestore';
import { AlertController, LoadingController, ToastController } from '@ionic/angular';

@Component({
  selector: 'app-admin-servicios',
  templateUrl: './admin-servicios.page.html',
  styleUrls: ['./admin-servicios.page.scss'],
  standalone: false
})
export class AdminServiciosPage implements OnInit {

  servicios: any[] = [];

  constructor(
    private firestoreService: FirestoreService,
    private alertCtrl: AlertController,
    private loadingCtrl: LoadingController,
    private toastCtrl: ToastController
  ) { }

  ngOnInit() {
    this.cargarServicios();
  }

  ionViewWillEnter() {
    this.cargarServicios();
  }

  async cargarServicios() {
    const loading = await this.loadingCtrl.create({ message: 'Cargando terapias...' });
    await loading.present();

    try {
      this.servicios = await this.firestoreService.obtenerServicios();
    } catch (error) {
      console.error(error);
    } finally {
      await loading.dismiss();
    }
  }

 //Función MEJORADA para crear terapia con Promoción
  async agregarServicio() {
    const alert = await this.alertCtrl.create({
      header: 'Nueva Terapia',
      inputs: [
        { name: 'nombre', type: 'text', placeholder: 'Ej. Masaje Descontracturante' },
        { name: 'precio', type: 'number', placeholder: 'Precio Regular (Ej. 100)' },
        { name: 'precioOferta', type: 'number', placeholder: 'Precio de Oferta (Opcional)' },
        { name: 'descripcion', type: 'textarea', placeholder: 'Descripción breve' }
      ],
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Guardar',
          handler: async (data) => {
            if (!data.nombre || !data.precio) return false;
            
            const loading = await this.loadingCtrl.create({ message: 'Guardando...' });
            await loading.present();
            
            // Lógica para saber si hay promoción
            const precioPromo = data.precioOferta ? parseFloat(data.precioOferta) : null;
            const esPromo = precioPromo !== null && precioPromo > 0;

            try {
              await this.firestoreService.agregarServicio({
                nombre: data.nombre,
                precio: parseFloat(data.precio),
                precioOferta: precioPromo,
                esPromocion: esPromo,
                descripcion: data.descripcion || ''
              });
              await loading.dismiss();
              this.mostrarToast('Terapia agregada exitosamente');
              this.cargarServicios(); 
            } catch (error) {
              await loading.dismiss();
              console.error(error);
            }
            return true;
          }
        }
      ]
    });
    await alert.present();
  }

  //Función MEJORADA para editar terapia
  async editarServicio(servicio: any) {
    const alert = await this.alertCtrl.create({
      header: 'Editar Terapia',
      inputs: [
        { name: 'nombre', type: 'text', value: servicio.nombre, placeholder: 'Nombre' },
        { name: 'precio', type: 'number', value: servicio.precio, placeholder: 'Precio Regular' },
        { name: 'precioOferta', type: 'number', value: servicio.precioOferta, placeholder: 'Precio de Oferta (Opcional)' },
        { name: 'descripcion', type: 'textarea', value: servicio.descripcion, placeholder: 'Descripción' }
      ],
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Actualizar',
          handler: async (data) => {
            if (!data.nombre || !data.precio) return false;
            
            const loading = await this.loadingCtrl.create({ message: 'Actualizando...' });
            await loading.present();

            const precioPromo = data.precioOferta ? parseFloat(data.precioOferta) : null;
            const esPromo = precioPromo !== null && precioPromo > 0;
            
            try {
              await this.firestoreService.actualizarServicio(servicio.id, {
                nombre: data.nombre,
                precio: parseFloat(data.precio),
                precioOferta: precioPromo,
                esPromocion: esPromo,
                descripcion: data.descripcion
              });
              await loading.dismiss();
              this.mostrarToast('Terapia actualizada');
              this.cargarServicios();
            } catch (error) {
              await loading.dismiss();
              console.error(error);
            }
            return true;
          }
        }
      ]
    });
    await alert.present();
  }

  // Función de seguridad para borrar
  async eliminarServicio(servicio: any) {
    const alert = await this.alertCtrl.create({
      header: '¿Eliminar terapia?',
      message: `¿Estás seguro de que deseas borrar "${servicio.nombre}"? Esto lo quitará del catálogo de los clientes.`,
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Sí, Eliminar',
          role: 'destructive',
          handler: async () => {
            const loading = await this.loadingCtrl.create({ message: 'Eliminando...' });
            await loading.present();
            try {
              await this.firestoreService.eliminarServicio(servicio.id);
              await loading.dismiss();
              this.mostrarToast('Terapia eliminada');
              this.cargarServicios();
            } catch (error) {
              await loading.dismiss();
              console.error(error);
            }
          }
        }
      ]
    });
    await alert.present();
  }

  async mostrarToast(mensaje: string) {
    const toast = await this.toastCtrl.create({
      message: mensaje,
      duration: 2000,
      color: 'success'
    });
    await toast.present();
  }
}