import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../services/auth'; // Asegúrate de que la ruta sea correcta

@Component({
  selector: 'app-admin',
  templateUrl: './admin.page.html',
  styleUrls: ['./admin.page.scss'],
standalone: false // <-- ¡Añade solo esta línea!
})
export class AdminPage implements OnInit {

  constructor(
    private authService: AuthService,
    private router: Router
  ) { }

  ngOnInit() {
  }

  cerrarSesion() {
    this.authService.logout()
      .then(() => {
        // Cuando cierra sesión, lo regresamos a la pantalla de login
        this.router.navigateByUrl('/login', { replaceUrl: true });
      })
      .catch((error: any) => {
        console.error('Error al cerrar sesión', error);
      });
  }
}