import { Injectable } from '@angular/core';
import { environment } from '../../environments/environment';
import { initializeApp } from 'firebase/app';
import { getFirestore, collection, addDoc, getDocs, doc, deleteDoc, updateDoc, query, where } from 'firebase/firestore';

@Injectable({
  providedIn: 'root'
})
export class FirestoreService {
  private app = initializeApp(environment.firebaseConfig);
  private firestore = getFirestore(this.app);

  constructor() { }

  async agregarServicio(servicio: any) {
    const serviciosRef = collection(this.firestore, 'servicios');
    return await addDoc(serviciosRef, servicio);
  }

  async obtenerServicios() {
    const serviciosRef = collection(this.firestore, 'servicios');
    const querySnapshot = await getDocs(serviciosRef);
    const servicios: any[] = [];

    querySnapshot.forEach((doc) => {
      servicios.push({ id: doc.id, ...doc.data() });
    });
    return servicios;
  }

  async actualizarServicio(id: string, nuevosDatos: any) {
    const servicioDocRef = doc(this.firestore, `servicios/${id}`);
    return await updateDoc(servicioDocRef, nuevosDatos);
  }

  async eliminarServicio(id: string) {
    const servicioDocRef = doc(this.firestore, `servicios/${id}`);
    return await deleteDoc(servicioDocRef);
  }

  async obtenerCitas() {
    const citasRef = collection(this.firestore, 'citas');
    const querySnapshot = await getDocs(citasRef);
    const citas: any[] = [];

    querySnapshot.forEach((doc) => {
      citas.push({ id: doc.id, ...doc.data() });
    });
    return citas;
  }

  async crearCita(cita: any) {
    const citasRef = collection(this.firestore, 'citas');
    const citaConEstado = {
      ...cita,
      estado: 'pendiente' 
    };
    return await addDoc(citasRef, citaConEstado);
  }

  async obtenerHorasOcupadasPorFecha(fecha: string) {
    const citasRef = collection(this.firestore, 'citas');
    const q = query(citasRef, where('fecha', '==', fecha), where('estado', 'in', ['pendiente', 'confirmada']));
    
    const querySnapshot = await getDocs(q);
    const horasOcupadas: string[] = [];

    querySnapshot.forEach((doc) => {
      horasOcupadas.push(doc.data()['hora']);
    });

    return horasOcupadas; 
  }

  async actualizarEstadoCita(idCita: string, nuevoEstado: string) {
    const citaDocRef = doc(this.firestore, `citas/${idCita}`);
    return await updateDoc(citaDocRef, { estado: nuevoEstado });
  }

  async obtenerCitasPorPaciente(emailPaciente: string) {
    const citasRef = collection(this.firestore, 'citas');
    const q = query(citasRef, where('pacienteNombre', '==', emailPaciente));

    const querySnapshot = await getDocs(q);
    const citasPaciente: any[] = [];

    querySnapshot.forEach((doc) => {
      citasPaciente.push({ id: doc.id, ...doc.data() });
    });

    return citasPaciente;
  }

  async actualizarCita(idCita: string, nuevosDatos: any) {
    const citaDocRef = doc(this.firestore, `citas/${idCita}`);
    return await updateDoc(citaDocRef, nuevosDatos);
  }
}