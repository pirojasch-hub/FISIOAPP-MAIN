import { Component, OnInit } from '@angular/core';
import { FirestoreService } from '../services/firestore';
import { LoadingController, AlertController, ToastController } from '@ionic/angular';
import { getFirestore, collection, onSnapshot } from 'firebase/firestore';

@Component({
  selector: 'app-admin-agenda',
  templateUrl: './admin-agenda.page.html',
  styleUrls: ['./admin-agenda.page.scss'],
  standalone: false
})
export class AdminAgendaPage implements OnInit {

  citas: any[] = [];
  pacientesUnicos: any[] = []; 
  pacientesFiltrados: any[] = []; 
  vistaActual: string = 'solicitudes'; 

  suscripcionBD: any; 
  primeraCarga: boolean = true; 

  filtroDashboard: string = 'mes';
  ingresosRealizados: number = 0;
  ingresosProyectados: number = 0;
  totalRealizadas: number = 0;
  servicioEstrella: string = 'Sin datos';

  // ✅ NUEVO: Control del expediente seleccionado
  modalAbierto: boolean = false;
  pacienteSeleccionado: any = null;
  filtroFechaCRM: string = '';
  citasHistorialFiltradas: any[] = [];

  constructor(
    private firestoreService: FirestoreService,
    private loadingCtrl: LoadingController,
    private alertCtrl: AlertController,
    private toastCtrl: ToastController
  ) { }

  ngOnInit() {}

  ionViewWillEnter() {
    this.primeraCarga = true; 
    this.escucharAgendaEnTiempoReal();
  }

  ionViewDidLeave() {
    if (this.suscripcionBD) {
      this.suscripcionBD(); 
    }
  }

  async escucharAgendaEnTiempoReal() {
    const loading = await this.loadingCtrl.create({ message: 'Conectando radar médico...' });
    await loading.present();

    const db = getFirestore();
    const citasRef = collection(db, 'citas');

    this.suscripcionBD = onSnapshot(citasRef, async (snapshot) => {
      if (this.primeraCarga) {
        this.procesarDatos(snapshot);
        this.primeraCarga = false;
        await loading.dismiss();
      } else {
        snapshot.docChanges().forEach(async (change) => {
          if (change.type === 'added') {
            const nuevaCita = change.doc.data();
            if (nuevaCita['estado'] === 'pendiente') {
              this.mostrarAlertaFlotante(nuevaCita);
            }
          }
        });
        this.procesarDatos(snapshot);
      }
    }, (error) => {
      console.error(error);
      loading.dismiss();
    });
  }

  procesarDatos(snapshot: any) {
    const tempCitas: any[] = [];
    snapshot.forEach((doc: any) => {
      tempCitas.push({ id: doc.id, ...doc.data() });
    });
    
    this.citas = tempCitas;
    this.citas.sort((a, b) => new Date(`${b.fecha}T${b.hora}`).getTime() - new Date(`${a.fecha}T${a.hora}`).getTime());
    this.armarDirectorioPacientes(); 
    this.calcularDashboard();

    // Si el modal está abierto, refrescamos los datos del paciente seleccionado en vivo
    if (this.modalAbierto && this.pacienteSeleccionado) {
      const actualizado = this.pacientesUnicos.find(p => p.email === this.pacienteSeleccionado.email);
      if (actualizado) {
        this.pacienteSeleccionado = actualizado;
        this.aplicarFiltroFechaCRM();
      }
    }
  }

  calcularDashboard() {
    this.ingresosRealizados = 0;
    this.ingresosProyectados = 0;
    this.totalRealizadas = 0;
    let conteoServicios: { [key: string]: number } = {};

    const hoy = new Date();
    const mesActual = hoy.toISOString().substring(0, 7); 
    const fechaHoy = hoy.toISOString().substring(0, 10); 

    this.citas.forEach(cita => {
      let pasaFiltro = false;
      if (this.filtroDashboard === 'todo') pasaFiltro = true;
      else if (this.filtroDashboard === 'mes' && cita.fecha.startsWith(mesActual)) pasaFiltro = true;
      else if (this.filtroDashboard === 'hoy' && cita.fecha === fechaHoy) pasaFiltro = true;

      if (pasaFiltro) {
        const precio = parseFloat(cita.precio) || 0;

        if (cita.estado === 'realizada') {
          this.ingresosRealizados += precio;
          this.totalRealizadas++;
          if (conteoServicios[cita.servicioNombre]) conteoServicios[cita.servicioNombre]++;
          else conteoServicios[cita.servicioNombre] = 1;
        } else if (cita.estado === 'confirmada') {
          this.ingresosProyectados += precio;
        }
      }
    });

    let max = 0;
    this.servicioEstrella = 'Sin datos';
    for (const [nombre, cantidad] of Object.entries(conteoServicios)) {
      if (cantidad > max) {
        max = cantidad;
        this.servicioEstrella = nombre;
      }
    }
  }

  cambiarFiltro(event: any) {
    this.filtroDashboard = event.detail.value;
    this.calcularDashboard();
  }

  async mostrarAlertaFlotante(cita: any) {
    const toast = await this.toastCtrl.create({
      message: `🔔 ¡NUEVA CITA PENDIENTE!\n${cita.pacienteNombre} solicitó: ${cita.servicioNombre}`,
      duration: 5000,
      position: 'top', 
      color: 'tertiary',
      buttons: [{ text: 'VER', role: 'cancel' }]
    });
    await toast.present();
  }
  
