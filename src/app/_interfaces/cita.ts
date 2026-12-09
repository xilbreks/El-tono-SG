export interface Cita {
    idExpediente: string;
    idCita: string;
    cliente: string;
    fecha: string;
    encargados: string;
    tema: string;
    hora: string;
    tipo: string;
    acuerdos: string;
    especialidad: string;
    demandante: string;
    demandado: string;
    numeroExpediente: string;
    fechaRegistro: number;

    // Solo para vista
    sfechauser?: string;
    nombreDia?: string;
    numeroDia?: string;
    nombreMes?: string;
}
