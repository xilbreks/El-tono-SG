import { Component, inject, Input, OnChanges, SimpleChanges } from '@angular/core';
import { FormGroup, FormControl, Validators, ReactiveFormsModule } from '@angular/forms';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';

import { Expediente } from './../_interfaces/expediente';
import { AppService } from '../app.service';
import { NgIcon } from '@ng-icons/core';
import { Cita } from '../_interfaces/cita';

@Component({
  selector: 'app-exp-item-appt',
  templateUrl: './exp-item-appt.component.html',
  styleUrl: './exp-item-appt.component.scss',
  imports: [
    ReactiveFormsModule,
    NgIcon,
  ]
})
export class ExpItemApptComponent implements OnChanges {
  appService = inject(AppService);
  @Input('expediente') expediente: Expediente | null = null;
  lstCitas: Cita[] = [];
  lViewMode = true;

  lLoading = false;
  lAdding = false;
  lUpdating = false;
  lDeleting = false;

  frmNewAppt: FormGroup;
  frmEditAppt: FormGroup;
  frmDeleteAppt: FormGroup;

  constructor(
    private modalService: NgbModal,
  ) {
    /***********************************
     ****** FORMULARIO NUEVA CITA ******
     **********************************/
    this.frmNewAppt = new FormGroup({
      sfecha: new FormControl(null, Validators.required),
      shora: new FormControl(null, Validators.required),
      scliente: new FormControl(null, Validators.required),
      stipo: new FormControl(null, Validators.required),
      sencargados: new FormControl(null, Validators.required),
      stema: new FormControl(null, Validators.required),
    });

    /************************************
     ****** FORMULARIO EDITAR CITA ******
     ***********************************/
    this.frmEditAppt = new FormGroup({
      idcita: new FormControl(null, Validators.required),
      sfecha: new FormControl(null, Validators.required),
      shora: new FormControl(null, Validators.required),
      scliente: new FormControl(null, Validators.required),
      stipo: new FormControl(null, Validators.required),
      sencargados: new FormControl(null, Validators.required),
      stema: new FormControl(null, Validators.required),
    });

    /************************************
     ***** FORMULARIO ELIMINAR CITA *****
     ***********************************/
    this.frmDeleteAppt = new FormGroup({
      idcita: new FormControl(null, Validators.required),
      sfecha: new FormControl(null, Validators.required),
      stema: new FormControl(null, Validators.required),
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (this.expediente) {
      this.getCitas()
    }
  }

  async getCitas() {
    if (!this.expediente) return;

    this.lLoading = true;
    const citas = await this.appService.citasPorExpediente(this.expediente.idExpediente);
    this.lstCitas = citas;

    this.lLoading = false;
  }

  // Funciones para iniciar los Modals

  openModalAddCita(modal: any) {
    this.modalService.open(modal, {
      size: 'md'
    });
  }

  openModalEditCita(cita: Partial<Cita>, modal: any) {
    this.frmEditAppt.setValue({
      idcita: cita.idCita,
      sfecha: cita.fecha,
      shora: cita.hora,
      scliente: cita.cliente,
      stipo: cita.tipo,
      sencargados: cita.encargados,
      stema: cita.tema,
    })

    this.modalService.open(modal, {
      size: 'md'
    });
  }

  openModalDeleteCita(cita: Partial<Cita>, modal: any) {
    this.frmDeleteAppt.setValue({
      idcita: cita.idCita,
      sfecha: cita.fecha,
      stema: cita.tema,
    })

    this.modalService.open(modal, {
      size: 'sm'
    });
  }

  // Funciones para ejecutar cambios en la base de datos

  async addCita() {
    if (!this.expediente) return;

    this.lAdding = true;
    const ahora = Date.now();
    const letraAleatoria = this.letraAleatoriaAZ();
    const ID = `ID${ahora}${letraAleatoria}`;

    const payload: Cita = {
      idCita: ID,
      idExpediente: this.expediente.idExpediente,
      numeroExpediente: this.expediente.numero,
      especialidad: this.expediente.especialidad,
      demandante: this.expediente.demandante,
      demandado: this.expediente.demandado,
      cliente: this.frmNewAppt.value['scliente'],
      fecha: this.frmNewAppt.value['sfecha'],
      hora: this.frmNewAppt.value['shora'],
      tipo: this.frmNewAppt.value['stipo'],
      encargados: this.frmNewAppt.value['sencargados'],
      tema: this.frmNewAppt.value['stema'],
      acuerdos: '-',
      fechaRegistro: ahora,
    }

    const ok = await this.appService.registrarCita(ID, payload);

    this.getCitas();
    this.modalService.dismissAll();
    this.frmNewAppt.reset();
    this.lAdding = false;
  }

  async editCita() {
    if (!this.expediente) return;

    this.lUpdating = true;
    let idcita = this.frmEditAppt.value['idcita'];
    const payload: Partial<Cita> = {
      fecha: this.frmEditAppt.value['sfecha'],
      hora: this.frmEditAppt.value['shora'],
      cliente: this.frmEditAppt.value['scliente'],
      tipo: this.frmEditAppt.value['stipo'],
      encargados: this.frmEditAppt.value['sencargados'],
      tema: this.frmEditAppt.value['stema'],
    }

    const ok = await this.appService.actualizarCita(idcita, payload);

    this.getCitas();
    this.modalService.dismissAll();
    this.frmEditAppt.reset();
    this.lUpdating = false;
  }

  async deleteCita() {
    this.lDeleting = true;
    let idcita = this.frmDeleteAppt.value['idcita'];

    const ok = await this.appService.eliminarCita(idcita);
    this.getCitas();
    this.modalService.dismissAll();
    this.frmDeleteAppt.reset();
    this.lDeleting = false;
  }

  letraAleatoriaAZ(): string {
    const codigoA = 'A'.charCodeAt(0); // 65
    const indice = Math.floor(Math.random() * 26); // 0 a 25
    return String.fromCharCode(codigoA + indice);
  }

  // Cambia de modo

  cambiarModo() {
    this.lViewMode = !this.lViewMode;
  }
} 
