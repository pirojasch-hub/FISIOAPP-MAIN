import { Component, OnInit } from '@angular/core';
import { AuthService } from '../services/auth';
import { Router } from '@angular/router';
import { getAuth, updateProfile, onAuthStateChanged } from 'firebase/auth'; // ✅ Agregamos onAuthStateChanged
import { LoadingController, AlertController, ToastController } from '@ionic/angular';

@Component({
  selector: 'app-tab3',
  templateUrl: 'tab3.page.html',
  styleUrls: ['tab3.page.scss'],
  standalone: false
})
export class Tab3Page implements OnInit {

  emailPaciente: string = '';
  nombreCompleto: string = ''; 

  constructor(
    private authService: AuthService,
    private router: Router,
    private loadingCtrl: LoadingController,
    private alertCtrl: AlertController,
    private toastCtrl: ToastController
  ) {}

  ngOnInit() {
    this.escucharUsuarioActivo();
  }

  // ✅ NUEVO: El radar que detecta cambios de sesión en tiempo real
  escucharUsuarioActivo() {
    const auth = getAuth();
    
    // onAuthStateChanged se dispara automáticamente cada vez que alguien hace login o logout
    onAuthStateChanged(auth, (user) => {
      if (user) {
        // Entró un usuario: cargamos sus datos reales en ese instante
        this.emailPaciente = user.email || 'Sin correo';
        this.nombreCompleto = user.displayName || ''; 
      } else {
        // Cerró sesión: limpiamos las variables por seguridad
        this.emailPaciente = '';
        this.nombreCompleto = '';
      }
    });
  }

  async editarNombre() {
    const alert = await this.alertCtrl.create({
      header: 'Tu Nombre y Apellidos',
      message: 'Ingresa tu nombre completo para personalizar tu perfil.',
      inputs: [
        {
          name: 'alias',
          type: 'text',
          placeholder: 'Ej. Juan Pérez',
          value: this.nombreCompleto 
        }
      ],
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Guardar',
          handler: async (data) => {
            if (!data.alias || data.alias.trim() === '') return false;

            const loading = await this.loadingCtrl.create({ message: 'Actualizando perfil...' });
            await loading.present();

            try {
              const auth = getAuth();
              if (auth.currentUser) {
                await updateProfile(auth.currentUser, { displayName: data.alias });
                this.nombreCompleto = data.alias; 
                
                await loading.dismiss();
                const toast = await this.toastCtrl.create({
                  message: 'Perfil actualizado con éxito.',
                  duration: 2000,
                  color: 'success',
                  icon: 'checkmark-circle-outline'
                });
                await toast.present();
              }
            } catch (error) {
              await loading.dismiss();
              console.error('Error al actualizar nombre', error);
            }
            return true;
          }
        }
      ]
    });
    await alert.present();
  }

  async cerrarSesion() {
    const loading = await this.loadingCtrl.create({ message: 'Cerrando sesión...' });
    await loading.present();

    try {
      await this.authService.logout();
      await loading.dismiss();
      this.router.navigateByUrl('/login', { replaceUrl: true });
    } catch (error) {
      await loading.dismiss();
      console.error('Error al cerrar sesión', error);
    }
  }
}