  // ✅ MODIFICADO: Agrupa y cuenta la cantidad total de citas por paciente
  armarDirectorioPacientes() {
    const mapaPacientes = new Map();
    this.citas.forEach(cita => {
      const email = cita.pacienteNombre;
      const nombreMostrar = cita.aliasPaciente || email;
      if (!mapaPacientes.has(email)) {
        mapaPacientes.set(email, {
          email: email,
          nombre: nombreMostrar,
          telefono: cita.telefonoPaciente || 'Sin número',
          totalCitas: 0, // Contador
          citasHistorial: []
        });
      }
      mapaPacientes.get(email).citasHistorial.push(cita);
      mapaPacientes.get(email).totalCitas++; // Incrementamos por cada cita registrada
    });
    this.pacientesUnicos = Array.from(mapaPacientes.values());
    this.pacientesFiltrados = [...this.pacientesUnicos]; 
  }

  buscarPaciente(event: any) {
    const valor = event.target.value.toLowerCase();
    if (valor && valor.trim() !== '') {
      this.pacientesFiltrados = this.pacientesUnicos.filter(p => {
        return p.nombre.toLowerCase().includes(valor) || p.email.toLowerCase().includes(valor) || p.telefono.includes(valor);
      });
    } else {
      this.pacientesFiltrados = [...this.pacientesUnicos];
    }
  }

  // ✅ NUEVO: Lógica para abrir el expediente flotante de un cliente específico
  verExpediente(paciente: any) {
    this.pacienteSeleccionado = paciente;
    this.filtroFechaCRM = ''; // Reseteamos filtro de fecha
    this.citasHistorialFiltradas = [...paciente.citasHistorial];
    this.modalAbierto = true;
  }

  cerrarExpediente() {
    this.modalAbierto = false;
    this.pacienteSeleccionado = null;
  }

  // ✅ NUEVO: Filtro dinámico por fecha dentro del expediente
  aplicarFiltroFechaCRM() {
    if (!this.pacienteSeleccionado) return;
    if (this.filtroFechaCRM) {
      this.citasHistorialFiltradas = this.pacienteSeleccionado.citasHistorial.filter((c: any) => c.fecha === this.filtroFechaCRM);
    } else {
      this.citasHistorialFiltradas = [...this.pacienteSeleccionado.citasHistorial];
    }
  }

  limpiarFiltroFecha() {
    this.filtroFechaCRM = '';
    this.aplicarFiltroFechaCRM();
  }

  async abrirExpedienteNota(cita: any) {
    const alert = await this.alertCtrl.create({
      header: 'Nota de Evolución Privada',
      subHeader: `Cita: ${cita.servicioNombre} - ${cita.fecha}`,
      message: 'Escribe las observaciones clínicas. El paciente no verá esto.',
      inputs: [
        {
          name: 'nota',
          type: 'textarea',
          value: cita.notas || '', 
          placeholder: 'Ej: El paciente presenta contractura...'
        }
      ],
      buttons: [
        { text: 'Cerrar', role: 'cancel' },
        {
          text: 'Guardar Nota',
          handler: async (data) => {
            const loading = await this.loadingCtrl.create({ message: 'Escribiendo en el historial...' });
            await loading.present();
            try {
              await this.firestoreService.actualizarCita(cita.id, { notas: data.nota });
              cita.notas = data.nota; 
              await loading.dismiss();
              const toast = await this.toastCtrl.create({ message: 'Historial actualizado.', duration: 2500, color: 'success' });
              await toast.present();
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

  async cambiarEstado(cita: any, nuevoEstado: string) {
    const loading = await this.loadingCtrl.create({ message: 'Actualizando estado...' });
    await loading.present();
    try {
      await this.firestoreService.actualizarEstadoCita(cita.id, nuevoEstado);
      await loading.dismiss();
      const toast = await this.toastCtrl.create({
        message: `Cita ${nuevoEstado} con éxito.`,
        duration: 2000,
        color: nuevoEstado === 'confirmada' ? 'success' : 'danger'
      });
      await toast.present();
    } catch (error) {
      await loading.dismiss();
      console.error(error);
    }
  }

  async confirmarRechazo(cita: any) {
    const alert = await this.alertCtrl.create({
      header: '¿Rechazar cita?',
      message: `¿Estás seguro de que deseas rechazar la reserva de ${cita.aliasPaciente || cita.pacienteNombre}?`,
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        { text: 'Sí, rechazar', handler: () => { this.cambiarEstado(cita, 'rechazada'); } }
      ]
    });
    await alert.present();
  }

  abrirWhatsApp(cita: any) {
    if (!cita.telefonoPaciente) return;
    
    let numero = cita.telefonoPaciente.replace(/\s+/g, '');
    if (!numero.startsWith('+') && !numero.startsWith('51')) { 
      numero = '51' + numero; 
    } else if (numero.startsWith('+')) { 
      numero = numero.substring(1); 
    }
    
    // ✅ Atrapamos directamente el Alias si existe. Si el usuario no configuró su perfil, usamos su correo como plan B.
    const nombreCliente = (cita.aliasPaciente && cita.aliasPaciente.trim() !== '') 
                          ? cita.aliasPaciente 
                          : cita.pacienteNombre;

    // ✅ Mensaje optimizado para saludar por su nombre
    const mensaje = `¡Hola ${nombreCliente}! Te escribimos de Moviflex. Confirmamos tu solicitud para el servicio de "${cita.servicioNombre}" el día ${cita.fecha} a las ${cita.hora}. ¡Te esperamos!`;
    
    const url = `https://wa.me/${numero}?text=${encodeURIComponent(mensaje)}`;
    window.open(url, '_blank');
  }
}