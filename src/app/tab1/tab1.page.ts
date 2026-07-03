import { Component, OnInit, ViewChild, ElementRef } from '@angular/core';
import { FirestoreService } from '../services/firestore';
import { LoadingController, AlertController, ActionSheetController, ToastController, IonicSafeString } from '@ionic/angular';
import { getAuth } from 'firebase/auth';

@Component({
  selector: 'app-tab1',
  templateUrl: 'tab1.page.html',
  styleUrls: ['tab1.page.scss'],
  standalone: false
})
export class Tab1Page implements OnInit {

  @ViewChild('fileInput', { static: false }) fileInput!: ElementRef;
  datosReservaPendiente: any = null;

  servicios: any[] = []; 
  serviciosFiltrados: any[] = []; 
  horasTrabajo = ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00'];

  constructor(
    private firestoreService: FirestoreService,
    private loadingCtrl: LoadingController,
    private alertCtrl: AlertController,
    private actionSheetCtrl: ActionSheetController,
    private toastCtrl: ToastController
  ) {}

  ngOnInit() {
    this.cargarCatalogo();
  }

  ionViewWillEnter() {
    this.cargarCatalogo();
  }

  async cargarCatalogo(event?: any) {
    let loading: any;
    if (!event) {
      loading = await this.loadingCtrl.create({ message: 'Cargando terapias...' });
      await loading.present();
    }
    try {
      this.servicios = await this.firestoreService.obtenerServicios();
      this.serviciosFiltrados = [...this.servicios];
    } catch (error) {
      console.error("Error al cargar el catálogo:", error);
    } finally {
      if (loading) await loading.dismiss();
      if (event) event.target.complete();
    }
  }

  buscarServicio(event: any) {
    const texto = event.target.value.toLowerCase();
    if (texto && texto.trim() !== '') {
      this.serviciosFiltrados = this.servicios.filter((servicio: any) => {
        return servicio.nombre.toLowerCase().includes(texto) || servicio.descripcion.toLowerCase().includes(texto);
      });
    } else {
      this.serviciosFiltrados = [...this.servicios];
    }
  }

  async agendarCita(servicio: any) {
    const hoy = new Date().toISOString().split('T')[0];

    const alert = await this.alertCtrl.create({
      header: 'Paso 1: Fecha y Contacto',
      message: `Elige el día y déjanos tu WhatsApp para confirmar tu ${servicio.nombre}.`,
      inputs: [
        { name: 'fecha', type: 'date', min: hoy },
        { name: 'telefono', type: 'tel', placeholder: 'Ej: 987654321' }
      ],
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Siguiente',
          handler: async (data) => {
            if (!data.fecha || !data.telefono) {
              const toast = await this.toastCtrl.create({ message: 'Por favor, completa la fecha y el número.', duration: 2000, color: 'warning' });
              toast.present();
              return false; 
            }

            const numeroLimpio = data.telefono.replace(/\s+/g, ''); 
            const formatoCorrecto = /^9\d{8}$/.test(numeroLimpio);

            if (!formatoCorrecto) {
              const toastError = await this.toastCtrl.create({
                message: 'El celular debe tener 9 dígitos y empezar con 9.',
                duration: 3000,
                color: 'danger',
                position: 'top',
                icon: 'alert-circle-outline'
              });
              toastError.present();
              return false; 
            }

            this.seleccionarHora(servicio, data.fecha, numeroLimpio);
            return true;
          }
        }
      ]
    });
    await alert.present();
  }

  async seleccionarHora(servicio: any, fecha: string, telefono: string) {
    const loading = await this.loadingCtrl.create({ message: 'Buscando horarios libres...' });
    await loading.present();

    try {
      const horasOcupadas = await this.firestoreService.obtenerHorasOcupadasPorFecha(fecha);
      await loading.dismiss();

      const horasDisponibles = this.horasTrabajo.filter(hora => !horasOcupadas.includes(hora));

      if (horasDisponibles.length === 0) {
        const alertaLleno = await this.alertCtrl.create({
          header: 'Agenda Llena',
          message: 'Lo sentimos, ya no hay horarios libres para esta fecha.',
          buttons: ['OK']
        });
        await alertaLleno.present();
        return;
      }

      const botonesHoras = horasDisponibles.map(hora => {
        return {
          text: hora,
          handler: () => { 
            this.datosReservaPendiente = { servicio, fecha, hora, telefono };
            const precio = servicio.esPromocion ? servicio.precioOferta : servicio.precio;
            this.mostrarInstruccionesPago(precio);
          }
        };
      });

      botonesHoras.push({ text: 'Cancelar', role: 'cancel' } as any);

      const actionSheet = await this.actionSheetCtrl.create({
        header: `Horarios libres para el ${fecha}`,
        subHeader: 'Selecciona la hora de tu terapia:',
        buttons: botonesHoras
      });
      await actionSheet.present();

    } catch (error) {
      await loading.dismiss();
      console.error(error);
    }
  }

  async mostrarInstruccionesPago(precio: number) {
    const mensajeHTML = `Para separar tu cita, realiza el abono de <strong>S/ ${precio}</strong> a nuestro Yape o Plin:<br><br>📱 <strong>926 976 590</strong><br>👤 Titular: <strong>PIERO ROJAS</strong><br><br>Luego, presiona "Subir Boucher" para adjuntar tu captura.`;
    
    const alert = await this.alertCtrl.create({
      header: '¡Casi listo!',
      message: new IonicSafeString(mensajeHTML),
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        { 
          text: 'Subir Boucher 📸', 
          handler: () => { 
            this.fileInput.nativeElement.click(); 
          } 
        }
      ]
    });
    await alert.present();
  }

  // ✅ HACK BASE64 IMPLEMENTADO
  async subirBoucherYGuardar(event: any) {
    const archivo = event.target.files[0];
    if (!archivo) return;

    const loading = await this.loadingCtrl.create({ message: 'Procesando boucher...' });
    await loading.present();

    const reader = new FileReader();
    reader.readAsDataURL(archivo);
    
    reader.onload = async (e: any) => {
      const img = new Image();
      img.src = e.target.result;
      
      img.onload = async () => {
        // Comprimimos la imagen reduciéndola a un máximo de 800px de ancho
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 800;
        const scaleSize = MAX_WIDTH / img.width;
        canvas.width = MAX_WIDTH;
        canvas.height = img.height * scaleSize;
        
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
        
        // Convertimos a base64 con calidad 0.7 (70%) para que sea ligero
        const base64String = canvas.toDataURL('image/jpeg', 0.7);

        try {
          const d = this.datosReservaPendiente;
          const auth = getAuth();
          const emailPaciente = auth.currentUser?.email || 'Paciente Desconocido';
          const nombreAlias = auth.currentUser?.displayName || ''; 
          const precioFinal = d.servicio.esPromocion ? d.servicio.precioOferta : d.servicio.precio;

          await this.firestoreService.crearCita({
            servicioNombre: d.servicio.nombre,
            precio: precioFinal,
            fecha: d.fecha,
            hora: d.hora,
            pacienteNombre: emailPaciente, 
            aliasPaciente: nombreAlias,    
            telefonoPaciente: d.telefono,
            boucherUrl: base64String 
          });
          
          await loading.dismiss();
          this.datosReservaPendiente = null;
          event.target.value = '';

          const exito = await this.alertCtrl.create({
            header: '¡Solicitud Enviada!',
            message: 'Tu cita ha sido registrada con éxito.',
            buttons: ['Entendido']
          });
          await exito.present();
        } catch (error) {
          await loading.dismiss();
          console.error("Error al guardar:", error);
        }
      };
    };
  }
}