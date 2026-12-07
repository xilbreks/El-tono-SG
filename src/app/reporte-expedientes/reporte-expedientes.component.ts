import { Component, OnInit } from '@angular/core';
import { AppService } from './../app.service';
import { filter, firstValueFrom, Observable } from 'rxjs';
import { Expediente } from '../_interfaces/expediente';
import { NgIcon } from '@ng-icons/core';

@Component({
  selector: 'app-reporte-expedientes',
  imports: [
    NgIcon,
  ],
  templateUrl: './reporte-expedientes.component.html',
  styleUrl: './reporte-expedientes.component.scss',
})
export class ReporteExpedientesComponent implements OnInit {
  expedientes: Expediente[] = [];

  descargando: boolean = false;
  timestampUltimaDescarga: number = 9999999999999;
  fechaUltimaDescarga: string = '9999-01-01';
  habilitarDescarga: boolean = false;
  textoBotonDescarga: string = 'cargando...';

  constructor(private service: AppService) { }

  async ngOnInit() {
    let obs = this.service.expedientes.pipe(filter(x => x.length > 0));
    const expedientes = await firstValueFrom(obs);

    this.expedientes = expedientes.sort((a: any, b: any) => a.numero < b.numero ? -1 : 1);

    // console.log(this.expedientes);

    this.obtenerFechaUltimaDescarga();
  }

  // Obtener ultima fecha de descarga del excel
  async obtenerFechaUltimaDescarga() {
    const ojbFecha = await this.service.obtenerUltimaDescargaExcel();
    if (!ojbFecha) return;

    this.timestampUltimaDescarga = ojbFecha.timestamp;
    this.fechaUltimaDescarga = (new Date(ojbFecha.timestamp)).toLocaleDateString('en-CA');


    // Evaluar si se habilita el boton de descarga
    const AHORA = (new Date()).getTime();
    const TIEMPO_ESPERA_MS = 23 * 60 * 60 * 1000;
    const tiempoLiberacion = this.timestampUltimaDescarga + TIEMPO_ESPERA_MS;
    if (AHORA >= tiempoLiberacion) {
      this.habilitarDescarga = true;
      this.textoBotonDescarga = '';
    } else {
      const diferencia = tiempoLiberacion - AHORA;
      const horas = Math.floor(diferencia / (60 * 60 * 1000));
      const minutos = Math.floor((diferencia % (60 * 60 * 1000)) / (60 * 1000));

      this.habilitarDescarga = false;
      this.textoBotonDescarga = `Espera ${horas}h ${minutos}m para volver a descargar Excel Completo`;
    }
  }

