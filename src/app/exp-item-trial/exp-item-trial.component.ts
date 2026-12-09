import { Component, inject, Input, OnChanges, SimpleChanges } from '@angular/core';
import { FormGroup, FormControl, Validators, ReactiveFormsModule } from '@angular/forms';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';

import { Expediente } from './../_interfaces/expediente';
import { Audiencia } from '../_interfaces/audiencia';
import { AppService } from '../app.service';
import { NgIcon } from '@ng-icons/core';

@Component({
  selector: 'app-exp-item-trial',
  templateUrl: './exp-item-trial.component.html',
  styleUrl: './exp-item-trial.component.scss',
  imports: [
    ReactiveFormsModule,
    NgIcon,
  ]
})
export class ExpItemTrialComponent implements OnChanges {
  appService = inject(AppService);
  @Input('expediente') expediente: Expediente | null = null;
  lstAudiencias: Audiencia[] = [];
  lViewMode = true;

  lLoading = false;
  lAdding = false;
  lUpdating = false;
  lDeleting = false;

  frmNewAudience: FormGroup;
  frmEditAudience: FormGroup;
  frmDeleteAudience: FormGroup;

  constructor(
    private modalService: NgbModal,
  ) {
    /*******************************
     ****** FORM NEW AUDIENCE ******
     *******************************/
    this.frmNewAudience = new FormGroup({
      sfecha: new FormControl(null, Validators.required),
      shora: new FormControl(null, Validators.required),
      stipo: new FormControl(null, Validators.required),
      sencargados: new FormControl(null, Validators.required),
      sasistente: new FormControl(null, Validators.required),
      surl: new FormControl(null, Validators.required),
    });

    /*******************************
     ****** FORM EDIT AUDIENCE ******
     *******************************/
    this.frmEditAudience = new FormGroup({
      idaudiencia: new FormControl(null, Validators.required),
      sfecha: new FormControl(null, Validators.required),
      shora: new FormControl(null, Validators.required),
      stipo: new FormControl(null, Validators.required),
      sencargados: new FormControl(null, Validators.required),
      sasistente: new FormControl(null, Validators.required),
      surl: new FormControl(null, Validators.required),
    });

    /*******************************
     ***** FORM DELETE AUDIENCE *****
     *******************************/
    this.frmDeleteAudience = new FormGroup({
      idaudiencia: new FormControl(null, Validators.required),
      sfecha: new FormControl(null, Validators.required),
      shora: new FormControl(null, Validators.required),
      stipo: new FormControl(null, Validators.required),
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (this.expediente) {
      this.getAudiencias()
    }
  }

  async getAudiencias() {
    if (!this.expediente) return;

    this.lLoading = true;
    this.lstAudiencias = [];

    const audiencias = await this.appService.audienciasPorExpediente(this.expediente.idExpediente);

    this.lstAudiencias = audiencias;

    this.lLoading = false;
  }

  // Funciones para iniciar los Modals

  openModalAddAudiencia(modal: any) {
    this.modalService.open(modal, {
      size: 'md'
    });
  }

  openModalEditAudiencia(audiencia: Partial<Audiencia>, modal: any) {
    this.frmEditAudience.setValue({
      idaudiencia: audiencia.idAudiencia,
      sfecha: audiencia.fecha,
      shora: audiencia.hora,
      stipo: audiencia.tipo,
      sencargados: audiencia.abogado,
      sasistente: audiencia.asistente,
      surl: audiencia.url,
    })

    this.modalService.open(modal, {
      size: 'md'
    });
  }

  openModalDeleteAudiencia(audiencia: Partial<Audiencia>, modal: any) {
    this.frmDeleteAudience.setValue({
      idaudiencia: audiencia.idAudiencia,
      sfecha: audiencia.fecha,
      shora: audiencia.hora,
      stipo: audiencia.tipo,
    })

    this.modalService.open(modal, {
      size: 'sm'
    });
  }

  // Funciones para ejecutar cambios en la base de datos

  async addAudiencia() {
    if (!this.expediente) return;

    this.lAdding = true;

    const ahora = Date.now();
    const letraAleatoria = this.letraAleatoriaAZ();
    const ID = `ID${ahora}${letraAleatoria}`;

    const payload: Audiencia = {
      idAudiencia: ID,
      idExpediente: this.expediente.idExpediente,
      numeroExpediente: this.expediente.numero,
      especialidad: this.expediente.especialidad,
      demandante: this.expediente.demandante,
      demandado: this.expediente.demandado,
      fecha: this.frmNewAudience.value['sfecha'],
      hora: this.frmNewAudience.value['shora'],
      tipo: this.frmNewAudience.value['stipo'].trim(),
      abogado: this.frmNewAudience.value['sencargados'].trim(),
      asistente: this.frmNewAudience.value['sasistente'].trim(),
      url: this.frmNewAudience.value['surl'].trim(),
      fechaRegistro: ahora,
    }

    const ok = await this.appService.registrarAudiencia(ID, payload);

    this.getAudiencias();
    this.modalService.dismissAll();
    this.frmNewAudience.reset();

    this.lAdding = false;
  }

  async editAudiencia() {
    this.lUpdating = true;
    let idaudiencia = this.frmEditAudience.value['idaudiencia'];
    const payload: Partial<Audiencia> = {
      fecha: this.frmEditAudience.value['sfecha'],
      hora: this.frmEditAudience.value['shora'],
      tipo: this.frmEditAudience.value['stipo'].trim(),
      abogado: this.frmEditAudience.value['sencargados'].trim(),
      asistente: this.frmEditAudience.value['sasistente'].trim(),
      url: this.frmEditAudience.value['surl'].trim(),
    }

    const ok = await this.appService.actualizarAudiencia(idaudiencia, payload);

    this.getAudiencias();
    this.modalService.dismissAll();
    this.frmEditAudience.reset();

    this.lUpdating = false;
  }

  async deleteAudiencia() {
    this.lDeleting = true;
    let idaudiencia = this.frmDeleteAudience.value['idaudiencia'];

    const ok = await this.appService.eliminarAudiencia(idaudiencia);

    this.getAudiencias();
    this.modalService.dismissAll();
    this.frmDeleteAudience.reset();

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
