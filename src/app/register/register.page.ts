import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../services/auth'; 
import { LoadingController, AlertController } from '@ionic/angular';

@Component({
  selector: 'app-register',
  templateUrl: './register.page.html',
  styleUrls: ['./register.page.scss'],
  standalone: false 
})
export class RegisterPage implements OnInit {
  formRegistro!: FormGroup;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router,
    private loadingCtrl: LoadingController,
    private alertCtrl: AlertController
  ) { }

  ngOnInit() {
    this.formRegistro = this.fb.group({
      nombre: ['', [Validators.required, Validators.minLength(3)]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]] 
    });
  }

  async onRegistrar() {
    if (this.formRegistro.invalid) return;

    const loading = await this.loadingCtrl.create({ message: 'Creando cuenta...' });
    await loading.present();

    // Ahora extraemos también el "nombre" del formulario
    const { nombre, email, password } = this.formRegistro.value;

    // Le pasamos los 3 datos al servicio de autenticación
    this.authService.registrar(email, password, nombre)
      .then(async () => {
        await loading.dismiss();
        this.formRegistro.reset(); 
        
        const alert = await this.alertCtrl.create({
          header: '¡Registro Exitoso!',
          message: 'Tu cuenta ha sido creada. Ahora puedes iniciar sesión.',
          buttons: [{
            text: 'Ir al Login',
            handler: () => {
              this.router.navigateByUrl('/login', { replaceUrl: true }); 
            }
          }]
        });
        await alert.present();
      })
      .catch(async (error: any) => { 
        await loading.dismiss();
        const alert = await this.alertCtrl.create({
          header: 'Error',
          message: error.message,
          buttons: ['OK']
        });
        await alert.present();
      });
  }
}