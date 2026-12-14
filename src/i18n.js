// Texts shown by the code (messages, widget content) in the four languages of
// the manifest. The SDK picks the user's language and falls back on `en`.

export const TEXTS = {
  refreshed: (count) => ({
    en: `Departures refreshed for ${count} station(s).`,
    fr: `Départs actualisés pour ${count} gare(s).`,
    de: `Abfahrten für ${count} Bahnhof/Bahnhöfe aktualisiert.`,
    es: `Salidas actualizadas para ${count} estación(es).`,
  }),
  connectionOk: (count) => ({
    en: `NJ Transit API OK: ${count} departure(s) found.`,
    fr: `API NJ Transit OK : ${count} départ(s) trouvé(s).`,
    de: `NJ-Transit-API OK: ${count} Abfahrt(en) gefunden.`,
    es: `API de NJ Transit OK: ${count} salida(s) encontrada(s).`,
  }),
  noStations: {
    en: 'No station configured: enter at least one station code.',
    fr: 'Aucune gare configurée : saisissez au moins un code de gare.',
    de: 'Kein Bahnhof konfiguriert: Geben Sie mindestens einen Bahnhofscode ein.',
    es: 'Ninguna estación configurada: introduzca al menos un código de estación.',
  },
  noCredentials: {
    en: 'Enter your NJ Transit developer username and password first.',
    fr: "Saisissez d'abord votre identifiant et mot de passe développeur NJ Transit.",
    de: 'Geben Sie zuerst Ihren NJ-Transit-Entwicklerbenutzernamen und Ihr Passwort ein.',
    es: 'Introduzca primero su usuario y contraseña de desarrollador de NJ Transit.',
  },
  initFailed: {
    en: 'Initialization failed, check the integration logs.',
    fr: "L'initialisation a échoué, consultez les logs de l'intégration.",
    de: 'Initialisierung fehlgeschlagen, prüfen Sie die Logs der Integration.',
    es: 'La inicialización falló, consulte los registros de la integración.',
  },
  apiUnreachable: {
    en: 'NJ Transit API unreachable or credentials refused.',
    fr: 'API NJ Transit injoignable ou identifiants refusés.',
    de: 'NJ-Transit-API nicht erreichbar oder Zugangsdaten abgelehnt.',
    es: 'API de NJ Transit inaccesible o credenciales rechazadas.',
  },
  unknownStation: {
    en: 'Unknown station: pick one of the configured stations.',
    fr: 'Gare inconnue : choisissez une des gares configurées.',
    de: 'Unbekannter Bahnhof: Wählen Sie einen der konfigurierten Bahnhöfe.',
    es: 'Estación desconocida: elija una de las estaciones configuradas.',
  },
  nextTrain: { en: 'Next train', fr: 'Prochain train', de: 'Nächster Zug', es: 'Próximo tren' },
  minutes: { en: 'min', fr: 'min', de: 'Min.', es: 'min' },
  delay: { en: 'Delay', fr: 'Retard', de: 'Verspätung', es: 'Retraso' },
  track: { en: 'Track', fr: 'Voie', de: 'Gleis', es: 'Vía' },
  onTime: { en: 'On time', fr: "À l'heure", de: 'Pünktlich', es: 'Puntual' },
  cancelled: { en: 'Cancelled', fr: 'Supprimé', de: 'Ausgefallen', es: 'Cancelado' },
  noDeparture: { en: 'No departure', fr: 'Aucun départ', de: 'Keine Abfahrt', es: 'Sin salidas' },
  refresh: {
    en: 'Refresh departures',
    fr: 'Actualiser les départs',
    de: 'Abfahrten aktualisieren',
    es: 'Actualizar salidas',
  },
  widgetNoStation: {
    en: 'Configure at least one station',
    fr: 'Configurez au moins une gare',
    de: 'Konfigurieren Sie mindestens einen Bahnhof',
    es: 'Configure al menos una estación',
  },
};
