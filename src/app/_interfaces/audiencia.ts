export interface Audiencia {
    idExpediente: string;
    idAudiencia: string;
    url: string;
    tipo: string;
    fecha: string;
    abogado: string;
    asistente: string;
    hora: string;
    especialidad: string;
    demandante: string;
    demandado: string;
    numeroExpediente: string;
    fechaRegistro: number;

    // Solo para vistas
    sfechauser?: string;
    sprefijolink?: string;
    ssufijolink?: string;
    scuerpolink?: string;
    nombreDia?: string;      // Dia de la semana, ej: "Lunes", "Martes", ...
    nombreMes?: string;      // Mes del año, ej: "Enero", "Febrero", ...
    numeroDia?: string;      // Numero del dia del mes
    numeroAnio?: number;     // Numero de año
}
