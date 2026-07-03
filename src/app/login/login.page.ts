import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../services/auth';
import { LoadingController, AlertController } from '@ionic/angular';

@Component({
  selector: 'app-login',
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
  standalone: false
})
export class LoginPage implements OnInit {
  
  formLogin!: FormGroup;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router,
    private loadingCtrl: LoadingController,
    private alertCtrl: AlertController
  ) { }

  ngOnInit() {
    this.formLogin = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required]]
    });
  }

  async onLogin() {
    if (this.formLogin.invalid) return;

    const loading = await this.loadingCtrl.create({ message: 'Iniciando sesión...' });
    await loading.present();

    const { email, password } = this.formLogin.value;

    this.authService.login(email, password)
      .then(async (userCredential) => {
        const uid = userCredential.user.uid;
        const rol = await this.authService.getRolUsuario(uid);
        
        await loading.dismiss();

        if (rol === 'admin') {
          this.router.navigateByUrl('/admin', { replaceUrl: true });
        } else {
          this.router.navigateByUrl('/tabs', { replaceUrl: true });
        }
      })
      .catch(async (error: any) => {
        await loading.dismiss();
        const alert = await this.alertCtrl.create({
          header: 'Fallo al ingresar',
          message: this.manejarErroresFirebase(error.code),
          buttons: ['OK']
        });
        await alert.present();
      });
  }
  async recuperarClave() {
    const alert = await this.alertCtrl.create({
      header: 'Recuperar Contraseña',
      message: 'Ingresa tu correo electrónico y te enviaremos un enlace para restablecerla.',
      inputs: [
        {
          name: 'email',
          type: 'email',
          placeholder: 'tu-correo@ejemplo.com'
        }
      ],
      buttons: [
        {
          text: 'Cancelar',
          role: 'cancel'
        },
        {
          text: 'Enviar Enlace',
          handler: async (data) => {
            if (data.email) {
              const loading = await this.loadingCtrl.create({ message: 'Enviando correo...' });
              await loading.present();

              this.authService.recuperarPassword(data.email)
                .then(async () => {
                  await loading.dismiss();
                  const exitoAlert = await this.alertCtrl.create({
                    header: '¡Correo enviado!',
                    message: 'Revisa tu bandeja de entrada para restablecer tu contraseña.',
                    buttons: ['OK']
                  });
                  await exitoAlert.present();
                })
                .catch(async (error) => {
                  await loading.dismiss();
                  const errorAlert = await this.alertCtrl.create({
                    header: 'Error',
                    message: 'Hubo un problema. Verifica que el correo esté bien escrito.',
                    buttons: ['OK']
                  });
                  await errorAlert.present();
                });
            }
          }
        }
      ]
    });

    await alert.present();
  }

  private manejarErroresFirebase(code: string): string {
    switch (code) {
      case 'auth/invalid-credential':
      case 'auth/user-not-found':
      case 'auth/wrong-password': 
        return 'El correo o la contraseña son incorrectos.';
      case 'auth/invalid-email': 
        return 'El formato del correo electrónico no es válido.';
      default: 
        return 'Error al conectar con el servidor. Inténtalo más tarde.';
    }
  }
}