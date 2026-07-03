import { Injectable } from '@angular/core';
import { environment } from '../../environments/environment';

// ✅ Importamos el SDK nativo de Firebase (sin el @angular/fire)
import { initializeApp } from 'firebase/app';
// ✅ AQUÍ agregamos sendPasswordResetEmail
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, sendPasswordResetEmail } from 'firebase/auth';
import { getFirestore, doc, setDoc, getDoc } from 'firebase/firestore';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  // ✅ Inicializamos la app, la base de datos y la autenticación directamente aquí
  private app = initializeApp(environment.firebaseConfig);
  private auth = getAuth(this.app);
  private firestore = getFirestore(this.app);

  constructor() { }

  async registrar(email: string, password: string, nombre: string) {
    const userCredential = await createUserWithEmailAndPassword(this.auth, email, password);
    const uid = userCredential.user.uid;

    const userDocRef = doc(this.firestore, `usuarios/${uid}`);
    await setDoc(userDocRef, {
      uid: uid,
      nombre: nombre,
      email: email,
      rol: 'cliente',
      fechaRegistro: new Date()
    });

    return userCredential;
  }

  async getRolUsuario(uid: string) {
    const docRef = doc(this.firestore, `usuarios/${uid}`);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      return docSnap.data()['rol'];
    } else {
      return null;
    }
  }

  login(email: string, password: string) {
    return signInWithEmailAndPassword(this.auth, email, password);
  }

  logout() {
    return signOut(this.auth);
  }
  
  // Enviar correo de restablecimiento de contraseña
  recuperarPassword(email: string) {
    return sendPasswordResetEmail(this.auth, email);
  }
}