  /**
   * DESCARGAR CSV (NATIVO - SINOPSIS DE EXCEL)
   */
  async descargarExcelSimple() {
    let todo_Excel: Array<any> = [];

    this.expedientes.forEach(expediente => {
      const fechaTmp = new Date(expediente['fechaCreacion']);
      const dia = String(fechaTmp.getDate()).padStart(2, '0');
      const mes = String(fechaTmp.getMonth() + 1).padStart(2, '0'); // Los meses van de 0 a 11
      const anio = fechaTmp.getFullYear();
      const fechaFormateada = `${dia}/${mes}/${anio}`;

      todo_Excel.push({
        "Expediente": expediente['numero'],
        "Clase": expediente['clase'],
        "Area": expediente['especialidad'],
        "Materia": expediente['materia'],
        "Demandante": expediente['demandante'],
        "Demandado": expediente['demandado'],
        "ITER": expediente['nombreCheckpoint'],
        "Fecha registro en el sistema": fechaFormateada,
        "Tiene contrato?": expediente['tieneContrato'] ? 'Si' : null,
        "Casacion": expediente['numeroCasacion'],
        "Sala casacion": expediente['salaCasacion'],
        "Depurado": expediente['estado'] == 'FINALIZADO' ? 'Si' : null,
        "Motivo": expediente['motivoFinalizacion'],
      });
    });

    if (todo_Excel.length === 0) return;

    // 1. Obtener las cabeceras (las llaves del primer objeto)
    const headers = Object.keys(todo_Excel[0]);

    // 2. Construir las filas del CSV envolviendo cada celda en comillas dobles y separando por punto y coma (;)
    // El punto y coma ayuda a que Excel en español reconozca las columnas directamente
    const rows = todo_Excel.map(obj =>
      headers.map(header => `"${obj[header] ?? ''}"`).join(';')
    );

    // 3. Unir cabeceras y filas con saltos de línea
    const csvContent = [headers.join(';'), ...rows].join('\n');

    // 4. Crear el archivo Blob agregando el BOM (\uFEFF) para soporte de tildes y eñes en Excel
    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });

    // 5. Crear un enlace de descarga invisible en el navegador y dispararlo
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    const ahora = (new Date()).getTime();
    link.setAttribute('href', url);
    link.setAttribute('download', 'Cartera de expedientes ' + ahora + '.csv');
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  /**
   * DESCARGAR CSV (NATIVO - SINOPSIS DE EXCEL) COMPLEJO
   */
  async descargarExcelCompleto() {
    const res = window.confirm(
      '¿Descargar Excel completo?\nSolo se puede descargar una vez cada 23 horas.\nDemora un minuto en descargar, esperar pacientemente.'
    );
    if (!res) return;

    this.descargando = true;

    try {
      // Validar cooldown de 23 horas
      const fhoy = Date.now();
      const ojbFecha = await this.service.obtenerUltimaDescargaExcel();
      if (ojbFecha.timestamp + 23 * 60 * 60 * 1000 > fhoy) {
        console.log('vivo eh xd');
        await this.obtenerFechaUltimaDescarga();
        return;
      }

      // Obtener abonos, cuotas y armar filas en paralelo
      const [ABONOS, CUOTAS] = await Promise.all([
        this.service.abonosTodosNoDepurados(),
        this.service.cuotasTodasNoDepuradas(),
      ]);

      const todo_Excel = await Promise.all(
        this.expedientes.map(async (expediente) => {
          const fechaTmp = new Date(expediente['fechaCreacion']);
          const dia = String(fechaTmp.getDate()).padStart(2, '0');
          const mes = String(fechaTmp.getMonth() + 1).padStart(2, '0');
          const anio = fechaTmp.getFullYear();
          const fechaFormateada = `${dia}/${mes}/${anio}`;

          let contratos = 0;
          let pagos = 0;
          let ultimoPago = null;
          let fechaPago = null;

          ABONOS
            .filter((a) => a.idExpediente == expediente.idExpediente)
            .forEach((a) => {
              pagos += a.monto;
              ultimoPago = a.monto;
              fechaPago = a.fecha;
            });

          CUOTAS
            .filter((c) => c.idExpediente == expediente.idExpediente)
            .forEach((c) => {
              contratos += c.monto;
            });

          // Peticiones HTTP / promesas por cada expediente
          const [ultimaTarea, ultimaCobranza, ultimaComunicacion] = await Promise.all([
            this.service.tareasPorExpediente(expediente.idExpediente, 1),
            this.service.tareasPorExpedienteCobranza(expediente.idExpediente, 1),
            this.service.tareasPorExpedienteComunicacion(expediente.idExpediente, 1),
          ]);

          return {
            "Expediente": expediente['numero'],
            "Clase": expediente['clase'],
            "Area": expediente['especialidad'],
            "Materia": expediente['materia'],
            "Demandante": expediente['demandante'],
            "Demandado": expediente['demandado'],
            "ITER": expediente['nombreCheckpoint'],
            "Fecha registro en el sistema": fechaFormateada,
            "Tiene contrato?": expediente['tieneContrato'] ? 'Si' : null,
            "Casacion": expediente['numeroCasacion'],
            "Sala casacion": expediente['salaCasacion'],
            "Ultima comunicacion": ultimaComunicacion.length == 0 ? '-' : ' ' + ultimaComunicacion[0].detalleTarea,
            "Ultima cobranza": ultimaCobranza.length == 0 ? '-' : ' ' + ultimaCobranza[0].detalleTarea,
            "Ultima tarea": ultimaTarea.length == 0 ? '-' : ' ' + ultimaTarea[0].detalleTarea,
            "Ultimo pendiente": ultimaTarea.length == 0 ? '-' : ' ' + ultimaTarea[0].pendienteTarea,
            "Monto contrato": contratos == 0 ? null : contratos,
            "Monto cancelado": pagos == 0 ? null : pagos,
            "Último pago": ultimoPago,
            "Fecha ultimo pago": fechaPago,
            "Depurado": expediente['estado'] == 'FINALIZADO' ? 'Si' : null,
            "Motivo": expediente['motivoFinalizacion'],
          };
        })
      );

      if (todo_Excel.length === 0) return;

      // Actualizar fecha de descarga una vez listos los datos
      await this.service.actualizarFechaUltimaDescarga(fhoy);

      const headers = Object.keys(todo_Excel[0]);
      const escapeCsv = (val: unknown) => `"${String(val ?? '').replace(/"/g, '""')}"`;

      const rows = todo_Excel.map((obj: any) =>
        headers.map((header) => escapeCsv(obj[header])).join(';')
      );

      const csvContent = [headers.join(';'), ...rows].join('\n');
      const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });

      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      const ahora = Date.now();
      link.setAttribute('href', url);
      link.setAttribute('download', `Cartera de expedientes completo ${ahora}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      await this.obtenerFechaUltimaDescarga();
    } finally {
      this.descargando = false;
    }
  }

}
