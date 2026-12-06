import { Component, inject } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Tareo } from '../_interfaces/tareo';
import { firstValueFrom } from 'rxjs';
import { AppService } from '../app.service';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-tareo-supervisor',
  templateUrl: './tareo-supervisor.component.html',
  styleUrl: './tareo-supervisor.component.scss',
  imports: [
    ReactiveFormsModule,
    RouterLink,
  ]
})
export class TareoSupervisorComponent {
  appService = inject(AppService);

  tareos: Tareo[] = [];
  usuarios: any[] = [];

  fcFecha: FormControl = new FormControl(null);
  fcUsuario: FormControl = new FormControl(null);

  cargando = false;

  constructor() {
    this.colocarFechaHoy();
    this.saberQuienSoy();
  }

  // Funciones internas

  colocarFechaHoy() {
    let d = new Date();
    var year = '' + d.getFullYear();
    var month = '' + (d.getMonth() + 1);
    var day = '' + d.getDate();

    if (month.length < 2) {
      month = '0' + month;
    }

    if (day.length < 2) {
      day = '0' + day;
    }

    let s = [year, month, day].join('-');

    this.fcFecha.setValue(s);
  }

  async saberQuienSoy() {
    let nick: any = localStorage.getItem('nick');
    let rol: any = localStorage.getItem('rol');
    let area: any = localStorage.getItem('departamento');
    // console.log('soy: ', nick);

    if (rol != 'lider') return;

    // console.log('con rol de: ', rol, 'del area: ', area);
    const asistentes = await this.appService.usuariosAsistentes(area);
    const lideres = await this.appService.usuariosLideres(area);
    this.usuarios = [...asistentes, ...lideres].filter(a => a.nick != 'lizbet-silva');
    // console.log(this.usuarios)
  }

  // Acciones de usuario

  async obtenerTareos() {
    this.cargando = true;
    let fecha = this.fcFecha.value;
    let idUsuario = this.fcUsuario.value;
    const idTareo = `${fecha}-${idUsuario}`;
    // console.log(idTareo)
    
    const tareo = await this.appService.tareo(idTareo);

    // console.log('hola?', tareo)
    this.tareos = [];
    if (!tareo) {
      this.cargando = false;
      return;
    } 
    this.tareos.push(tareo);

    this.cargando = false;
  }

}
